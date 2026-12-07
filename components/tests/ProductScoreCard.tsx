import type { Report } from '@/server/reports/compute';
import { scoreProduct } from '@/server/reports/productScore';
import { Card } from '@/components/ui/Glass';
import styles from './tests.module.css';

type Props = {
  report: Report;
  minSales: number;
  minViews: number;
  placementCount: number;
  listedCount: number;
  priceCents: number;
  currency: string;
};

export function ProductScoreCard(props: Props) {
  const result = scoreProduct(props);
  return (
    <Card label="Strategy Lab + test evidence" title="Product score">
      <div className={styles.scoreTop}>
        <div className={styles.scoreNumber} aria-label={`Product score ${result.score} out of 100`}>
          <strong>{result.score}</strong><span>/100</span>
        </div>
        <div className={styles.scoreSummary}>
          <strong>{result.label}</strong>
          <p>{result.confidence}</p>
        </div>
      </div>

      <div className={styles.scoreFactors}>
        {result.factors.map((factor) => (
          <div className={styles.scoreFactor} key={factor.label}>
            <div className={styles.scoreFactorHead}>
              <strong>{factor.label}</strong>
              <span>{factor.points}/{factor.outOf}</span>
            </div>
            <div className={styles.scoreTrack} aria-hidden="true"><span style={{ width: `${(factor.points / factor.outOf) * 100}%` }} /></div>
            <p>{factor.detail}</p>
          </div>
        ))}
      </div>

      <div className={styles.strategyReview}>
        <h4>What the Strategy Lab suggests</h4>
        {result.strategyNotes.map((item) => (
          <div className={styles.strategyNote} key={item.lens}>
            <strong>{item.lens}</strong>
            <p>{item.note}</p>
          </div>
        ))}
      </div>
      <p className={styles.scoreFootnote}>This score and its notes are calculated locally from your test rule and recorded results; no external AI service is used. It is a guide, not a prediction. Likes and messages do not count as sales.</p>
    </Card>
  );
}
