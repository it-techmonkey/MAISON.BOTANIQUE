'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import { trackProductClicked } from '@/lib/analytics/track';
import { HALLOWEEN_HANDLES, REAL_PUMPKIN_HANDLES, pick, seasonalExpired } from '@/lib/seasonal';
import type { Product } from '@/lib/types';
import { cardImageSrcSet } from '@/lib/product-image';
import Money from './Money';
import PumpkinMark from './PumpkinMark';
import SaleTag from './SaleTag';
import { useStore } from './StoreProvider';
import '@/styles/collection.css';
import '@/styles/seasonal.css';

const fmt = (value: number, ar: boolean) => new Intl.NumberFormat(ar ? 'ar-AE' : 'en-AE', { maximumFractionDigits: 0 }).format(value);

/** Animations only run while the band is on screen. */
function usePauseOffscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => el.classList.toggle('is-paused', !entry.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

// ---------------------------------------------------------------------------
// Halloween: the four products on a night panel, as ordinary catalogue cards.
// ---------------------------------------------------------------------------

const BAT = 'M0 0 C-6 -8 -16 -10 -26 -4 C-20 -3 -18 2 -20 6 C-14 2 -8 4 -6 8 C-4 4 -2 2 0 4 C2 2 4 4 6 8 C8 4 14 2 20 6 C18 2 20 -3 26 -4 C16 -10 6 -8 0 0Z';

function Bat({ top, width, duration, delay }: { top: number; width: number; duration: number; delay: number }) {
  return (
    <div className="sea-bat" style={{ top, ['--dur' as string]: `${duration}s`, ['--d' as string]: `${delay}s` }}>
      <i style={{ width }}><svg viewBox="-28 -12 56 24"><path d={BAT} fill="#07050A" /></svg></i>
    </div>
  );
}

function SeasonCard({ product, index, onOpen }: { product: Product; index: number; onOpen: (product: Product, position: number) => void }) {
  const { ar, t } = useStore();
  const name = ar ? product.nameAr : product.name;
  const displayName = name.split(' — ')[0];
  const displayLine = {
    'pumpkin-and-pralines': t('Roses · 24 Ferrero', 'ورود · ٢٤ فيريرو'),
    'the-pumpkin-basket': t('Roses · mini pumpkins', 'ورود · يقطينات صغيرة'),
    'jack-o-bloom': t('Roses · lantern pumpkin pot', 'ورود · وعاء يقطين مضيء'),
    'the-midnight-pumpkin': t('Dark roses · ceramic pumpkin', 'ورود داكنة · يقطينة خزفية'),
  }[product.id] ?? (ar ? product.lineAr : product.line);
  const href = `/shop/${product.id}`;
  const many = product.sizes.length > 1;
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen(product, index + 1);
  };
  return (
    <article className="mbc-piece">
      <a className="mbc-frame" href={href} onClick={open} aria-label={name}>
        <img src={product.imageSmall} srcSet={cardImageSrcSet(product)} sizes="(max-width: 760px) 60vw, 22vw"
          alt={ar ? name : product.imageAlt} width="480" height="480" loading="lazy" decoding="async" />
        <span className="mbc-badge sea-badge">{t('Halloween', 'هالوين')}</span>
      </a>
      <div className="mbc-cap">
        <h3><a href={href} onClick={open} aria-label={name}>{displayName}</a></h3>
        <span className="mbc-line">{displayLine}</span>
        {REAL_PUMPKIN_HANDLES.includes(product.id) && <span className="sea-natural">
          <PumpkinMark />{t('Real pumpkin · compostable', 'يقطينة حقيقية · قابلة للتحلل')}</span>}
        <SaleTag className="mbc-sale" price={product.price} compareAtPrice={product.compareAtPrice} />
        <div className="mbc-row">
          <span className="mbc-price">
            {many && <small>{t('From', 'من')} </small>}<Money amount={product.price} ar={ar} whole />
            {product.compareAtPrice && <s aria-label={`${t('was', 'بدلاً من')} AED ${fmt(product.compareAtPrice, ar)}`}>{fmt(product.compareAtPrice, ar)}</s>}
          </span>
          <button type="button" className="mbc-add" onClick={() => onOpen(product, index + 1)} disabled={!product.available}
            aria-label={`${t('Add to bag', 'أضف إلى الحقيبة')}: ${name}`}>{product.available ? <>{t('Add', 'أضف')} <span aria-hidden="true">+</span></> : t('Sold out', 'نفدت الكمية')}</button>
        </div>
      </div>
    </article>
  );
}

export function HalloweenShelf({ today }: { today: string }) {
  const { ar, t, products, openProduct } = useStore();
  const ref = usePauseOffscreen<HTMLElement>();
  const items = pick(products, HALLOWEEN_HANDLES);
  if (!items.length || seasonalExpired(HALLOWEEN_HANDLES[0], today)) return null;
  const onOpen = (product: Product, position: number) => {
    trackProductClicked(product, { listId: 'home_halloween' }, position);
    openProduct(product);
  };
  return (
    <section ref={ref} className="sea sea-hw mbc" aria-labelledby="sea-hw-title" data-track-section="home_halloween" data-track-location="home_halloween">
      <div className="sea-hw-deco" aria-hidden="true">
        <svg className="sea-moon" viewBox="0 0 240 240">
          <defs>
            <radialGradient id="sea-mglow"><stop offset=".35" stopColor="#FFB15C" stopOpacity=".35" /><stop offset="1" stopColor="#FFB15C" stopOpacity="0" /></radialGradient>
            <radialGradient id="sea-mdisc" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#FFF3D6" /><stop offset=".55" stopColor="#F9CF86" /><stop offset="1" stopColor="#E9933F" /></radialGradient>
          </defs>
          <circle cx="120" cy="120" r="118" fill="url(#sea-mglow)" /><circle cx="120" cy="120" r="62" fill="url(#sea-mdisc)" />
          <g fill="#D9863A" opacity=".28"><circle cx="100" cy="104" r="10" /><circle cx="138" cy="132" r="7" /><circle cx="114" cy="146" r="5" /></g>
        </svg>
        <svg className="sea-branch" viewBox="0 0 420 200">
          <g fill="none" stroke="#07050A" strokeLinecap="round">
            <path d="M430 24 C360 34 300 52 250 84 C210 110 180 114 140 108" strokeWidth="12" />
            <path d="M300 56 C290 34 300 18 322 6" strokeWidth="5" /><path d="M250 84 C240 114 250 140 238 172" strokeWidth="6" />
            <path d="M196 106 C170 84 150 80 120 60" strokeWidth="4.5" /><path d="M140 108 C110 112 86 124 60 116" strokeWidth="4.5" />
            <path d="M60 116 C40 110 30 102 14 104" strokeWidth="2.5" /><path d="M360 34 C372 62 392 76 418 82" strokeWidth="4.5" />
          </g>
        </svg>
        <Bat top={22} width={36} duration={22} delay={0} />
        <Bat top={58} width={24} duration={28} delay={-9} />
        <Bat top={10} width={20} duration={25} delay={-17} />
        <div className="sea-fog" /><div className="sea-fog sea-fog--2" />
      </div>
      <div className="sea-hw-head">
        <p className="sea-kicker">{t('Halloween · Saturday 31 October', 'الهالوين · السبت 31 أكتوبر')}</p>
        <h2 id="sea-hw-title"><span className="sea-boo">{t('Boo.', 'بوو.')}</span> {t('We brought flowers.', 'أحضرنا الزهور.')}</h2>
        <p className="sea-hw-line">{t('Fresh flowers in pumpkins, for the host, the neighbours or someone you’d like to surprise.', 'زهور طازجة في يقطين، للمضيف أو للجيران أو لمن تحب أن تفاجئه.')}</p>
        <p className="sea-hw-swipe">{t('Swipe to explore', 'اسحب للاستكشاف')} <span className="flip-rtl" aria-hidden="true">→</span></p>
      </div>
      <div className="sea-hw-row" role="region" aria-label={t('Halloween flowers', 'زهور الهالوين')} tabIndex={0}>
        {items.map((product, index) => <SeasonCard key={product.id} product={product} index={index} onOpen={onOpen} />)}
      </div>
    </section>
  );
}
