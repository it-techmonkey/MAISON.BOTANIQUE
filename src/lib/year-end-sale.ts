import { percentLabel } from './discount';

export const YEAR_END_SALE_PATH = '/year-end-sale';
export const YEAR_END_SALE_LABEL = { en: 'Year End Sale', ar: 'تخفيضات نهاية العام' } as const;
export const YEAR_END_SALE_MAX_DISCOUNT = 65;
export const YEAR_END_SALE_OFFER = {
  en: `Up to ${percentLabel(YEAR_END_SALE_MAX_DISCOUNT, false)} off`,
  ar: `خصم يصل إلى ${percentLabel(YEAR_END_SALE_MAX_DISCOUNT, true)}`,
};
export const YEAR_END_SALE_COVER = '/assets/dark-editorial-concept.jpg';

/** First and last day, Dubai time, inclusive. */
const SALE_DATES = { from: '2026-12-01', to: '2026-12-06' } as const;
export const isYearEndSale = (dubaiDate: string) => dubaiDate >= SALE_DATES.from && dubaiDate <= SALE_DATES.to;

/** The six 51-rose bouquets, with the first available bouquets leading the home hero. */
export const SALE_ROSE_BOUQUET_HANDLES = [
  'aimee-red-rose-bouquet',
  'eloise-pink-and-white-rose-bouquet',
  'nacre-pearl-white-rose-bouquet',
  'aveline-red-pink-and-white-rose-bouquet',
  'rosamund-blush-pink-rose-bouquet',
  'ines-red-and-white-rose-bouquet',
] as const;

export const SALE_HANDLES: readonly string[] = [
  ...SALE_ROSE_BOUQUET_HANDLES,
  'noelia-red-rose-and-white-orchid-round-box', 'harvest-mixed-flower-vase',
  'cherie-cherry-red-bouquet', 'sugarplum-carnations-chrysanthemums-and-cake', 'aphrodite-red-rose-basket',
  'roxane-classic-romance-rose-bouquet', 'eclat-white-orchids-and-red-velvet-cake', 'garance-red-rose-and-orchid-box',
];
