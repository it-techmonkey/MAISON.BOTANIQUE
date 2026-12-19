// Meta Pixel for the storefront. Purchase is not sent from here: Shopify's
// Facebook & Instagram channel reports it from checkout, and sending both
// would count every order twice. The same goes for InitiateCheckout, which
// Shopify's checkout reports with its own event ID: the storefront sends the
// button press as a custom event, ProceedToCheckout, instead.
//
// Every event is sent twice with one event ID: by the browser pixel, and to
// /api/meta-events, which forwards it through the Conversions API. Meta keeps
// one of the two.

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '';
const FBCLID_KEY = 'mb_fbclid';
const FBCLID_AT_KEY = 'mb_fbclid_at';
/** Cart attribute names for Meta's IDs; the order webhook reads them back. */
export const META_ATTRIBUTE_FBC = '_fbc';
export const META_ATTRIBUTE_FBP = '_fbp';
export const META_ATTRIBUTE_FBCLID = '_fbclid';
const MAX_PENDING = 20;
const SERVER_PATH = '/api/meta-events';
/** Not Meta standard events: the pixel needs `trackCustom` for these. */
const CUSTOM_EVENTS = new Set(['ProceedToCheckout']);
/** On a first visit the pixel needs a moment to set its `_fbp` browser ID cookie. */
const FBP_RETRY_MS = 250;
const FBP_RETRIES = 8;

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  loaded: boolean;
  version: string;
  push: (...args: unknown[]) => void;
  disablePushState?: boolean;
  allowDuplicatePageViews?: boolean;
};
type MetaWindow = Window & { fbq?: Fbq; _fbq?: Fbq };
type Params = Record<string, unknown>;
/** The page and time are taken when the event happens, which may be before consent. */
type MetaEvent = { event: string; params?: Params; id: string; url: string; time: number };

/** null until Shopify's Customer Privacy API has answered for this visitor. */
let allowed: boolean | null = null;
let initialized = false;
let pending: MetaEvent[] = [];

function cookie(name: string) {
  return document.cookie?.split('; ').find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1) || null;
}

/** The `_fbc` cookie, or the same value built from the ad click ID kept for this visit. */
function clickCookie() {
  const saved = cookie('_fbc');
  if (saved) return saved;
  try {
    const fbclid = sessionStorage.getItem(FBCLID_KEY);
    return fbclid ? `fb.1.${sessionStorage.getItem(FBCLID_AT_KEY) || Date.now()}.${fbclid}` : null;
  } catch { return null; }
}

/** The server copy of a pixel event. */
function sendToServer(item: MetaEvent, retries: number) {
  if (!allowed) return;
  const fbp = cookie('_fbp');
  if (!fbp && retries > 0) {
    setTimeout(() => sendToServer(item, retries - 1), FBP_RETRY_MS);
    return;
  }
  // keepalive: checkout leaves the page right after ProceedToCheckout.
  void fetch(SERVER_PATH, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...item, fbp, fbc: clickCookie() }),
  }).catch(() => {});
}

function send(item: MetaEvent) {
  const { event, params, id } = item;
  const browser = window as MetaWindow;
  if (!initialized) {
    if (!browser.fbq) {
      const fbq = ((...args: unknown[]) => fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args)) as Fbq;
      fbq.queue = [];
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.push = fbq;
      browser.fbq = browser._fbq = fbq;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    // Otherwise the pixel adds its own PageView on every URL change, with no
    // event ID, on top of the one sent from <ShopifyAnalytics>.
    browser.fbq!.disablePushState = true;
    browser.fbq!.allowDuplicatePageViews = true;
    browser.fbq!('init', PIXEL_ID);
    initialized = true;
  }
  browser.fbq!(CUSTOM_EVENTS.has(event) ? 'trackCustom' : 'track', event, params ?? {}, { eventID: id });
  // The two load-time events can wait for the cookie; the others follow a tap
  // and may be followed by leaving the page.
  sendToServer(item, event === 'PageView' || event === 'ViewContent' ? FBP_RETRIES : 0);
}

/** Events wait for consent; they are sent if marketing is allowed and dropped if not. */
export function metaTrack(event: string, params?: Params) {
  if (!PIXEL_ID || typeof window === 'undefined') return;
  if (allowed === false) return;
  const item: MetaEvent = {
    event,
    params,
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    url: window.location.href,
    time: Math.floor(Date.now() / 1000),
  };
  if (allowed) send(item);
  else if (pending.length < MAX_PENDING) pending.push(item);
}

/** Called whenever Shopify's consent state changes. */
export function setMetaConsent(next: boolean | null) {
  allowed = next;
  if (next) pending.forEach(send);
  if (next !== null) pending = [];
}

/**
 * Keeps the ad's click ID from the landing URL for this visit. The pixel only
 * reads it on the page where it starts, which may be later than landing if
 * consent arrives after a client-side navigation.
 */
export function rememberMetaClickId() {
  try {
    const fbclid = new URLSearchParams(window.location.search).get('fbclid');
    if (fbclid && fbclid !== sessionStorage.getItem(FBCLID_KEY)) {
      sessionStorage.setItem(FBCLID_KEY, fbclid);
      sessionStorage.setItem(FBCLID_AT_KEY, String(Date.now()));
    }
  } catch { /* storage blocked */ }
}

/** The ad click ID kept for this visit, or null. */
function savedClickId() {
  try { return sessionStorage.getItem(FBCLID_KEY); } catch { return null; }
}

/**
 * Adds the ad click ID to the Shopify checkout URL so its Purchase links back to the ad. Like the cart attributes
 * below it is sent whatever the marketing consent says: it is only the ID in the visitor's own link, and nothing is
 * sent to Meta from here.
 */
export function withMetaClickId(url: string) {
  const fbclid = PIXEL_ID ? savedClickId() : null;
  if (!fbclid) return url;
  const next = new URL(url);
  next.searchParams.set('fbclid', fbclid);
  return next.toString();
}

/**
 * Hidden cart attributes (Shopify hides keys starting with `_` at checkout) that carry Meta's click ID and browser ID
 * to the order, whichever way marketing consent is set. Checkout is on another domain, so without them the order
 * cannot be tied back to the ad. A value that is not known is left out, so an earlier one on the cart is kept.
 */
export function metaCartAttributes(): Array<{ key: string; value: string }> {
  if (!PIXEL_ID || typeof window === 'undefined') return [];
  const fbp = cookie('_fbp');
  const fbc = clickCookie();
  const fbclid = savedClickId();
  return [
    ...(fbc ? [{ key: META_ATTRIBUTE_FBC, value: fbc }] : []),
    ...(fbp ? [{ key: META_ATTRIBUTE_FBP, value: fbp }] : []),
    ...(fbclid ? [{ key: META_ATTRIBUTE_FBCLID, value: fbclid }] : []),
  ];
}

/** Shopify variant GID → the numeric ID Shopify's Meta catalogue uses. */
export function metaContentId(variantId: string) {
  return variantId.split('/').pop() ?? variantId;
}

/** ViewContent or AddToCart for the chosen size. Sample products have no variant ID and are skipped. */
export function metaProduct(event: 'ViewContent' | 'AddToCart', product: { name: string; currencyCode: string }, size: { price: number; variantId: string | null }, quantity: number) {
  if (!size.variantId) return;
  metaTrack(event, {
    content_ids: [metaContentId(size.variantId)],
    content_type: 'product',
    content_name: product.name,
    value: size.price * quantity,
    currency: product.currencyCode,
  });
}

/**
 * "Order on WhatsApp" tapped in the bag. WhatsApp orders never reach Shopify checkout, so this is how
 * Meta learns that an ad produced an order attempt. It is a Lead with the bag's value, not a Purchase.
 */
export function metaWhatsAppOrder(lines: Array<{ quantity: number; size: { variantId: string | null } | null }>, subtotal: number, currency: string) {
  metaTrack('Lead', {
    content_ids: lines.flatMap((line) => line.size?.variantId ? [metaContentId(line.size.variantId)] : []),
    content_type: 'product',
    content_name: 'WhatsApp order',
    num_items: lines.reduce((total, line) => total + line.quantity, 0),
    value: subtotal,
    currency,
  });
}

/** A WhatsApp chat opened from a question link (not an order). `where` is the page area, never typed text. */
export function metaWhatsAppChat(where: string) {
  metaTrack('Contact', { content_name: `WhatsApp ${where}`.slice(0, 100) });
}

/** "Continue to secure checkout" tapped. A custom event: Shopify's checkout sends the real InitiateCheckout. */
export function metaCheckout(lines: Array<{ quantity: number; size: { variantId: string | null } | null }>, subtotal: number, currency: string) {
  metaTrack('ProceedToCheckout', {
    content_ids: lines.flatMap((line) => line.size?.variantId ? [metaContentId(line.size.variantId)] : []),
    content_type: 'product',
    num_items: lines.reduce((total, line) => total + line.quantity, 0),
    value: subtotal,
    currency,
  });
}
