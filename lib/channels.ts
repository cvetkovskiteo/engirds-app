/**
 * The channel directory: where a founder can put an offer.
 * Names are plain text only (no logos, no brand colours).
 *
 * None of the marketplaces below lets an app post listings for an ordinary seller,
 * so they are ASSISTED: Test Market prepares the listing (title, text, price, photos),
 * the founder posts it, then logs sales or imports the marketplace's sales CSV.
 * `connectNote` says this honestly in the interface. Check each marketplace's own
 * seller terms before going live; fees and rules change.
 */
export type ChannelKind = 'MARKETPLACE' | 'WHOLESALE' | 'DIRECT';

export type ChannelSeed = {
  key: string;
  name: string;
  kind: ChannelKind;
  method: 'ASSISTED' | 'DIRECT';
  audience: string;
  accepts: ('PHYSICAL' | 'DIGITAL' | 'PILOT')[];
  feeNote: string;
  connectNote: string;
  /** Title length the listing kit keeps to (null when the marketplace sets none we rely on). */
  titleLimit: number | null;
  textLimit: number | null;
  /** Whether the listing text may contain a web link. Most marketplaces remove them. */
  linksInText: boolean;
};

export const channelCatalog: ChannelSeed[] = [
  {
    key: 'facebook-marketplace',
    name: 'Facebook Marketplace',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Local buyers near you, everyday items',
    accepts: ['PHYSICAL'],
    feeNote: 'Local pickup is free; shipped orders can carry a selling fee',
    connectNote: 'No listing API for individual sellers. Post it with the listing kit; buyers message you.',
    titleLimit: 100,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'vinted',
    name: 'Vinted',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Second-hand fashion, books and home items, mostly in Europe',
    accepts: ['PHYSICAL'],
    feeNote: 'Usually free for private sellers; buyers pay a protection fee',
    connectNote: 'Private sellers post in the app. Integrations exist only for professional sellers.',
    titleLimit: null,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'temu',
    name: 'Temu',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Bargain shoppers buying at low prices',
    accepts: ['PHYSICAL'],
    feeNote: 'Set by your seller agreement',
    connectNote: 'Needs an approved seller account; its seller API is for approved sellers only. Log or import sales here.',
    titleLimit: null,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'alibaba',
    name: 'Alibaba.com',
    kind: 'WHOLESALE',
    method: 'ASSISTED',
    audience: 'Business buyers ordering in bulk (wholesale)',
    accepts: ['PHYSICAL'],
    feeNote: 'Paid supplier membership',
    connectNote: 'Wholesale only and needs a supplier account. Tests whether shops would stock your product.',
    titleLimit: null,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'aliexpress',
    name: 'AliExpress',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Shoppers worldwide buying direct from sellers',
    accepts: ['PHYSICAL'],
    feeNote: 'Commission on each sale',
    connectNote: 'Needs a seller account; its API is for approved sellers. Log or import sales here.',
    titleLimit: null,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'ebay',
    name: 'eBay',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Deal hunters and collectors, new and used goods',
    accepts: ['PHYSICAL'],
    feeNote: 'Final value fee on each sale',
    connectNote: 'Has an official seller API that needs a developer account and approval. For now: post with the kit, import the orders CSV.',
    titleLimit: 80,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'etsy',
    name: 'Etsy',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Buyers of handmade, vintage and digital downloads',
    accepts: ['PHYSICAL', 'DIGITAL'],
    feeNote: 'Listing fee plus a fee on each sale',
    connectNote: 'Has an official API that needs app approval. For now: post with the kit, import the orders CSV.',
    titleLimit: 140,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'depop',
    name: 'Depop',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Young buyers of vintage, streetwear and accessories',
    accepts: ['PHYSICAL'],
    feeNote: 'Payment processing fee on each sale',
    connectNote: 'No listing API for private sellers. Post it with the listing kit.',
    titleLimit: null,
    textLimit: 1000,
    linksInText: false,
  },
  {
    key: 'amazon',
    name: 'Amazon',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Mass market, almost every category',
    accepts: ['PHYSICAL', 'DIGITAL'],
    feeNote: 'Referral fee on each sale plus a seller plan',
    connectNote: 'Needs a seller account; its seller API needs developer registration. Log or import sales here.',
    titleLimit: 200,
    textLimit: null,
    linksInText: false,
  },
  {
    key: 'gumroad',
    name: 'Gumroad',
    kind: 'MARKETPLACE',
    method: 'ASSISTED',
    audience: 'Fans of independent creators buying digital products',
    accepts: ['DIGITAL', 'PILOT'],
    feeNote: 'Fee on each sale',
    connectNote: 'Post the product yourself, then import the sales CSV.',
    titleLimit: null,
    textLimit: null,
    linksInText: true,
  },
  {
    key: 'direct',
    name: 'Direct: friends, chats, your own page',
    kind: 'DIRECT',
    method: 'DIRECT',
    audience: 'People you reach yourself',
    accepts: ['PHYSICAL', 'DIGITAL', 'PILOT'],
    feeNote: 'Free',
    connectNote: 'Share the text and your short code anywhere. Log each sale here.',
    titleLimit: null,
    textLimit: null,
    linksInText: true,
  },
];
