'use client';
/**
 * Founder section screens for Part 1: demo numbers in Demo mode, empty states in Live mode.
 * Part 2 swaps the demo data for the founder's own offers, experiments and payments.
 */
import {
  cityLightsFor,
  demoBuyersA,
  demoBuyersB,
  demoChannels,
  demoDays,
  demoExperiment,
  demoFunnel,
  demoOffers,
  demoPlacements,
  demoRule,
  type DemoPlacement,
} from '@/lib/demo';
import { formatCount, formatMoney } from '@/lib/format';
import { Card } from '@/components/ui/Glass';
import { StatTile } from '@/components/ui/StatTile';
import { Meter } from '@/components/ui/Meter';
import { BarChart, FunnelChart, LineChart } from '@/components/ui/charts';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { StatusPill } from '@/components/ui/StatusPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { Stepper } from '@/components/ui/Stepper';
import { FlipCard } from '@/components/ui/FlipCard';
import { LinkButton } from '@/components/ui/LinkButton';
import { Icon } from '@/components/ui/Icon';
import { usePrefs } from '@/components/shell/PrefsProvider';
import styles from './sections.module.css';

function useDemo() {
  return usePrefs().dataMode === 'DEMO';
}

const cpb = (p: { fee: number; buyers: number }) => (p.buyers ? p.fee / p.buyers : null);
const money2 = (n: number) => formatMoney(n, 'EUR', { cents: true });

const placementColumns: Column<DemoPlacement>[] = [
  { key: 'channel', header: 'Channel', sortValue: (r) => r.channel, footer: 'Total' },
  { key: 'visitors', header: 'Visitors', align: 'right', sortValue: (r) => r.visitors, footer: formatCount(demoExperiment.visitors) },
  { key: 'buyers', header: 'Buyers', align: 'right', sortValue: (r) => r.buyers, footer: demoExperiment.buyers },
  { key: 'fee', header: 'Fee', align: 'right', sortValue: (r) => r.fee, render: (r) => (r.fee ? formatMoney(r.fee) : 'Free'), footer: formatMoney(demoExperiment.spend) },
  {
    key: 'cpb',
    header: 'Cost per buyer',
    align: 'right',
    sortValue: (r) => cpb(r) ?? Number.POSITIVE_INFINITY,
    render: (r) => (cpb(r) === null ? 'No buyers' : money2(cpb(r)!)),
    footer: money2(demoExperiment.spend / demoExperiment.buyers),
  },
  { key: 'status', header: 'Status', render: (r) => <StatusPill status={r.status} /> },
];

export function CommandCenterContent() {
  const demo = useDemo();
  if (!demo) {
    return (
      <EmptyState
        icon="radar"
        title="No experiment is running"
        body="Write an offer, lock a success rule and launch. Visitors, buyers and the cost of each buyer then show up here as they happen."
        action={
          <LinkButton href="/app/start" variant="primary" icon="flag">
            Go to Launch
          </LinkButton>
        }
      />
    );
  }
  const e = demoExperiment;
  return (
    <>
      <div className={styles.stats}>
        <StatTile label="Buyers" icon="users" value={e.buyers} unit={`of ${demoRule.minBuyers} needed`} delta={{ text: '+3 since yesterday', good: true }} />
        <StatTile label="Visitors" icon="eye" value={formatCount(e.visitors)} hint="People who opened the offer page." />
        <StatTile
          label="Cost per buyer"
          icon="coin"
          value={money2(e.spend / e.buyers)}
          unit={`limit ${formatMoney(demoRule.maxCostPerBuyer)}`}
          why={`All channel fees (${formatMoney(e.spend)}) divided by all buyers (${e.buyers}). Free channels count as €0.`}
        />
        <StatTile label="Time left" icon="clock" value={demoRule.days - e.day} unit="days" hint={`Day ${e.day} of ${demoRule.days}.`} />
      </div>
      <Card label="Success rule, locked before launch">
        <div className={styles.stack}>
          <Meter label={`At least ${demoRule.minBuyers} paying buyers`} value={e.buyers} max={15} target={demoRule.minBuyers} caption={`${e.buyers} of ${demoRule.minBuyers}`} />
          <Meter label={`No more than ${formatMoney(demoRule.maxCostPerBuyer)} per buyer`} value={e.spend / e.buyers} max={demoRule.maxCostPerBuyer * 1.5} target={demoRule.maxCostPerBuyer} tone="success" caption={`${money2(e.spend / e.buyers)} so far`} />
          <p className={styles.text}>The city lights follow the first line: {cityLightsFor(e.buyers, demoRule.minBuyers)}% of windows are lit.</p>
        </div>
      </Card>
      <div className={styles.two}>
        <Card>
          <LineChart
            title="Buyers so far"
            labels={demoDays}
            series={[
              { id: 'a', label: 'Experiment A (€9)', values: demoBuyersA },
              { id: 'b', label: 'Experiment B (€12, last month)', values: demoBuyersB, comparison: true },
            ]}
          />
        </Card>
        <Card>
          <BarChart title="Buyers by channel" bars={demoPlacements.map((p) => ({ id: p.id, label: p.channel, value: p.buyers }))} />
        </Card>
      </div>
      <DataTable caption="Placements in this experiment" showCaption rows={demoPlacements} rowKey={(r) => r.id} columns={placementColumns} initialSort={{ key: 'buyers', dir: 'desc' }} />
    </>
  );
}

export function OffersContent() {
  const demo = useDemo();
  if (!demo) {
    return <EmptyState icon="store" title="No offers yet" body="An offer is the one thing you sell in a test: what it is, who it is for, what the buyer gets and the price. The offer editor arrives in the next build step." />;
  }
  return (
    <div className={styles.stack}>
      {demoOffers.map((o) => (
        <Card key={o.id}>
          <div className={styles.offerRow}>
            <div>
              <p className={styles.offerName}>
                {o.name}, {formatMoney(o.price)}
              </p>
              <p className={styles.offerMeta}>{o.note}</p>
            </div>
            <div className={styles.actions}>
              <StatusPill status={o.status} />
              {o.slug ? (
                <LinkButton href={`/o/${o.slug}`} size="sm" icon="external" target="_blank" rel="noopener">
                  Buyer page
                </LinkButton>
              ) : null}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function LaunchContent() {
  const demo = useDemo();
  if (!demo) {
    return (
      <>
        <Stepper
          current={0}
          steps={[
            { id: 'offer', label: 'Offer', description: 'Pick what you sell.' },
            { id: 'rule', label: 'Success rule', description: 'Locked before launch.' },
            { id: 'channels', label: 'Channels', description: 'Where people see it.' },
            { id: 'launch', label: 'Launch', description: 'Placements go out.' },
          ]}
        />
        <EmptyState icon="flag" title="Nothing to launch yet" body="Start with an offer. Then set the rule that decides if the test worked, before you see any result." />
      </>
    );
  }
  return (
    <>
      <Stepper
        current={4}
        steps={[
          { id: 'offer', label: 'Offer', description: 'StudyStack, €9.' },
          { id: 'rule', label: 'Success rule', description: 'Locked on 1 Dec.' },
          { id: 'channels', label: 'Channels', description: '4 channels.' },
          { id: 'launch', label: 'Launch', description: 'Running since 1 Dec.' },
        ]}
      />
      <Card label="Experiment A: StudyStack at €9" actions={<StatusPill status="LOCKED" />}>
        <div className={styles.rule}>
          <div className={styles.ruleItem}>
            <span className={styles.ruleValue}>{demoRule.minBuyers} buyers</span>
            <span className={styles.ruleLabel}>at least, paying full price</span>
          </div>
          <div className={styles.ruleItem}>
            <span className={styles.ruleValue}>{formatMoney(demoRule.maxCostPerBuyer)}</span>
            <span className={styles.ruleLabel}>at most per buyer, fees included</span>
          </div>
          <div className={styles.ruleItem}>
            <span className={styles.ruleValue}>{demoRule.days} days</span>
            <span className={styles.ruleLabel}>from the first placement</span>
          </div>
        </div>
      </Card>
      <Card label="Next: Experiment B" actions={<StatusPill status="DRAFT" />}>
        <p className={styles.text}>Same offer at €12 through the two channels that sold best. If at least 8 people pay €12, the higher price holds.</p>
      </Card>
    </>
  );
}

export function ChannelsContent() {
  const demo = useDemo();
  if (!demo) {
    return <EmptyState icon="broadcast" title="No channels yet" body="Channels are the newsletters, groups and pages that can show your offer. Partners add theirs, and you can add your own links." />;
  }
  return (
    <DataTable
      caption="Channels you can use"
      showCaption
      rows={demoChannels}
      rowKey={(r) => r.id}
      initialSort={{ key: 'audience', dir: 'desc' }}
      columns={[
        { key: 'name', header: 'Channel', sortValue: (r) => r.name },
        { key: 'kind', header: 'Type', sortValue: (r) => r.kind },
        { key: 'audience', header: 'Audience', align: 'right', sortValue: (r) => r.audience, render: (r) => (r.audience ? formatCount(r.audience) : 'Your contacts') },
        { key: 'fee', header: 'Fee', align: 'right', sortValue: (r) => r.fee, render: (r) => (r.fee ? formatMoney(r.fee) : 'Free') },
        { key: 'publishing', header: 'How it goes out', render: (r) => r.publishing },
      ]}
    />
  );
}

export function ReportsContent() {
  const demo = useDemo();
  if (!demo) {
    return <EmptyState icon="report" title="No reports yet" body="A report is written when an experiment ends: who paid, through which channel, what each buyer cost, and whether the locked rule was met." />;
  }
  const e = demoExperiment;
  return (
    <>
      <Card>
        <div className={styles.verdict}>
          <span className={styles.verdictIcon} aria-hidden="true">
            <Icon name="target" size={22} />
          </span>
          <div>
            <p className={styles.verdictTitle}>Not decided yet: {e.buyers} of {demoRule.minBuyers} buyers with {demoRule.days - e.day} days left</p>
            <p className={styles.text}>The cost per buyer ({money2(e.spend / e.buyers)}) is inside the limit. Only payments count towards the rule: likes, comments and sign-ups never do.</p>
          </div>
        </div>
      </Card>
      <div className={styles.two}>
        <Card>
          <FunnelChart title="From visit to payment" steps={demoFunnel} />
        </Card>
        <Card>
          <BarChart
            title="Cost per buyer by channel"
            format={(n) => money2(n)}
            bars={demoPlacements.filter((p) => p.buyers > 0).map((p) => ({ id: p.id, label: p.channel, value: p.fee / p.buyers }))}
            footnote="Free channels cost €0 per buyer. Channels without buyers are left out."
          />
        </Card>
      </div>
    </>
  );
}

const TOOLS = [
  { id: 'pestel', name: 'PESTEL', front: 'Scan the outside world: political, economic, social, technological, environmental and legal shifts.', back: 'Ends in: one offer aimed at the shift you think matters most, tested with the people it affects.' },
  { id: 'forces', name: 'Five Forces', front: 'Rivals, new entrants, substitutes, buyers and suppliers: who takes a share of your price.', back: 'Ends in: a price test. If buyers have power, see whether they still pay €9 when free options exist.' },
  { id: 'tows', name: 'SWOT to TOWS', front: 'Pair strengths with opportunities (and so on) to get strategies, not a list.', back: 'Ends in: one strength-opportunity strategy turned into an offer and a channel.' },
  { id: 'kernel', name: 'Strategy kernel', front: 'Name the problem, choose a guiding policy, then the actions that follow from it.', back: 'Ends in: the first coherent action as an experiment with a locked rule.' },
  { id: 'emergent', name: 'Emergent strategy', front: 'Plans are deliberate, but what works often shows up in the results first.', back: 'Ends in: a follow-up test on the channel or buyer group that surprised you.' },
  { id: 'adopters', name: 'Adopter groups', front: 'Innovators and early adopters buy first; the early majority waits for proof.', back: 'Ends in: a test aimed at the early adopters, with the channel where they gather.' },
];

export function StrategyContent() {
  return (
    <>
      <p className={styles.text}>Turn a card to see the experiment each tool leads to. The full tools arrive in Part 3.</p>
      <div className={styles.three}>
        {TOOLS.map((t) => (
          <FlipCard
            key={t.id}
            label={t.name}
            height={210}
            front={
              <>
                <span className={styles.flipTitle}>{t.name}</span>
                <span className={styles.flipBody}>{t.front}</span>
              </>
            }
            back={
              <>
                <span className="label">Experiment</span>
                <span className={styles.flipBody}>{t.back}</span>
              </>
            }
          />
        ))}
      </div>
    </>
  );
}
