import type { Metadata } from 'next';
import NationalDayPage from '@/components/store/NationalDay';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'UAE National Day flowers and gifts, Dubai',
  description: 'Celebrate Eid Al Etihad with UAE flag roses and flowers and gifts in red, white and green, delivered across the UAE.',
  alternates: { canonical: '/national-day' },
};

export default function NationalDayRoute() {
  return <div className="section--top"><NationalDayPage /></div>;
}
