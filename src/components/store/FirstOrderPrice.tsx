'use client';

import { isSeasonal } from '@/lib/seasonal';
import { OFFER_AMOUNT } from '@/lib/site';
import Money from './Money';
import { useStore } from './StoreProvider';

/** Product page only: the price with the welcome offer. It is for new customers, so it is a separate line, not part of the sale tag. */
export default function FirstOrderPrice({ id, price, className = '' }: { id: string; price: number; className?: string }) {
  const { ar } = useStore();
  if (!(price > OFFER_AMOUNT) || isSeasonal(id)) return null;
  const amount = price - OFFER_AMOUNT;
  return (
    <span className={`first-order${className ? ` ${className}` : ''}`}>
      {ar ? <>عند طلبك الأول: <Money amount={amount} ar whole /></> : <><Money amount={amount} ar={false} whole /> on your first order</>}
    </span>
  );
}
