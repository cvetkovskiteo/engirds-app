'use client';
import { useState, type ReactNode } from 'react';
import * as fx from '@/lib/effects';
import { demoExperiment, demoPlacements, type DemoPlacement } from '@/lib/demo';
import { formatMoney } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Card, Glass } from '@/components/ui/Glass';
import { IconButton } from '@/components/ui/IconButton';
import { Tabs, TabPanel } from '@/components/ui/Tabs';
import { Toggle } from '@/components/ui/Toggle';
import { Slider } from '@/components/ui/Slider';
import { Input, Textarea } from '@/components/ui/Field';
import { CurrencyInput, NumberInput } from '@/components/ui/NumberInput';
import { DateTimePicker } from '@/components/ui/DateTimePicker';
import { MultiSelect, Select } from '@/components/ui/Select';
import { StatTile } from '@/components/ui/StatTile';
import { Meter } from '@/components/ui/Meter';
import { Stepper } from '@/components/ui/Stepper';
import { PersonCard } from '@/components/ui/PersonCard';
import { BarChart, FunnelChart, LineChart } from '@/components/ui/charts';
import { WhyChip } from '@/components/ui/WhyChip';
import { FlipCard } from '@/components/ui/FlipCard';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { StatusPill } from '@/components/ui/StatusPill';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { CheckoutButton, OfferCard, PriceBlock, Receipt, TermsBox } from '@/components/ui/calm';
import { SectionFrame } from '@/components/shell/SectionFrame';
import styles from './StyleGuide.module.css';

function Block({ n, title, note, children, wide }: { n: number; title: string; note?: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={[styles.block, wide ? styles.wide : ''].join(' ')} aria-labelledby={`sg-${n}`} id={`c${n}`}>
      <header className={styles.blockHead}>
        <span className={styles.num}>{n}</span>
        <h2 id={`sg-${n}`} className={styles.blockTitle}>
          {title}
        </h2>
      </header>
      {note ? <p className={styles.note}>{note}</p> : null}
      <div className={styles.demo}>{children}</div>
    </section>
  );
}

const CHANNELS = [
  { value: 'newsletter', label: 'Campus newsletter' },
  { value: 'deals', label: 'Student deals page' },
  { value: 'telegram', label: 'Telegram study group' },
  { value: 'direct', label: 'Direct link' },
];

export function StyleGuide() {
  const [tab, setTab] = useState('overview');
  const [toggle, setToggle] = useState(true);
  const [score, setScore] = useState(3);
  const [qty, setQty] = useState<number | null>(12);
  const [price, setPrice] = useState<number | null>(9);
  const [when, setWhen] = useState('2026-12-14T09:00');
  const [channel, setChannel] = useState('newsletter');
  const [picked, setPicked] = useState<string[]>(['newsletter', 'telegram']);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <SectionFrame title="Style guide" description="Every interface component, live. Tokens come from styles/tokens.css; nothing here is a picture." backLabel="Back">
      <div className={styles.grid}>
        <Block n={1} title="Glass and Card">
          <Glass>Plain glass panel: translucent navy, blur, hairline border.</Glass>
          <Card label="Card label" title="Card with a title" actions={<StatusPill status="LIVE" />}>
            <p className={styles.text}>Cards group one idea. Text on glass stays above 4.5:1 contrast.</p>
          </Card>
        </Block>

        <Block n={2} title="Button" note="Hover lifts 2px with a cyan glow; pressing scales to 0.97.">
          <div className={styles.row}>
            <Button>Default</Button>
            <Button variant="primary">Primary</Button>
            <Button variant="danger">Delete offer</Button>
            <Button icon="plus">With icon</Button>
            <Button variant="primary" loading={loading} onClick={() => { setLoading(true); window.setTimeout(() => setLoading(false), 1500); }}>
              Save offer
            </Button>
            <Button variant="ghost" icon="arrow-left" size="sm">Ghost</Button>
          </div>
        </Block>

        <Block n={3} title="IconButton">
          <div className={styles.row}>
            <IconButton icon="settings" label="Settings" size="sm" />
            <IconButton icon="sound-on" label="Sound" />
            <IconButton icon="gauge" label="Lite mode" pressed />
            <IconButton icon="close" label="Close" size="lg" />
          </div>
        </Block>

        <Block n={4} title="Tabs" note="Arrow keys move between tabs.">
          <Tabs
            label="Report views"
            value={tab}
            onChange={setTab}
            idPrefix="sg"
            tabs={[
              { id: 'overview', label: 'Overview', icon: 'gauge' },
              { id: 'channels', label: 'Channels', icon: 'broadcast', badge: 4 },
              { id: 'buyers', label: 'Buyers', icon: 'users' },
            ]}
          />
          <TabPanel id="overview" tab={tab} idPrefix="sg">
            <p className={styles.text}>Overview: {demoExperiment.buyers} buyers from {demoExperiment.visitors} visitors.</p>
          </TabPanel>
          <TabPanel id="channels" tab={tab} idPrefix="sg">
            <p className={styles.text}>Four channels ran this offer.</p>
          </TabPanel>
          <TabPanel id="buyers" tab={tab} idPrefix="sg">
            <p className={styles.text}>Ten people paid.</p>
          </TabPanel>
        </Block>

        <Block n={5} title="Toggle">
          <Toggle checked={toggle} onChange={setToggle} label="Email me when someone pays" description="One email per buyer, sent by the worker." />
        </Block>

        <Block n={6} title="Slider (1 to 5)">
          <Slider label="Buyer power" value={score} onChange={setScore} steps={['Very low', 'Low', 'Medium', 'High', 'Very high']} hint="How easily students can switch to a free alternative." />
        </Block>

        <Block n={7} title="Inputs" note="Text, long text, number, money, date and time." wide>
          <div className={styles.cols}>
            <Input label="Offer name" placeholder="StudyStack" defaultValue="StudyStack" />
            <NumberInput label="Minimum buyers" value={qty} onChange={setQty} min={1} max={500} hint="The rule is met at this many paying buyers." />
            <CurrencyInput label="Price" value={price} onChange={setPrice} />
            <DateTimePicker label="Publish at" value={when} onChange={setWhen} hint="Your local time." />
            <Textarea label="What the buyer gets" defaultValue="30 one-page summary templates and a 4-week revision planner." />
            <Input label="Email" type="email" error="Enter a valid email address." defaultValue="mila@" />
          </div>
        </Block>

        <Block n={8} title="Select and MultiSelect">
          <Select label="Channel" value={channel} onChange={setChannel} options={CHANNELS} />
          <MultiSelect label="Channels for this test" value={picked} onChange={setPicked} options={CHANNELS} max={3} />
        </Block>

        <Block n={9} title="StatTile">
          <div className={styles.cols2}>
            <StatTile label="Buyers" icon="users" value={demoExperiment.buyers} unit="of 12" delta={{ text: '+2 since yesterday', good: true }} />
            <StatTile
              label="Cost per buyer"
              icon="coin"
              value={formatMoney(demoExperiment.spend / demoExperiment.buyers, 'EUR', { cents: true })}
              why={`Fees €${demoExperiment.spend} ÷ ${demoExperiment.buyers} buyers. Free channels count as €0.`}
            />
          </div>
        </Block>

        <Block n={10} title="Meter">
          <Meter label="Buyers against the rule" value={10} max={15} target={12} caption="10 of 12" />
          <Meter label="Days used" value={6} max={14} caption="Day 6 of 14" />
          <Meter label="Budget" value={38} max={40} tone="warning" caption="€38 of €40" />
        </Block>

        <Block n={11} title="Stepper" wide>
          <Stepper
            current={2}
            steps={[
              { id: 'offer', label: 'Offer', description: 'What you sell and for how much.' },
              { id: 'rule', label: 'Success rule', description: 'Locked before launch.' },
              { id: 'channels', label: 'Channels', description: 'Where people see it.' },
              { id: 'launch', label: 'Launch', description: 'Placements go out.' },
            ]}
          />
        </Block>

        <Block n={12} title="PersonCard">
          <PersonCard name="Lena Brandt" detail="Paid €9 via Campus newsletter" meta="Today, 14:02" aside={<StatusPill tone="success">Paid</StatusPill>} />
          <PersonCard name="Campus Weekly" detail="Partner: newsletter, 4,200 readers" aside={<StatusPill status="PUBLISHED" />} />
        </Block>

        <Block n={13} title="Charts" note="Hover the line chart for values. Each chart has a table for screen readers." wide>
          <div className={styles.cols2}>
            <LineChart
              title="Buyers per day"
              labels={['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6']}
              series={[
                { id: 'a', label: 'Experiment A (€9)', values: [1, 1, 3, 5, 7, 10] },
                { id: 'b', label: 'Experiment B (€12)', values: [0, 1, 1, 2, 3, 4], comparison: true },
              ]}
            />
            <BarChart title="Buyers by channel" bars={demoPlacements.map((p) => ({ id: p.id, label: p.channel, value: p.buyers }))} highlight="newsletter" />
            <FunnelChart
              title="From visit to payment"
              steps={[
                { id: 'v', label: 'Visited the offer page', value: 275 },
                { id: 'c', label: 'Opened checkout', value: 41 },
                { id: 'p', label: 'Paid', value: 10 },
              ]}
            />
          </div>
        </Block>

        <Block n={14} title="WhyChip">
          <p className={styles.text}>
            Cost per buyer is €3.00 <WhyChip>Campus newsletter fee €18 ÷ 6 buyers = €3.00 per buyer.</WhyChip>
          </p>
        </Block>

        <Block n={15} title="FlipCard">
          <FlipCard
            label="Five Forces card"
            front={
              <>
                <span className="label">Substitutes</span>
                <span className={styles.flipText}>Free summaries on student forums</span>
                <span className={styles.muted}>Turn the card for the evidence</span>
              </>
            }
            back={
              <>
                <span className="label">Evidence</span>
                <span className={styles.flipText}>6 of 10 buyers said they tried free notes first.</span>
                <span className={styles.muted}>From the checkout question</span>
              </>
            }
          />
        </Block>

        <Block n={16} title="Banner" note="showBanner(title, subtitle, tone). Plays the chime.">
          <div className={styles.row}>
            <Button onClick={() => fx.showBanner('Target met', '12 buyers from 280 visitors', 'success')}>Success</Button>
            <Button onClick={() => fx.showBanner('Rule missed', '4 of 12 buyers when the test ended', 'warning')}>Warning</Button>
            <Button onClick={() => fx.showBanner('Experiment launched', 'Placements go out over the next hour')}>Neutral</Button>
          </div>
        </Block>

        <Block n={17} title="Level-up toast" note="levelUp(title, detail): particle burst and the arp sound.">
          <Button icon="sparkle" onClick={() => fx.levelUp('First paying buyer', 'Someone paid €9 through the campus newsletter')}>
            Level up
          </Button>
        </Block>

        <Block n={18} title="Toasts" note="toast(message, kind). Top right, gone after 3 seconds, read out by screen readers.">
          <div className={styles.row}>
            <Button onClick={() => fx.toast('Offer saved')}>Info</Button>
            <Button onClick={() => fx.toast('Placement published', 'success')}>Success</Button>
            <Button onClick={() => fx.toast('The partner has not confirmed yet', 'warning')}>Warning</Button>
          </div>
        </Block>

        <Block n={19} title="Modal and ConfirmDialog" note="Esc closes a dialog before it does anything else.">
          <div className={styles.row}>
            <Button onClick={() => setModal(true)}>Open modal</Button>
            <Button variant="primary" icon="lock" onClick={() => setConfirm(true)}>
              Lock the rule
            </Button>
          </div>
          <Modal open={modal} onClose={() => setModal(false)} title="Placement details" description="Campus newsletter, published on Monday at 09:00.">
            <p className={styles.text}>80 visitors and 6 buyers came through this placement.</p>
          </Modal>
          <ConfirmDialog
            open={confirm}
            title="Lock the success rule?"
            description="12 buyers at €5 or less each within 14 days. After locking, the rule cannot change for this experiment."
            confirmLabel="Lock the rule"
            onCancel={() => setConfirm(false)}
            onConfirm={() => {
              setConfirm(false);
              fx.toast('Rule locked', 'success');
            }}
          />
        </Block>

        <Block n={20} title="StatusPill">
          <div className={styles.row}>
            {['PENDING', 'SCHEDULED', 'PUBLISHED', 'DECLINED', 'FAILED', 'CANCELED', 'UNCERTAIN'].map((s) => (
              <StatusPill key={s} status={s} />
            ))}
          </div>
        </Block>

        <Block n={21} title="DataTable" note="Click a column header to sort." wide>
          <DataTable<DemoPlacement>
            caption="Placements in Experiment A"
            showCaption
            rows={demoPlacements}
            rowKey={(r) => r.id}
            initialSort={{ key: 'buyers', dir: 'desc' }}
            columns={[
              { key: 'channel', header: 'Channel', sortValue: (r) => r.channel, footer: 'Total' },
              { key: 'visitors', header: 'Visitors', align: 'right', sortValue: (r) => r.visitors, footer: demoExperiment.visitors },
              { key: 'buyers', header: 'Buyers', align: 'right', sortValue: (r) => r.buyers, footer: demoExperiment.buyers },
              { key: 'fee', header: 'Fee', align: 'right', sortValue: (r) => r.fee, render: (r) => (r.fee ? formatMoney(r.fee) : 'Free'), footer: formatMoney(demoExperiment.spend) },
              { key: 'cpb', header: 'Cost per buyer', align: 'right', sortValue: (r) => (r.buyers ? r.fee / r.buyers : Infinity), render: (r) => (r.buyers ? formatMoney(r.fee / r.buyers, 'EUR', { cents: true }) : 'No buyers') },
              { key: 'status', header: 'Status', render: (r) => <StatusPill status={r.status} /> },
            ]}
          />
        </Block>

        <Block n={22} title="EmptyState">
          <EmptyState icon="store" title="No offers yet" body="An offer is the one thing you sell in a test: what it is, who it is for and the price." action={<Button variant="primary" icon="plus">Create an offer</Button>} />
        </Block>

        <Block n={23} title="Calm skin (buyer pages)" note="Same colours and type. No world, blur, sound or HUD. Open /o/studystack for the full page." wide>
          <div className={styles.calm}>
            <OfferCard name="StudyStack" tagline="Exam-prep templates for first-year students." includes={['30 one-page summaries', 'A 4-week revision planner']} />
            <div className={styles.calmSide}>
              <PriceBlock amount={9} note="Price includes VAT." />
              <CheckoutButton amount={9} onClick={() => fx.toast('Demo: checkout is switched on in Part 2')} />
              <TermsBox terms={[{ title: 'Refunds', body: 'Full refund within 14 days.' }]} />
              <Receipt orderRef="TM-DEMO-0001" item="StudyStack template pack" amount={9} paidAt="7 Dec 2026, 14:02" next="The download link is in your inbox." />
            </div>
          </div>
        </Block>
      </div>
    </SectionFrame>
  );
}
