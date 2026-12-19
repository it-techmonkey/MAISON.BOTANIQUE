'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { trackProductClicked, trackProductListViewed } from '@/lib/analytics/track';
import { SALE_ROSE_BOUQUET_HANDLES, SALE_HANDLES, YEAR_END_SALE_COVER, YEAR_END_SALE_LABEL, YEAR_END_SALE_OFFER, YEAR_END_SALE_PATH } from '@/lib/year-end-sale';
import { pick } from '@/lib/seasonal';
import type { Product } from '@/lib/types';
import { Piece } from './FlagDay';
import { useStore } from './StoreProvider';
import '@/styles/collection.css';
import '@/styles/flag-day.css';
import '@/styles/year-end-sale.css';

function EventCopy({ page = false }: { page?: boolean }) {
  const { locale, t } = useStore();
  const Title = page ? 'h1' : 'h2';
  const shopSale = t('Shop the sale', 'تسوّقوا التخفيضات');
  return (
    <div className="fd-copy">
      <Title id="sale-title">{YEAR_END_SALE_LABEL[locale]}</Title>
      <p className="fd-tagline">{YEAR_END_SALE_OFFER[locale]}</p>
      <p className="fd-line">{t('On selected flowers and gifts.', 'على زهور وهدايا مختارة.')}</p>
      {page && <p className="fd-line sale-delivery">{t('Free same-day delivery in Dubai.', 'توصيل مجاني في اليوم نفسه في دبي.')}</p>}
      {page
        ? <a className="sale-cta" href="#sale-products">{shopSale}</a>
        : <Link className="sale-cta" href={YEAR_END_SALE_PATH}>{shopSale}</Link>}
    </div>
  );
}

function usePieces(handles: readonly string[], listId: string) {
  const { products, openProduct } = useStore();
  const items = pick(products, handles);
  const onOpen = (product: Product, position: number) => { trackProductClicked(product, { listId }, position); openProduct(product); };
  return { items, onOpen };
}

export function YearEndSaleBand() {
  const { yearEndSale } = useStore();
  const { items, onOpen } = usePieces(SALE_ROSE_BOUQUET_HANDLES.slice(0, 3), 'home_national_day');
  if (!yearEndSale || !items.length) return null;
  return (
    <section className="fd sale mbc" aria-labelledby="sale-title" data-track-section="home_national_day" data-track-location="home_national_day">
      <EventCopy />
      <div className="fd-grid">{items.map((product, index) => <Piece key={product.id} product={product} index={index} onOpen={onOpen} />)}</div>
    </section>
  );
}

export default function YearEndSalePage() {
  const { t, yearEndSale } = useStore();
  const { items, onOpen } = usePieces(SALE_HANDLES, 'national_day');
  useEffect(() => { if (yearEndSale && items.length) trackProductListViewed({ listId: 'national_day' }, items); }, [yearEndSale, items.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const shop = <Link href="/shop">{t('Shop the full collection', 'تسوقوا المجموعة الكاملة')} <span className="flip-rtl" aria-hidden="true">→</span></Link>;
  if (!yearEndSale) return (
    <section className="fd sale sale--page" aria-labelledby="sale-title">
      <div className="fd-copy">
        <h1 id="sale-title">{t(YEAR_END_SALE_LABEL.en, YEAR_END_SALE_LABEL.ar)}</h1>
        <p className="fd-line">{t('Our Year End Sale has ended.', 'انتهت تخفيضات نهاية العام.')}</p>
        <p className="fd-more">{shop}</p>
      </div>
    </section>
  );
  return (
    <>
      <section className="fd sale sale--page sale-hero" aria-labelledby="sale-title" data-track-section="national_day_page" data-track-location="national_day_page">
        <div className="sale-hero-media">
          <Image src={YEAR_END_SALE_COVER} fill sizes="(max-width: 1360px) 100vw, 1320px" fetchPriority="high" loading="eager"
            alt={t('A red rose bouquet and a hat box of red roses with white orchids', 'باقة ورد أحمر وصندوق دائري من الورد الأحمر مع أوركيد أبيض')} />
        </div>
        <EventCopy page />
      </section>
      <section id="sale-products" className="sale-all mbc" aria-label={t('Year End Sale flowers and gifts', 'زهور وهدايا تخفيضات نهاية العام')} data-track-section="national_day_grid" data-track-location="national_day_page">
        <div className="sale-grid">{items.map((product, index) => <Piece key={product.id} product={product} index={index} onOpen={onOpen} />)}</div>
        <p className="sale-shop">{shop}</p>
      </section>
    </>
  );
}
