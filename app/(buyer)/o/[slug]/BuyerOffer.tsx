'use client';
import { useState } from 'react';
import { demoOffer } from '@/lib/demo';
import { CheckoutButton, OfferCard, PriceBlock, Receipt, TermsBox } from '@/components/ui/calm';
import styles from './offer.module.css';

const TERMS = [
  { title: 'Delivery', body: 'A download link arrives by email within 5 minutes of paying. It works for 30 days.' },
  { title: 'Refunds', body: 'Full refund within 14 days if it is not what you expected. Reply to the receipt email.' },
  { title: 'Your data', body: 'Your email is used to send the download and the receipt. Nothing else, and it is never sold.' },
];

export function BuyerOffer() {
  const [state, setState] = useState<'idle' | 'loading' | 'paid'>('idle');
  return (
    <main className={styles.page}>
      <p className={styles.demo} role="note">
        Demo page. Payments are switched on in a later step, so no money moves here.
      </p>
      <div className={styles.grid}>
        <OfferCard
          name={demoOffer.name}
          tagline="Exam-prep templates for first-year students: turn a semester of notes into one-page summaries and a revision plan you will actually follow."
          includes={['30 one-page summary templates', 'A 4-week revision planner', 'Past-paper checklists for 6 common first-year courses', 'Notion and PDF versions']}
          forWho="First-year university students with exams in the next two months."
          seller="Sold by the StudyStack founder, a student at your university."
        />
        <aside className={styles.side}>
          <div className={styles.buy}>
            <PriceBlock amount={demoOffer.price} currency={demoOffer.currency} note="Price includes VAT." />
            {state === 'paid' ? null : (
              <CheckoutButton
                amount={demoOffer.price}
                currency={demoOffer.currency}
                loading={state === 'loading'}
                onClick={() => {
                  setState('loading');
                  window.setTimeout(() => setState('paid'), 900);
                }}
              />
            )}
          </div>
          {state === 'paid' ? (
            <Receipt
              orderRef="TM-DEMO-0001"
              item={`${demoOffer.name} template pack`}
              amount={demoOffer.price}
              currency={demoOffer.currency}
              paidAt={new Intl.DateTimeFormat('en-IE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date())}
              next="Check your inbox for the download link. Demo: no payment was taken and no email was sent."
            />
          ) : null}
          <TermsBox terms={TERMS} />
        </aside>
      </div>
    </main>
  );
}
