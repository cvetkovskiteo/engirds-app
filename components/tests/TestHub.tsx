'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Report } from '@/server/reports/compute';
import type { ListingKit } from '@/server/listing';
import { Card } from '@/components/ui/Glass';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { StatusPill } from '@/components/ui/StatusPill';
import { StatTile } from '@/components/ui/StatTile';
import { Meter } from '@/components/ui/Meter';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Field';
import { CurrencyInput, NumberInput } from '@/components/ui/NumberInput';
import { Select } from '@/components/ui/Select';
import { DateTimePicker } from '@/components/ui/DateTimePicker';
import { Icon } from '@/components/ui/Icon';
import { showBanner, sound, toast } from '@/lib/effects';
import { formatCount } from '@/lib/format';
import {
  deleteOrderAction,
  endTestAction,
  importSalesAction,
  logSaleAction,
  logStatsAction,
  markListedAction,
  refundOrderAction,
  type Result,
} from '@/app/(cinematic)/app/tests/actions';
import { FeedbackBody, centsMoney } from './Feedback';
import styles from './tests.module.css';

export type HubPlacement = {
  id: string;
  status: string;
  shortCode: string;
  listingUrl: string | null;
  channel: { key: string; name: string; kind: string; feeNote: string; connectNote: string };
  kit: ListingKit;
  stats: { views: number; likes: number; messages: number } | null;
};

export type HubOrder = {
  id: string;
  placementId: string | null;
  channelName: string;
  source: 'MANUAL' | 'IMPORTED' | 'CHECKOUT';
  quantity: number;
  amountCents: number;
  feeCents: number;
  refundedCents: number;
  soldAt: string;
};

export type HubTest = {
  id: string;
  status: string;
  mode: 'DEMO' | 'LIVE';
  hypothesis: string;
  minSales: number;
  minViews: number;
  days: number;
  currency: string;
  startAt: string;
  endAt: string;
  product: { name: string; pitch: string; priceCents: number; imageIds: string[] };
};

type Props = {
  test: HubTest;
  placements: HubPlacement[];
  orders: HubOrder[];
  report: Report;
  dayOne: Report | null;
  firstFeedbackAt: string;
};

const dateTime = (iso: string) => new Intl.DateTimeFormat('en-IE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
/** "2026-12-07T14:05" in local time, for datetime-local inputs. */
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function TestHub({ test, placements, orders, report, dayOne, firstFeedbackAt }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kitFor, setKitFor] = useState<HubPlacement | null>(null);
  const [saleFor, setSaleFor] = useState<string | 'unknown' | null>(null);
  const [statsFor, setStatsFor] = useState<HubPlacement | null>(null);
  const [importFor, setImportFor] = useState<HubPlacement | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const running = test.status === 'RUNNING' && !report.ended;
  const m = (c: number) => centsMoney(c, test.currency);
  const rows = useMemo(() => new Map(report.rows.map((r) => [r.placementId, r])), [report.rows]);

  /** Runs an action, then refreshes the server data. */
  function act(fn: () => Promise<Result<unknown>>, done?: string, after?: () => void) {
    start(async () => {
      const res = await fn();
      if (!res.ok) {
        toast(res.error, 'warning');
        return;
      }
      if (done) toast(done, 'success');
      after?.();
      router.refresh();
    });
  }

  return (
    <div className={styles.flow}>
      <Card>
        <div className={styles.hubHead}>
          <div className={styles.verdict}>
            <StatusPill status={running ? 'RUNNING' : 'DONE'}>{running ? `Day ${report.day} of ${test.days}` : 'Ended'}</StatusPill>
            {test.mode === 'DEMO' ? <StatusPill tone="neutral">Demo data</StatusPill> : null}
            <span className={styles.small}>
              {running ? `Ends ${dateTime(test.endAt)}` : `Ran ${dateTime(test.startAt)} to ${dateTime(test.endAt)}`}
            </span>
          </div>
          <div className={styles.actions}>
            <LinkButton href={`/app/reports/${test.id}`} icon="report">
              Full report
            </LinkButton>
            {running ? (
              <Button variant="ghost" icon="close" onClick={() => setConfirmEnd(true)}>
                End test
              </Button>
            ) : null}
          </div>
        </div>
        <p className={styles.ruleLine}>
          <Icon name="lock" size={16} />
          <span>
            {test.hypothesis} Goal: at least {test.minSales} sales{test.minViews ? ` after ${formatCount(test.minViews)} views` : ''} in {test.days} days.
          </span>
        </p>
      </Card>

      <div className={styles.advice}>
        <StatTile label="Sales" value={report.totals.sales} unit={`of ${test.minSales}`} icon="coin" hint="Paying buyers. Only these count." />
        <StatTile label="Money in" value={m(report.totals.netCents)} icon="chart-bar" hint={report.totals.refundedCents ? `${m(report.totals.refundedCents)} refunded` : 'After refunds'} />
        <StatTile label="Views" value={formatCount(report.totals.views)} unit={test.minViews ? `of ${formatCount(test.minViews)}` : undefined} icon="eye" hint="Reach, copied from the marketplaces" />
        <StatTile label="Sold most on" value={report.best ? report.best.channelName : 'No sales yet'} icon="target" />
      </div>
      <Meter label="Progress to your sales goal" value={report.totals.sales} max={Math.max(test.minSales, report.totals.sales)} target={test.minSales} caption={`${report.totals.sales} of ${test.minSales} sales`} />

      <Card label={dayOne ? 'Day 1 feedback' : 'Feedback so far'} title={dayOne ? 'After 24 hours' : `First full feedback: ${dateTime(firstFeedbackAt)}`}>
        <FeedbackBody report={dayOne ?? report} currency={test.currency} />
        {dayOne && report.day > 1 ? (
          <p className={styles.small}>
            Now, day {report.day}: {report.summary.headline.replace(/^Day \d+: /, '')} {report.verdict.label}.
          </p>
        ) : null}
      </Card>

      <Card
        label="Your listings"
        title="Post each listing, then track it"
        actions={
          running ? (
            <Button size="sm" icon="plus" onClick={() => setSaleFor('unknown')}>
              Sale from elsewhere
            </Button>
          ) : null
        }
      >
        <p className={styles.lead}>Choose <strong>Get listing kit</strong> to copy the text and post it on the marketplace. Use <strong>More</strong> to record its views or log a sale.</p>
        <div className={styles.placements}>
          {placements.map((p) => {
            const r = rows.get(p.id);
            const listed = p.status === 'PUBLISHED';
            return (
              <div key={p.id} className={styles.placement} data-placement={p.channel.key}>
                <div className={styles.placementName}>
                  <strong>{p.channel.name}</strong>
                  <span>
                    <StatusPill tone={listed ? 'success' : 'neutral'}>{listed ? 'Listed' : 'Not listed yet'}</StatusPill>
                  </span>
                  {listed && p.listingUrl ? (
                    <a className={styles.small} href={p.listingUrl} target="_blank" rel="noreferrer noopener">
                      Open listing <Icon name="external" size={12} />
                    </a>
                  ) : null}
                </div>
                <span className={styles.num}>
                  <b>{r?.sales ?? 0}</b>
                  <span className={styles.small}>sales</span>
                </span>
                <span className={styles.num}>
                  <b>{formatCount(r?.views ?? 0)}</b>
                  <span className={styles.small}>views</span>
                </span>
                <span className={styles.num}>
                  <b>{m(r?.netCents ?? 0)}</b>
                  <span className={styles.small}>money in</span>
                </span>
                <div className={styles.actions}>
                  <Button size="sm" variant={listed ? 'default' : 'primary'} icon="copy" onClick={() => setKitFor(p)}>
                    {listed ? 'View listing kit' : 'Get listing kit'}
                  </Button>
                  {running ? (
                    <details className={styles.moreActions}>
                      <summary>More</summary>
                      <Button size="sm" icon="plus" onClick={() => setSaleFor(p.id)}>
                        Log a sale
                      </Button>
                      <Button size="sm" variant="ghost" icon="eye" onClick={() => setStatsFor(p)}>
                        Views
                      </Button>
                      <Button size="sm" variant="ghost" icon="download" onClick={() => setImportFor(p)}>
                        Import CSV
                      </Button>
                    </details>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card label="Sales" title={orders.length ? `${orders.length} logged` : 'No sales logged yet'}>
        {orders.length ? (
          <ul className={styles.orders}>
            {orders.map((o) => {
              const refunded = o.refundedCents >= o.amountCents;
              return (
                <li key={o.id} className={styles.order}>
                  <span>
                    <strong>{m(o.amountCents)}</strong> {o.quantity > 1 ? `for ${o.quantity} items ` : ''}on {o.channelName}
                    {refunded ? ' (refunded)' : ''}
                  </span>
                  <span className={styles.orderMeta}>
                    {dateTime(o.soldAt)}
                    {o.feeCents ? `, ${m(o.feeCents)} fees` : ''}
                    {o.source === 'IMPORTED' ? ', imported' : ''}
                  </span>
                  <span className={styles.actions}>
                    {!refunded ? (
                      <Button size="sm" variant="ghost" onClick={() => act(() => refundOrderAction(o.id), 'Marked as refunded')} disabled={pending}>
                        Refunded
                      </Button>
                    ) : null}
                    {o.source === 'MANUAL' ? (
                      <Button size="sm" variant="ghost" icon="trash" aria-label="Remove this sale" onClick={() => act(() => deleteOrderAction(o.id), 'Sale removed')} disabled={pending} />
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.small}>When someone buys, press “Log a sale” on that marketplace, or import the marketplace’s sales export.</p>
        )}
      </Card>

      {kitFor ? (
        <KitModal
          placement={kitFor}
          imageIds={test.product.imageIds}
          running={running}
          pending={pending}
          onClose={() => setKitFor(null)}
          onListed={(url) =>
            act(() => markListedAction(kitFor.id, url), `${kitFor.channel.name}: marked as listed`, () => {
              sound('blip');
              setKitFor(null);
            })
          }
        />
      ) : null}

      {saleFor ? (
        <SaleModal
          key={saleFor}
          placements={placements}
          initial={saleFor === 'unknown' ? null : saleFor}
          priceCents={test.product.priceCents}
          currency={test.currency}
          pending={pending}
          onClose={() => setSaleFor(null)}
          onSave={(input) =>
            act(() => logSaleAction({ experimentId: test.id, ...input }), 'Sale logged', () => {
              setSaleFor(null);
              if (report.totals.sales + 1 === test.minSales) showBanner('GOAL REACHED', `${test.minSales} sales. Your rule is met.`, 'success');
            })
          }
        />
      ) : null}

      {statsFor ? (
        <StatsModal
          placement={statsFor}
          pending={pending}
          onClose={() => setStatsFor(null)}
          onSave={(s) => act(() => logStatsAction({ placementId: statsFor.id, ...s }), 'Views saved', () => setStatsFor(null))}
        />
      ) : null}

      {importFor ? <ImportModal placement={importFor} onClose={() => setImportFor(null)} onDone={() => router.refresh()} /> : null}

      <ConfirmDialog
        open={confirmEnd}
        title="End this test now?"
        description="Sales logged after this moment will not count. The final report is written straight away."
        confirmLabel="End test"
        tone="danger"
        onCancel={() => setConfirmEnd(false)}
        onConfirm={() => {
          setConfirmEnd(false);
          act(() => endTestAction(test.id), 'Test ended. The final report is ready.', () => router.push(`/app/reports/${test.id}`));
        }}
      />
    </div>
  );
}

function CopyBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className={styles.copyBlock}>
      <div className={styles.copyHead}>
        <span className="label">{label}</span>
        <Button
          size="sm"
          variant="ghost"
          icon="copy"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              toast(`${label} copied`, 'success');
            } catch {
              toast('Copy did not work here. Select the text and copy it.', 'warning');
            }
          }}
        >
          Copy
        </Button>
      </div>
      <pre className={styles.copyText}>{text}</pre>
    </div>
  );
}

function KitModal({
  placement,
  imageIds,
  running,
  pending,
  onClose,
  onListed,
}: {
  placement: HubPlacement;
  imageIds: string[];
  running: boolean;
  pending: boolean;
  onClose: () => void;
  onListed: (url: string) => void;
}) {
  const [url, setUrl] = useState(placement.listingUrl ?? '');
  const listed = placement.status === 'PUBLISHED';
  return (
    <Modal
      open
      onClose={onClose}
      title={`Post on ${placement.channel.name}`}
      description={`Copy the title, description and price below into ${placement.channel.name}. Post it there, then come back here to record views and sales.`}
      size="lg"
    >
      <div className={styles.kit}>
        <CopyBlock label="Title" text={placement.kit.title} />
        <CopyBlock label="Description" text={placement.kit.text} />
        <CopyBlock label="Price" text={placement.kit.price} />
        <div className={styles.copyBlock}>
          <span className="label">Photos</span>
          {imageIds.length ? (
            <ul className={styles.kitPhotos}>
              {imageIds.map((id, i) => (
                <li key={id}>
                  <a href={`/api/images/${id}?download=1`} aria-label={`Download photo ${i + 1}`}>
                    <img src={`/api/images/${id}`} alt="" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.small}>No photos uploaded. Use your own photos on the marketplace.</p>
          )}
        </div>
        <div className={styles.copyBlock}>
          <span className="label">Before you post</span>
          <ol className={styles.checklist}>
            {placement.kit.checklist.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
        </div>
        {running ? (
          <div className={styles.formGrid}>
            <Input label="Listing link (optional)" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" />
            <Button variant="primary" icon="check" loading={pending} onClick={() => onListed(url)}>
              {listed ? 'Save link' : 'Mark as listed'}
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

function SaleModal({
  placements,
  initial,
  priceCents,
  currency,
  pending,
  onClose,
  onSave,
}: {
  placements: HubPlacement[];
  initial: string | null;
  priceCents: number;
  currency: string;
  pending: boolean;
  onClose: () => void;
  onSave: (input: { placementId: string | null; quantity: number; amount: number; fee: number; soldAt: string; note?: string }) => void;
}) {
  const [placementId, setPlacementId] = useState(initial ?? 'unknown');
  const [quantity, setQuantity] = useState<number | null>(1);
  const [amount, setAmount] = useState<number | null>(priceCents / 100);
  const [amountEdited, setAmountEdited] = useState(false);
  const [fee, setFee] = useState<number | null>(0);
  const [when, setWhen] = useState(localInput(new Date()));
  const [note, setNote] = useState('');
  const options = [...placements.map((p) => ({ value: p.id, label: p.channel.name })), { value: 'unknown', label: 'Somewhere else or not sure' }];
  return (
    <Modal
      open
      onClose={onClose}
      title="Log a sale"
      description="One sale is one buyer. Log it when the buyer has paid."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon="check"
            loading={pending}
            onClick={() =>
              onSave({
                placementId: placementId === 'unknown' ? null : placementId,
                quantity: quantity ?? 1,
                amount: amount ?? 0,
                fee: fee ?? 0,
                soldAt: new Date(when).toISOString(),
                note: note || undefined,
              })
            }
          >
            Save sale
          </Button>
        </>
      }
    >
      <div className={styles.formGrid}>
        <Select label="Where it sold" options={options} value={placementId} onChange={setPlacementId} />
        <div className={styles.row2}>
          <CurrencyInput
            label="Buyer paid in total"
            currency={currency}
            value={amount}
            onChange={(v) => {
              setAmountEdited(true);
              setAmount(v);
            }}
          />
          <NumberInput
            label="Items"
            value={quantity}
            min={1}
            max={10000}
            onChange={(q) => {
              setQuantity(q);
              if (!amountEdited && q) setAmount((priceCents * q) / 100);
            }}
          />
        </div>
        <CurrencyInput label="Marketplace fees on this sale" currency={currency} value={fee} onChange={setFee} hint="0 if there were none" />
        <DateTimePicker label="When" value={when} onChange={setWhen} />
        <Textarea label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} placeholder="for example: student, picked up on campus" />
      </div>
    </Modal>
  );
}

function StatsModal({
  placement,
  pending,
  onClose,
  onSave,
}: {
  placement: HubPlacement;
  pending: boolean;
  onClose: () => void;
  onSave: (s: { views: number; likes: number; messages: number }) => void;
}) {
  const [views, setViews] = useState<number | null>(placement.stats?.views ?? 0);
  const [likes, setLikes] = useState<number | null>(placement.stats?.likes ?? 0);
  const [messages, setMessages] = useState<number | null>(placement.stats?.messages ?? 0);
  return (
    <Modal
      open
      onClose={onClose}
      title={`Views on ${placement.channel.name}`}
      description="Copy the totals the marketplace shows for your listing. Views tell you about reach. Likes and messages are applause: shown, never counted as evidence."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" loading={pending} onClick={() => onSave({ views: views ?? 0, likes: likes ?? 0, messages: messages ?? 0 })}>
            Save
          </Button>
        </>
      }
    >
      <div className={styles.row3}>
        <NumberInput label="Views so far" value={views} onChange={setViews} min={0} max={10000000} />
        <NumberInput label="Likes or saves" value={likes} onChange={setLikes} min={0} max={10000000} />
        <NumberInput label="Messages" value={messages} onChange={setMessages} min={0} max={10000000} />
      </div>
    </Modal>
  );
}

function ImportModal({ placement, onClose, onDone }: { placement: HubPlacement; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Modal
      open
      onClose={onClose}
      title={`Import sales from ${placement.channel.name}`}
      description="Download the orders or sales report (CSV) from the marketplace's seller pages, then add it here. Sales outside the test dates are left out; importing the same file twice adds nothing."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            icon="download"
            loading={pending}
            disabled={!text.trim()}
            onClick={() =>
              start(async () => {
                const res = await importSalesAction(placement.id, text);
                if (!res.ok) {
                  setResult(res.error);
                  return;
                }
                const r = res.data;
                setResult(
                  r.problem ??
                    `${r.imported} sale${r.imported === 1 ? '' : 's'} imported. ${r.duplicates ? `${r.duplicates} already there. ` : ''}${r.outside ? `${r.outside} outside the test dates. ` : ''}${r.skipped ? `${r.skipped} rows without a date or amount.` : ''}`.trim(),
                );
                if (r.imported) {
                  toast(`${r.imported} sales imported`, 'success');
                  onDone();
                }
              })
            }
          >
            Import
          </Button>
        </>
      }
    >
      <div className={styles.formGrid}>
        <label className={styles.drop}>
          <span className={styles.dropHint}>{fileName ?? 'Choose the CSV file'}</span>
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 900_000) {
                setResult('That file is too big. Export a shorter date range.');
                return;
              }
              setFileName(f.name);
              setText(await f.text());
              setResult(null);
            }}
          />
        </label>
        <Textarea label="Or paste the rows" value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={'Order ID,Sale Date,Quantity,Order Total,Fee\nA100,2026-12-07,1,12.00,0.80'} />
        <p className={styles.small}>Needs a date column and a total or price column. Quantity, fee and order ID columns are used when present.</p>
        {result ? (
          <p className={styles.small} role="status">
            {result}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
