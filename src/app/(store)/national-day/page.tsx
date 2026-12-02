import type { Metadata } from 'next';
import NationalDayPage from '@/components/store/NationalDay';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'UAE National Day flowers and gifts, Dubai',
  description: 'Celebrate Eid Al Etihad with UAE flag roses and flowers and gifts in red, white and green, delivered across the UAE.',
  alternates: { canonical: '/national-day' },
  // Replaces the layout's openGraph, so the shared fields are repeated (as on the home page).
  openGraph: {
    type: 'website',
    url: '/national-day',
    siteName: 'Maison Botanique',
    locale: 'en_AE',
    alternateLocale: ['ar_AE'],
    title: 'UAE National Day flowers and gifts | Maison Botanique',
    description: 'Celebrate Eid Al Etihad with UAE flag roses and flowers and gifts in red, white and green, delivered across the UAE.',
    images: [{ url: '/national-day/cover-share.jpg', width: 1200, height: 630, type: 'image/jpeg', alt: 'UAE flag rose boxes and chocolates in the flag colours, Maison Botanique' }],
  },
};

export default function NationalDayRoute() {
  return <div className="section--top"><NationalDayPage /></div>;
}
