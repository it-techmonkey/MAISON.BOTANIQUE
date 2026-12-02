'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { trackProductClicked, trackProductListViewed } from '@/lib/analytics/track';
import { NATIONAL_DAY_FLAG_HANDLES, NATIONAL_DAY_HANDLES } from '@/lib/national-day';
import { pick } from '@/lib/seasonal';
import type { Product } from '@/lib/types';
import { Piece } from './FlagDay';
import { useStore } from './StoreProvider';
import '@/styles/collection.css';
import '@/styles/flag-day.css';
import '@/styles/national-day.css';

/** The event, the offer and its terms. The code itself is only given after the sign-up. */
function EventCopy({ page = false }: { page?: boolean }) {
  const { t, openOffer } = useStore();
  const Title = page ? 'h1' : 'h2';
  return (
    <div className="fd-copy">
      <p className="fd-pill"><i aria-hidden="true" />{t('UAE National Day · Eid Al Etihad', 'اليوم الوطني · عيد الاتحاد')}</p>
      <Title id="nd-title">{t('One nation, in bloom.', 'وطن واحد يزهر.')}</Title>
      <p className="fd-tagline">{t('15% off all flowers and gifts', 'خصم ١٥٪ على جميع الزهور والهدايا')}</p>
      <p className="fd-line">{t('Sign up for your National Day code, then enter it at checkout.', 'سجّلوا للحصول على رمز عيد الاتحاد، ثم أدخلوه عند الدفع.')}</p>
      <p className="fd-deliver">{t('Until 6 December', 'حتى ٦ ديسمبر')}</p>
      <div className="nd-act">
        <button type="button" className="nd-cta" onClick={openOffer}>{t('Get my 15% code', 'احصلوا على رمز الخصم')}</button>
        {!page && <Link className="nd-link" href="/national-day">{t('See the National Day collection', 'تصفّحوا مجموعة عيد الاتحاد')} <span className="flip-rtl" aria-hidden="true">→</span></Link>}
      </div>
      <p className="fd-note">{t('One use per customer. Excludes delivery. Cannot be combined with other discount codes.', 'استخدام واحد لكل عميل. لا يشمل التوصيل، ولا يُجمع مع رموز خصم أخرى.')}</p>
      <p className="fd-note">{t('The black roses, and the green roses in the Alam boxes, are colour-sprayed.', 'الورود السوداء، والورود الخضراء في صندوقي علم، ملوّنة بالرش.')}</p>
    </div>
  );
}

function usePieces(handles: readonly string[], listId: string) {
  const { products, openProduct } = useStore();
  const items = pick(products, handles);
  const onOpen = (product: Product, position: number) => { trackProductClicked(product, { listId }, position); openProduct(product); };
  return { items, onOpen };
}

/** Home: the event, the offer and the three flag pieces. */
export function NationalDayBand() {
  const { nationalDay } = useStore();
  const { items, onOpen } = usePieces(NATIONAL_DAY_FLAG_HANDLES, 'home_national_day');
  if (!nationalDay || !items.length) return null;
  return (
    <section className="fd nd mbc" aria-labelledby="nd-title" data-track-section="home_national_day" data-track-location="home_national_day">
      <EventCopy />
      <div className="fd-grid">{items.map((product, index) => <Piece key={product.id} product={product} index={index} onOpen={onOpen} />)}</div>
    </section>
  );
}

/** /national-day: every piece in one grid, whatever its type. After the event, a short note and a way back to the shop. */
export default function NationalDayPage() {
  const { t, nationalDay } = useStore();
  const { items, onOpen } = usePieces(NATIONAL_DAY_HANDLES, 'national_day');
  useEffect(() => { if (nationalDay && items.length) trackProductListViewed({ listId: 'national_day' }, items); }, [nationalDay, items.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const shop = <Link href="/shop">{t('Shop the full collection', 'تسوقوا المجموعة الكاملة')} <span className="flip-rtl" aria-hidden="true">→</span></Link>;
  if (!nationalDay) return (
    <section className="fd nd nd--page" aria-labelledby="nd-title">
      <div className="fd-copy">
        <p className="fd-pill"><i aria-hidden="true" />{t('UAE National Day · Eid Al Etihad', 'اليوم الوطني · عيد الاتحاد')}</p>
        <h1 id="nd-title">{t('Thank you for celebrating with us.', 'شكراً لاحتفالكم معنا.')}</h1>
        <p className="fd-line">{t('Our National Day offer has ended.', 'انتهى عرض عيد الاتحاد.')}</p>
        <p className="fd-more">{shop}</p>
      </div>
    </section>
  );
  return (
    <>
      <section className="fd nd nd--page nd-hero" aria-labelledby="nd-title" data-track-section="national_day_page" data-track-location="national_day_page">
        <div className="nd-hero-media">
          <img src="/national-day/cover-1536.webp" srcSet="/national-day/cover-768.webp 768w, /national-day/cover-1536.webp 1536w" sizes="(max-width: 1360px) 100vw, 1320px"
            alt={t('UAE flag rose boxes and boxes of chocolates in red, green, white and black on a marble table', 'صناديق ورود بألوان علم الإمارات وعلب شوكولاتة بالأحمر والأخضر والأبيض والأسود على طاولة رخامية')}
            width="1536" height="1024" fetchPriority="high" decoding="async" />
        </div>
        <EventCopy page />
      </section>
      <section className="nd-all mbc" aria-label={t('National Day flowers and gifts', 'زهور وهدايا عيد الاتحاد')} data-track-section="national_day_grid" data-track-location="national_day_page">
        <div className="nd-grid">{items.map((product, index) => <Piece key={product.id} product={product} index={index} onOpen={onOpen} />)}</div>
        <p className="nd-shop">{shop}</p>
      </section>
    </>
  );
}
