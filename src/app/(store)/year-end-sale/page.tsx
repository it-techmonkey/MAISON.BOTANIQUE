import type { Metadata } from 'next';
import YearEndSalePage from '@/components/store/YearEndSale';
import { YEAR_END_SALE_COVER, YEAR_END_SALE_LABEL, YEAR_END_SALE_OFFER, YEAR_END_SALE_PATH } from '@/lib/year-end-sale';

export const revalidate = 300;

const description = `${YEAR_END_SALE_OFFER.en} selected flowers and gifts in the Maison Botanique Year End Sale, 1–31 December 2026. Delivery across the UAE.`;

export const metadata: Metadata = {
  title: YEAR_END_SALE_LABEL.en,
  description,
  alternates: { canonical: YEAR_END_SALE_PATH },
  // Replaces the layout's openGraph, so the shared fields are repeated (as on the home page).
  openGraph: {
    type: 'website',
    url: YEAR_END_SALE_PATH,
    siteName: 'Maison Botanique',
    locale: 'en_AE',
    alternateLocale: ['ar_AE'],
    title: `${YEAR_END_SALE_LABEL.en} | Maison Botanique`,
    description,
    images: [{ url: YEAR_END_SALE_COVER, width: 2400, height: 800, type: 'image/jpeg', alt: 'Red rose bouquet and a red rose and white orchid hat box' }],
  },
};

export default function YearEndSaleRoute() {
  return <div className="section--top sale-route"><YearEndSalePage /></div>;
}
