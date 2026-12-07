'use client';
/** Calm-skin building blocks for public buyer pages. No sounds, no blur, no world. */
import type { ReactNode } from 'react';
import { formatMoney } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';
import styles from './calm.module.css';

export function OfferCard({ name, tagline, includes, forWho, seller }: { name: string; tagline: string; includes: string[]; forWho?: string; seller?: string }) {
  return (
    <article className={styles.card}>
      <h1 className={styles.offerName}>{name}</h1>
      <p className={styles.tagline}>{tagline}</p>
      <h2 className={styles.sectionLabel}>What you get</h2>
      <ul className={styles.list}>
        {includes.map((item) => (
          <li key={item}>
            <Icon name="check" size={16} />
            {item}
          </li>
        ))}
      </ul>
      {forWho ? (
        <>
          <h2 className={styles.sectionLabel}>Who it is for</h2>
          <p className={styles.tagline}>{forWho}</p>
        </>
      ) : null}
      {seller ? <p className={styles.seller}>{seller}</p> : null}
    </article>
  );
}

export function PriceBlock({ amount, currency = 'EUR', per = 'one-time payment', note }: { amount: number; currency?: string; per?: string; note?: ReactNode }) {
  return (
    <div>
      <p className={styles.price}>
        <span className={`${styles.amount} tabular`}>{formatMoney(amount, currency)}</span>
        <span className={styles.per}>{per}</span>
      </p>
      {note ? <p className={styles.priceNote}>{note}</p> : null}
    </div>
  );
}

export function TermsBox({ terms }: { terms: { title: string; body: ReactNode }[] }) {
  return (
    <dl className={[styles.card, styles.terms].join(' ')}>
      {terms.map((t) => (
        <div key={t.title}>
          <dt>{t.title}</dt>
          <dd>{t.body}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CheckoutButton({ amount, currency = 'EUR', loading, onClick, disabled }: { amount: number; currency?: string; loading?: boolean; onClick?: () => void; disabled?: boolean }) {
  return (
    <div className={styles.checkout}>
      <button type="button" className={styles.pay} onClick={onClick} disabled={disabled || loading} aria-busy={loading || undefined}>
        {loading ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="lock" size={18} />}
        {loading ? 'Opening checkout' : `Pay ${formatMoney(amount, currency)}`}
      </button>
      <p className={styles.secure}>
        <Icon name="shield" size={14} />
        Card details go straight to the payment provider. The seller never sees them.
      </p>
    </div>
  );
}

export function Receipt({ orderRef, item, amount, currency = 'EUR', paidAt, next }: { orderRef: string; item: string; amount: number; currency?: string; paidAt: string; next: ReactNode }) {
  return (
    <section className={[styles.card, styles.receipt].join(' ')} aria-labelledby="receipt-title">
      <div className={styles.receiptHead}>
        <Icon name="check-circle" size={28} />
        <div>
          <h2 id="receipt-title" className={styles.receiptTitle}>
            Payment received
          </h2>
          <p className={styles.per}>Receipt {orderRef}</p>
        </div>
      </div>
      <dl className={styles.rows}>
        <div>
          <dt>Item</dt>
          <dd>{item}</dd>
        </div>
        <div>
          <dt>Paid on</dt>
          <dd>{paidAt}</dd>
        </div>
        <div className={styles.total}>
          <dt>Total</dt>
          <dd>{formatMoney(amount, currency)}</dd>
        </div>
      </dl>
      <p className={styles.next}>{next}</p>
    </section>
  );
}
