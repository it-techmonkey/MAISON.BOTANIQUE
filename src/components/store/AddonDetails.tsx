'use client';

import Link from 'next/link';
import { WELCOME_GIFT_DETAILS } from '@/lib/addon-products';
import type { Product } from '@/lib/types';
import { Bi } from './blocks';
import Money from './Money';
import { useStore } from './StoreProvider';

/** The add-on's page, beside its photographs: name, price, one add button and the details. */
export default function AddonDetails({ product }: { product: Product }) {
  const { ar, t, cart, addToBag, setCartOpen } = useStore();
  const inBag = cart.lines.some((line) => line.handle === product.id);
  const size = product.sizes[0];
  return (
    <div className="purchase addon-page">
      <p className="eyebrow">{t('Add to your order', 'أضف إلى طلبك')}</p>
      <h1>{ar ? product.nameAr : product.name}</h1>
      <p className="purchase__price"><strong><Money amount={product.price} ar={ar} whole /></strong><span>{t('Gift box · 16 pieces', 'علبة هدايا · ١٦ قطعة')}</span></p>
      <p className="purchase__line">{ar ? product.lineAr : product.line}</p>
      <div className="addon-page__buy">
        {inBag
          ? <>
              <p className="addon-page__in-bag" role="status">{t('In your bag', 'في حقيبتك')}</p>
              <button type="button" className="button button--ghost" onClick={() => setCartOpen(true)}>{t('View bag', 'عرض الحقيبة')}</button>
            </>
          : <button type="button" className="button" disabled={!size?.available} onClick={() => addToBag(product, { source: 'addon_page' })}>
              {size?.available ? t('Add to bag', 'أضف إلى الحقيبة') : t('Sold out', 'نفدت الكمية')}
            </button>}
        <Link href="/shop" className="addon-page__back">{t('Back to the shop', 'العودة إلى المتجر')}</Link>
      </div>
      <div className="details">
        {WELCOME_GIFT_DETAILS.map((item, index) => (
          <details key={item.title.en} open={index === 0}>
            <summary><Bi text={item.title} /></summary>
            <p><Bi text={item.body} /></p>
          </details>
        ))}
      </div>
    </div>
  );
}
