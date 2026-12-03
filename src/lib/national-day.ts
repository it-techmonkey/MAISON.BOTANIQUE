// UAE National Day (Eid Al Etihad) 2026: dates and products. Everything switches on and off by Dubai date.
// It has no discount of its own: the welcome offer runs as usual (owner, 3 December 2026).

/** First and last day, Dubai time, inclusive. */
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
