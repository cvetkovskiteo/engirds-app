import { money } from '@/server/reports/compute';

/**
 * The listing kit: everything a founder needs to post the offer on one marketplace,
 * built from the single product source. Pure function, no database.
 */
export type ListingProduct = {
  name: string;
  pitch: string;
  description: string;
  audience: string;
  category: string;
  kind: 'PHYSICAL' | 'DIGITAL' | 'PILOT';
  priceCents: number;
  currency: string;
};

export type ListingChannel = {
  key: string;
  name: string;
  kind: string;
  titleLimit: number | null;
  textLimit: number | null;
  linksInText: boolean;
};

export type ListingKit = { title: string; text: string; price: string; checklist: string[] };

function clip(s: string, limit: number | null): string {
  if (!limit || s.length <= limit) return s;
  const cut = s.slice(0, limit - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

const stripLinks = (s: string) => s.replace(/\bhttps?:\/\/\S+/gi, '').replace(/\s{2,}/g, ' ').trim();

export function buildListingKit(product: ListingProduct, channel: ListingChannel, shortCode: string): ListingKit {
  const price = money(product.priceCents, product.currency);
  const titleBase = product.pitch && product.pitch.length < 60 ? `${product.name}: ${product.pitch}` : product.name;
  const title = clip(titleBase, channel.titleLimit);

  const parts = [product.pitch, product.description].map((s) => s.trim()).filter(Boolean);
  if (product.audience) parts.push(`Made for ${product.audience.replace(/\.$/, '')}.`);
  if (product.kind === 'DIGITAL') parts.push('Digital product: delivered after payment.');
  if (product.kind === 'PILOT') parts.push('Early access: you help shape it and get it first.');
  if (channel.kind === 'WHOLESALE') parts.push(`Price per unit: ${price}. Ask about bulk orders.`);
  else parts.push(`Price: ${price}.`);
  if (channel.kind === 'DIRECT') parts.push(`Code: ${shortCode}`);
  else parts.push('Message me with any question.');

  let text = parts.join('\n\n');
  if (!channel.linksInText) text = stripLinks(text);
  text = clip(text, channel.textLimit);

  const checklist = [
    `Add your photos first; the first photo decides most clicks.`,
    channel.kind === 'WHOLESALE' ? `Set a minimum order and a price per unit (${price}).` : `Set the price to ${price}, the same everywhere in this test.`,
    product.category ? `Pick the closest category (${product.category}).` : 'Pick the closest category.',
  ];
  if (!channel.linksInText) checklist.push('Leave out web links: this marketplace removes or penalises them.');
  if (channel.kind === 'DIRECT') checklist.push(`Ask each buyer for the code ${shortCode}, so the sale counts here.`);
  else checklist.push("Follow the marketplace's own seller rules, and say honestly that you made it.");
  checklist.push('After posting, copy the listing link and press "Mark as listed".');
  return { title, text, price, checklist };
}
