// UAE National Day (Eid Al Etihad) 2026: dates, products and the sign-up offer's browser state.
// Everything switches on and off by Dubai date, so the usual hero and welcome offer return on their own.
// The discount code is never in this file or any browser code: shoppers sign up to get it
// (NATIONAL_DAY_OFFER_CODE, read in src/app/api/enquiry/route.ts). This repository is public.

import { dubaiNow } from './delivery';

/** First and last day, Dubai time, inclusive. The Shopify discount must end at the same time (6 December, 11:59pm). */
export const NATIONAL_DAY = { from: '2026-12-01', to: '2026-12-06' } as const;
export const isNationalDay = (dubaiDate: string) => dubaiDate >= NATIONAL_DAY.from && dubaiDate <= NATIONAL_DAY.to;

/** The three flag pieces: the home hero slides and the home band, in this order. */
export const NATIONAL_DAY_FLAG_HANDLES = ['alam-round-uae-flag-roses', 'alam-heart-uae-flag-roses', 'watan-national-flag-flower-box'] as const;
/** Every piece on /national-day, in one grid: the flag pieces, then pieces of every type in red, white and green. */
export const NATIONAL_DAY_HANDLES: readonly string[] = [
  ...NATIONAL_DAY_FLAG_HANDLES,
  'ines-red-and-white-rose-bouquet', 'noelia-red-rose-and-white-orchid-round-box', 'harvest-mixed-flower-vase',
  'cherie-cherry-red-bouquet', 'sugarplum-carnations-chrysanthemums-and-cake', 'aphrodite-red-rose-basket',
  'roxane-classic-romance-rose-bouquet', 'eclat-white-orchids-and-red-velvet-cake', 'garance-red-rose-and-orchid-box',
];

/** Sent with the sign-up, so the server knows which offer the shopper asked for. */
export const NATIONAL_DAY_CAMPAIGN = 'national-day';
/** Kept apart from the welcome offer: dismissing one does not hide the other. */
export const NATIONAL_DAY_STORAGE_KEY = 'mb-national-day-2026';

/** The code this visitor signed up for, or '' without one or once the offer has ended. Browser only. */
export function savedNationalDayCode(dubaiDate = dubaiNow().date): string {
  if (!isNationalDay(dubaiDate)) return '';
  try {
    const { code } = JSON.parse(localStorage.getItem(NATIONAL_DAY_STORAGE_KEY) || '{}') || {};
    return typeof code === 'string' ? code : '';
  } catch { return ''; }
}
