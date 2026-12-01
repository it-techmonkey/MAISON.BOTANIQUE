'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { BUDGET_BANDS, liveCatalogGroups } from '@/lib/catalog-groups';
import { SearchIcon } from './icons';
import { useStore } from './StoreProvider';
import { contentHref } from '@/lib/content-locale';
import { FLAG_DAY_DATE } from '@/lib/seasonal';
import { useDubaiNow } from '@/lib/use-today';

/** The storefront wordmark: small MAISON over a large BOTANIQUE. */
export function Logo() {
  return <span className="logo"><span>MAISON</span><strong>BOTANIQUE</strong></span>;
}

/**
 * A link into the shop's collection: `#roses`, `#occasion/birthday`, `#budget/b2`.
 * On /shop it is a plain hash link (the collection listens for hash changes);
 * elsewhere it navigates to /shop with the hash.
 */
export function CollectionLink({ hash, onClick, children, className, 'aria-label': ariaLabel }: { hash: string; onClick?: () => void; children: ReactNode; className?: string; 'aria-label'?: string }) {
  const pathname = usePathname();
  const { locale } = useStore();
  const occasion = hash.match(/^occasion\/(birthday|love)$/)?.[1];
  if (occasion) return <Link className={className} href={contentHref(`/occasions/${occasion}`, locale)} onClick={onClick} aria-label={ariaLabel}>{children}</Link>;
  const onShop = pathname === '/' || pathname === '/shop';
  const handleClick = () => {
    onClick?.();
    // The collection rewrites the URL hash as you browse it, and a click on the hash
    // already in the URL fires no hashchange, so the link would do nothing. Fire it ourselves.
    if (window.location.hash === `#${hash}`) window.setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0);
  };
  return onShop
    ? <a className={className} href={`#${hash}`} onClick={handleClick} aria-label={ariaLabel}>{children}</a>
    : <Link className={className} href={`/shop#${hash}`} onClick={onClick} aria-label={ariaLabel}>{children}</Link>;
}

// The opening offer runs above the header; the whole ribbon opens the sign-up.
const OFFER = {
  en: ['Welcome offer · 15% off your first order', 'Same-day delivery in the UAE', 'Pre-book up to 60 days ahead'],
  ar: ['عرض الترحيب · خصم ١٥٪ على طلبك الأول', 'توصيل في اليوم نفسه داخل الإمارات', 'احجز مسبقاً حتى ٦٠ يوماً'],
};

/** UAE Flag Day (3 Nov 2026 only): the first message in the ribbon, opening the flag boxes instead of the sign-up. */
const FLAG_ITEM = { en: 'UAE Flag Day · Our flag, in roses · from AED 329', ar: 'يوم العلم · علمنا، بالورد · من ٣٢٩ درهماً' };

/** UAE National Day: replaces the welcome offer in the ribbon. The code is only given after the sign-up. */
const NATIONAL_DAY_OFFER = {
  en: ['Eid Al Etihad · 15% off all flowers and gifts · Until 6 December', ...OFFER.en.slice(1)],
  ar: ['عيد الاتحاد · خصم ١٥٪ على جميع الزهور والهدايا · حتى ٦ ديسمبر', ...OFFER.ar.slice(1)],
};

function OfferBar({ flagDay }: { flagDay: boolean }) {
  const { ar, openOffer, nationalDay } = useStore();
  const router = useRouter();
  const lang = ar ? 'ar' : 'en';
  const items = [...(flagDay ? [FLAG_ITEM[lang]] : []), ...(nationalDay ? NATIONAL_DAY_OFFER : OFFER)[lang]];
  const claim = nationalDay ? (ar ? 'سجّل للحصول على الرمز ←' : 'Sign up for your code →') : ar ? 'احصل على خصم ١٥٪ ←' : 'Claim your 15% →';
  const isNational = (item: string) => nationalDay && item === NATIONAL_DAY_OFFER[lang][0];
  const isFlag = (item: string) => flagDay && item === FLAG_ITEM[lang];
  // Rendered twice so the loop is seamless; screen readers get the copy once from the label.
  const run = <span className="offer-bar__run" aria-hidden="true">{items.map((item) => <span key={item} className={isFlag(item) ? 'offer-bar__flag' : isNational(item) ? 'offer-bar__national' : undefined}>{item}</span>)}<span className="offer-bar__claim">{claim}</span></span>;
  const onClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if ((event.target as Element).closest('.offer-bar__flag')) router.push('/flag-day');
    else openOffer();
  };
  return (
    <button type="button" className="offer-bar" data-track-location="offer_bar" onClick={onClick} aria-label={`${items.join('. ')}. ${claim}`}>
      <span className="offer-bar__track">{run}{run}</span>
    </button>
  );
}

export default function SiteHeader() {
  const { ar, t, setLocale, cart, setCartOpen, products, nationalDay } = useStore();
  const pathname = usePathname();
  const flagDay = useDubaiNow()?.date === FLAG_DAY_DATE;
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [occasionsOpen, setOccasionsOpen] = useState(false);
  const { groups, occasions, findGroup } = useMemo(() => liveCatalogGroups(products), [products]);
  const kind = (value: string) => groups.filter((group) => group.kind === value);
  const direct = ['roses', 'gifts', 'grand-gestures', 'under-300'].map(findGroup).filter((group) => group !== null);

  // Over the home hero the header stays transparent for the whole pinned
  // scene, and takes its paper background once the hero has moved past it,
  // or as soon as the hero's text would slide up underneath it (phones).
  useEffect(() => {
    let queued = false;
    const update = () => {
      queued = false;
      const hero = document.getElementById('turntable');
      if (!hero) { setScrolled(window.scrollY > 24); return; }
      const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      const copyTop = hero.querySelector('.tt-copy')?.getBoundingClientRect().top ?? Infinity;
      setScrolled(hero.getBoundingClientRect().bottom <= 150 || copyTop < headerBottom);
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  const closeMenus = () => { setMenuOpen(false); setShopOpen(false); setOccasionsOpen(false); };

  // Close everything after navigating.
  useEffect(() => { closeMenus(); }, [pathname]);

  // Outside clicks and Escape close the dropdowns.
  useEffect(() => {
    if (!menuOpen && !shopOpen && !occasionsOpen) return undefined;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest?.('.nav-occasions')) setOccasionsOpen(false);
      if (!target?.closest?.('.nav-shop')) setShopOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeMenus(); };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }, [menuOpen, shopOpen, occasionsOpen]);

  const label = (item: { en: string; ar: string }) => (ar ? item.ar : item.en);
  const nationalDayLink = (className?: string) => nationalDay && <Link className={className} href="/national-day" onClick={closeMenus}>{t('National Day', 'عيد الاتحاد')}</Link>;
  const groupLink = (group: { id: string; en: string; ar: string }) => (
    <CollectionLink key={group.id} hash={group.id} onClick={closeMenus}>{label(group)}</CollectionLink>
  );

  return (
    <>
      <OfferBar flagDay={flagDay} />
      <header data-track-location="header" className={`site-header${nationalDay ? ' site-header--event' : ''}${scrolled || menuOpen || pathname !== '/' ? ' site-header--solid' : ''}`}>
        <Link href="/" className="site-header__brand" onClick={closeMenus} aria-label={t('Maison Botanique home', 'ميزون بوتانيك، الرئيسية')}>
          <Logo />
        </Link>
        <nav id="site-menu" className={`site-nav primary-nav${menuOpen ? ' site-nav--open' : ''}`} aria-label={t('Main navigation', 'التنقل الرئيسي')}>
          <div className="site-nav__primary">
            {flagDay && <Link className="nav-flag" href="/flag-day" onClick={closeMenus}>{t('Flag Day', 'يوم العلم')}</Link>}
            {nationalDayLink('nav-flag')}
            <div className="nav-shop">
              <button type="button" aria-expanded={shopOpen} aria-controls="nav-shop-panel" onClick={() => { setShopOpen(!shopOpen); setOccasionsOpen(false); }}>
                {t('Shop', 'تسوّق')} <span aria-hidden="true">▾</span>
              </button>
              <div id="nav-shop-panel" className={`nav-shop__panel${shopOpen ? ' is-open' : ''}`}>
                <div className="nav-shop__col">
                  <h2>{t('By occasion', 'حسب المناسبة')}</h2>
                  {nationalDayLink()}
                  {occasions.map((occasion) => <CollectionLink key={occasion.id} hash={`occasion/${occasion.id}`} onClick={closeMenus}>{label(occasion)}</CollectionLink>)}
                </div>
                <div className="nav-shop__col">
                  <h2>{t('By flower', 'حسب الزهرة')}</h2>
                  {kind('flower').map(groupLink)}
                </div>
                <div className="nav-shop__col">
                  <h2>{t('By format', 'حسب الشكل')}</h2>
                  {[...kind('format'), ...kind('curated')].map(groupLink)}
                  <h2>{t('By budget', 'حسب الميزانية')}</h2>
                  {BUDGET_BANDS.map((band) => <CollectionLink key={band.id} hash={`budget/${band.id}`} onClick={closeMenus}>{label(band)}</CollectionLink>)}
                </div>
                <CollectionLink className="nav-shop__all" hash="shop" onClick={closeMenus}>{t('Shop everything', 'تسوّق الكل')} →</CollectionLink>
              </div>
            </div>
            {direct.filter((group) => group.id === 'roses').map(groupLink)}
            <div className="nav-occasions">
              <button type="button" aria-expanded={occasionsOpen} aria-controls="nav-occasions-list" onClick={() => { setOccasionsOpen(!occasionsOpen); setShopOpen(false); }}>
                {t('Occasions', 'المناسبات')} <span aria-hidden="true">▾</span>
              </button>
              <div id="nav-occasions-list" className={`nav-occasions__list${occasionsOpen ? ' is-open' : ''}`}>
                {nationalDayLink()}
                {occasions.map((occasion) => <CollectionLink key={occasion.id} hash={`occasion/${occasion.id}`} onClick={closeMenus}>{label(occasion)}</CollectionLink>)}
              </div>
            </div>
            {direct.filter((group) => group.id !== 'roses').map((group) => (
              <CollectionLink key={group.id} className={group.id === 'gifts' ? undefined : 'nav-extra'} hash={group.id} onClick={closeMenus}>{label(group)}</CollectionLink>
            ))}
            <Link className="nav-extra-last" href="/conscious-curations" onClick={closeMenus}>{t('Conscious Curations', 'Conscious Curations')}</Link>
          </div>
          <div className="site-nav__secondary">
            <Link href="/services">{t('Events & gifting', 'المناسبات والإهداء')}</Link>
            <Link href="/delivery">{t('Delivery & care', 'التوصيل والعناية')}</Link>
            <Link href="/contact">{t('Contact', 'تواصل معنا')}</Link>
            <Link href="/account">{t('Your account', 'حسابي')}</Link>
          </div>
        </nav>
        <div className="site-header__actions">
          <CollectionLink className="header-action search-link" hash="search" onClick={closeMenus} aria-label={t('Search the collection', 'ابحث في المجموعة')}>
            <SearchIcon />
          </CollectionLink>
          <button className="header-action" type="button" onClick={() => setLocale(ar ? 'en' : 'ar')}
            aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'}>
            {ar ? 'EN' : 'عربي'}
          </button>
          <Link className="header-action header-action--account" href="/account" aria-current={pathname === '/account' ? 'page' : undefined}>
            {t('Account', 'حسابي')}
          </Link>
          <button className="header-action" type="button" onClick={() => { closeMenus(); setCartOpen(true); }}>
            {t('Bag', 'الحقيبة')} <span aria-live="polite">({cart.cartCount})</span>
          </button>
          <button className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="site-menu"
            aria-label={t('Menu', 'القائمة')} onClick={() => setMenuOpen((open) => !open)}>
            <span /><span />
          </button>
        </div>
      </header>
    </>
  );
}
