'use client';

import { FREE_DELIVERY } from '@/lib/site';
import { TruckIcon } from './icons';
import { useStore } from './StoreProvider';

/** "Free delivery in Dubai · AED 35 to the other emirates": the one line shown by the price and in the quick-add sheet. */
export default function FreeDeliveryNote({ className = '' }: { className?: string }) {
  const { ar } = useStore();
  const lang = ar ? 'ar' : 'en';
  const [free, others] = FREE_DELIVERY.withOthers[lang].split(' · ');
  return (
    <p className={`free-delivery-note${className ? ` ${className}` : ''}`}>
      <TruckIcon />
      <span><strong>{free}</strong>{others && <> · {others}</>}</span>
    </p>
  );
}
