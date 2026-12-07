import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { demoOffer } from '@/lib/demo';
import { BuyerOffer } from './BuyerOffer';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  if (slug !== demoOffer.slug) return { title: 'Offer not found' };
  return { title: `${demoOffer.name}: exam-prep templates`, description: 'Exam-prep templates for first-year students. €9, one-time payment.' };
}

// Part 1 serves one static demo offer. Part 2 loads offers from the database.
export default async function Page({ params }: Params) {
  const { slug } = await params;
  if (slug !== demoOffer.slug) notFound();
  return <BuyerOffer />;
}
