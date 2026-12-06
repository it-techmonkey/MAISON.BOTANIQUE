'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { contentLocale, translatedContentPath } from '@/lib/content-locale';
import { useShopCart, type AddItemOptions, type ShopCart } from '@/lib/cart/use-shop-cart';
import { setShopifyLocale } from '@/lib/analytics/shopify';
import { registerCatalogSource, trackLocale } from '@/lib/analytics/track';
import { hydrateBrowserCatalog, type BrowserCatalog } from '@/lib/browser-catalog';
import { isYearEndSale } from '@/lib/year-end-sale';
import { useDubaiNow } from '@/lib/use-today';
import { isAddonProduct } from '@/lib/addon-products';
import { isHamperProduct } from '@/lib/hamper-products';
import type { Collection, Locale, Product } from '@/lib/types';

/** Read by the inline script in the root layout, before the first paint. */
export const LOCALE_STORAGE_KEY = 'maison-botanique-locale';

interface StoreValue {
  locale: Locale;
  ar: boolean;
  setLocale: (locale: Locale) => void;
  /** Picks the English or Arabic string for the current locale. */
  t: <T,>(en: T, ar: T) => T;
  /** The shop's products. The partner's hamper items (cc-<code>) are left out: they are no longer sold. */
  products: Product[];
  /** The welcome-gift add-on (Ferrero Rocher Moments) the bag offers; null when the store does not have it. */
  addon: Product | null;
  collections: Collection[];
  live: boolean;
  cart: ShopCart;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  /** Adds to the bag and shows a short confirmation; the visitor keeps browsing. */
  addToBag: (product: Product, options?: AddItemOptions) => void;
  /** The product open in the quick-add sheet. */
  selectedProduct: Product | null;
  openProduct: (product: Product | null) => void;
  /** The add-to-bag confirmation. */
  toast: { product: Product; sizeName: string } | null;
  dismissToast: () => void;
  /** Increments to open the launch offer (from the offer ribbon). */
  offerSignal: number;
  openOffer: () => void;
  /** The Year End Sale is on (by Dubai date). */
  yearEndSale: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside <StoreProvider>.');
  return value;
}

/** Bilingual text leaf, so server-rendered pages can stay server components. */
export function T({ en, ar }: { en: ReactNode; ar: ReactNode }) {
  return <>{useStore().ar ? ar : en}</>;
}

// Runs the locale layout effect only in the browser.
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export default function StoreProvider({ catalog: cards, initialDubaiDate, children }: { catalog: BrowserCatalog; initialDubaiDate: string; children: ReactNode }) {
  const yearEndSale = isYearEndSale(useDubaiNow()?.date ?? initialDubaiDate);
  const catalog = useMemo(() => hydrateBrowserCatalog(cards), [cards]);
  const pathname = usePathname();
  const router = useRouter();
  const [savedLocale, setLocaleState] = useState<Locale>('en');
  const locale = contentLocale(pathname) ?? savedLocale;
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<StoreValue['toast']>(null);
  const [offerSignal, setOfferSignal] = useState(0);
  const toastTimer = useRef(0);
  const cart = useShopCart(catalog.products, locale);

  useBrowserLayoutEffect(() => {
    // A ?lang=ar|en link (e.g. from an Arabic WhatsApp message) beats the saved choice.
    let saved: string | null = new URLSearchParams(window.location.search).get('lang');
    if (saved !== 'ar' && saved !== 'en') {
      try { saved = localStorage.getItem(LOCALE_STORAGE_KEY); } catch { /* Storage unavailable. */ }
    }
    if (saved === 'ar') setLocaleState('ar');
  }, []);

  useBrowserLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === 'ar' ? 'rtl' : 'ltr';
    // The root layout hides the page for Arabic visitors until this point.
    root.classList.remove('mb-locale-pending');
  }, [locale]);

  // Every analytics event carries the language the visitor is browsing in.
  useEffect(() => {
    setShopifyLocale(locale);
    trackLocale(locale, false);
  }, [locale]);

  useEffect(() => { registerCatalogSource(catalog.source); }, [catalog.source]);

  const setLocale = useCallback((next: Locale) => {
    // Only a visitor's own switch counts as a change (not restoring a saved choice).
    trackLocale(next, true);
    setLocaleState(next);
    try { localStorage.setItem(LOCALE_STORAGE_KEY, next); } catch { /* Private browsing may block storage. */ }
    const translated = translatedContentPath(pathname, next);
    if (translated) router.push(`${translated}${window.location.search}${window.location.hash}`);
  }, [pathname, router]);

  const { addItem } = cart;
  const addToBag = useCallback((product: Product, options?: AddItemOptions) => {
    void addItem(product, options);
    setSelectedProduct(null);
    const size = product.sizes.find((item) => item.id === options?.sizeId) ?? product.sizes[0];
    window.clearTimeout(toastTimer.current);
    setToast({ product, sizeName: locale === 'ar' ? size.nameAr : size.name });
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  }, [addItem, locale]);
  const dismissToast = useCallback(() => { window.clearTimeout(toastTimer.current); setToast(null); }, []);
  const openOffer = useCallback(() => setOfferSignal((count) => count + 1), []);

  const value = useMemo<StoreValue>(() => ({
    locale,
    ar: locale === 'ar',
    setLocale,
    t: (en, ar) => (locale === 'ar' ? ar : en),
    products: catalog.products.filter((product) => !isHamperProduct(product.id) && !isAddonProduct(product.id)),
    addon: catalog.products.find((product) => isAddonProduct(product.id)) ?? null,
    collections: catalog.collections,
    live: catalog.source === 'shopify',
    cart,
    cartOpen,
    setCartOpen,
    addToBag,
    selectedProduct,
    openProduct: setSelectedProduct,
    toast,
    dismissToast,
    offerSignal,
    openOffer,
    yearEndSale,
  }), [locale, setLocale, catalog, cart, cartOpen, addToBag, selectedProduct, toast, dismissToast, offerSignal, openOffer, yearEndSale]);

  return <StoreContext.Provider value={value}><div className="store-locale" lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>{children}</div></StoreContext.Provider>;
}
