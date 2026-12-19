'use client';

// The one place where storefront events are defined. Components call these
// functions; each sends to PostHog (ecommerce spec event names) and, where
// Shopify has an equivalent, to Shopify's analytics bus.
//
// Accuracy rules:
// - Cart events fire only after the cart mutation succeeds (see use-shop-cart).
// - View events fire once per viewed thing, not per render.
// - Pageviews are automatic (PostHog: history_change; Shopify: <ShopifyAnalytics>).
// - Purchases are recorded server-side from Shopify's paid-order webhook, not here.
// - No names, emails, phone numbers or gift notes are ever sent.

import posthog from 'posthog-js';
import type { Locale, Product, ProductSize } from '@/lib/types';
import type { ShopifyCart } from '@/lib/shopify/cart';
import type { CartLineView } from '@/lib/cart/use-shop-cart';
import type { EnquiryKind } from '@/lib/enquiry';
import { dubaiNow, windowLabel, type DeliverySchedule, type ScheduleProblem } from '@/lib/delivery';
import { CART_ATTRIBUTE_DISTINCT_ID, CART_ATTRIBUTE_SESSION_ID, isPostHogEnabled } from './config';
import { publishCartViewed, publishProductViewed, publishSearchViewed } from './shopify';
import { metaCartAttributes, metaCheckout, metaProduct, metaWhatsAppChat, metaWhatsAppOrder } from './meta-pixel';
import { savedVisitSource, sourceCartAttributes } from './source';

type Properties = Record<string, unknown>;

function capture(event: string, properties: Properties, options?: { beacon?: boolean }) {
  if (!isPostHogEnabled || !posthog.__loaded) return;
  posthog.capture(event, properties, options?.beacon ? { transport: 'sendBeacon' } : undefined);
}

function productProperties(product: Product, size?: ProductSize | null, quantity = 1): Properties {
  const price = size?.price ?? product.price;
  return {
    product_id: product.id,
    shopify_product_id: product.shopifyId,
    variant_id: size?.variantId ?? null,
    variant: size?.name ?? null,
    name: product.name,
    category: product.category,
    product_type: product.productType,
    brand: product.vendor,
    price,
    currency: product.currencyCode,
    quantity,
    value: price * quantity,
    url: `/shop/${product.id}`,
    image_url: product.image,
  };
}

function lineProperties(line: CartLineView): Properties {
  return {
    product_id: line.product?.id ?? null,
    shopify_product_id: line.product?.shopifyId ?? null,
    variant_id: line.size?.variantId ?? null,
    variant: line.sizeName,
    name: line.name,
    category: line.category,
    price: line.unitPrice.amount,
    currency: line.unitPrice.currencyCode,
    quantity: line.quantity,
    has_gift_note: Boolean(line.note),
  };
}

// ---------------------------------------------------------------------------
// Browsing
// ---------------------------------------------------------------------------

export function trackProductViewed(product: Product, size: ProductSize) {
  capture('Product Viewed', productProperties(product, size));
  publishProductViewed(product, size);
  metaProduct('ViewContent', product, size, 1);
}

export interface ProductListContext {
  /** Stable list identifier, e.g. `shop`, `home`, `collection:roses`, `occasion:birthday`. */
  listId: string;
  filters?: Properties;
}

export function trackProductListViewed(context: ProductListContext, products: Product[]) {
  capture('Product List Viewed', {
    list_id: context.listId,
    filters: context.filters ?? {},
    result_count: products.length,
    products: products.slice(0, 24).map((product, index) => ({ product_id: product.id, name: product.name, price: product.price, position: index + 1 })),
  });
}

export function trackProductClicked(product: Product, context: ProductListContext, position: number) {
  capture('Product Clicked', { ...productProperties(product), list_id: context.listId, position });
}

export function trackHeroNavigated(product: Product, direction: 'next' | 'previous', position: number, total: number) {
  capture('Hero Arrangement Changed', { ...productProperties(product), direction, position, total });
}

/** Discover or add-to-bag on the home hero. */
export function trackHeroClicked(product: Product, action: 'discover' | 'add_to_bag', position: number) {
  capture('Hero CTA Clicked', { ...productProperties(product), action, position });
}

export function trackProductSizeSelected(product: Product, size: ProductSize) {
  capture('Product Size Selected', productProperties(product, size));
}

/** The first time a gift note is filled in on a product page (its text is never sent). */
export function trackGiftOptionAdded(product: Product, option: 'gift_note', details: Properties = {}) {
  capture('Gift Option Added', { product_id: product.id, name: product.name, option, ...details });
}

function scheduleProperties(schedule: DeliverySchedule | null) {
  if (!schedule) return { has_delivery_schedule: false };
  const today = dubaiNow().date;
  return {
    has_delivery_schedule: true,
    delivery_slot: windowLabel(schedule.slotId, false) || null,
    delivery_days_ahead: Math.round((Date.parse(schedule.date) - Date.parse(today)) / 86_400_000),
    same_day_delivery: schedule.date === today,
  };
}

/** A delivery date and time chosen for the order (product page or bag). */
export function trackDeliveryScheduled(schedule: DeliverySchedule, source: string) {
  capture('Delivery Scheduled', { ...scheduleProperties(schedule), source });
}

export function trackProductsSearched(query: string, resultCount: number, listId: string) {
  capture('Products Searched', { query, result_count: resultCount, list_id: listId });
  publishSearchViewed(query, resultCount);
}

// ---------------------------------------------------------------------------
// Cart and checkout
// ---------------------------------------------------------------------------

export function trackProductAdded(product: Product, size: ProductSize, options: { quantity: number; cartId: string | null; hasGiftNote: boolean; hasDeliveryDate: boolean; source: string }) {
  capture('Product Added', {
    ...productProperties(product, size, options.quantity),
    cart_id: options.cartId,
    has_gift_note: options.hasGiftNote,
    has_delivery_date: options.hasDeliveryDate,
    source: options.source,
  });
  metaProduct('AddToCart', product, size, options.quantity);
}

export function trackProductRemoved(line: CartLineView, quantityRemoved: number, cartId: string | null) {
  capture('Product Removed', { ...lineProperties(line), quantity: quantityRemoved, value: line.unitPrice.amount * quantityRemoved, cart_id: cartId });
}

function cartProperties(lines: CartLineView[], subtotal: number, currency: string, cartId: string | null): Properties {
  return {
    cart_id: cartId,
    value: subtotal,
    currency,
    item_count: lines.reduce((total, line) => total + line.quantity, 0),
    products: lines.map(lineProperties),
  };
}

export function trackCartViewed(lines: CartLineView[], subtotal: number, currency: string, cart: ShopifyCart | null) {
  capture('Cart Viewed', cartProperties(lines, subtotal, currency, cart?.id ?? null));
  publishCartViewed(cart);
}

/** Sent with sendBeacon, because the browser leaves for Shopify checkout right after. */
export function trackCheckoutStarted(lines: CartLineView[], subtotal: number, currency: string, cartId: string | null, locale: Locale, schedule: DeliverySchedule | null) {
  capture('Checkout Started', { ...cartProperties(lines, subtotal, currency, cartId), ...scheduleProperties(schedule), checkout_locale: locale }, { beacon: true });
  metaCheckout(lines, subtotal, currency);
}

/** Checkout could not start: no valid delivery date and time, or Shopify did not return a checkout URL. */
export function trackCheckoutFailed(reason: ScheduleProblem | 'checkout_url_error', cartId: string | null, value: number) {
  capture('Checkout Failed', { reason, cart_id: cartId, value });
}

/** A Storefront API cart mutation failed (the visitor sees an error in the bag). */
export function trackCartError(operation: string) {
  capture('Cart Error', { operation });
}

/** The hidden cart attributes that tie a Shopify order back to its source and to this PostHog visitor and session. */
export function analyticsCartAttributes(): Array<{ key: string; value: string }> {
  // Meta's IDs go on whatever the consent, and with or without PostHog.
  const base = [...sourceCartAttributes(), ...metaCartAttributes()];
  if (!isPostHogEnabled || !posthog.__loaded) return base;
  const distinctId = posthog.get_distinct_id();
  const sessionId = posthog.get_session_id();
  return [
    ...base,
    ...(distinctId ? [{ key: CART_ATTRIBUTE_DISTINCT_ID, value: distinctId }] : []),
    ...(sessionId ? [{ key: CART_ATTRIBUTE_SESSION_ID, value: sessionId }] : []),
  ];
}

// ---------------------------------------------------------------------------
// Leads and preferences
// ---------------------------------------------------------------------------

export function trackFormSubmitted(kind: EnquiryKind, topic: string | null, delivery: 'shopify' | 'email_fallback') {
  const event = kind === 'newsletter' ? 'Newsletter Subscribed' : kind === 'offer' ? 'Offer Code Requested' : 'Enquiry Submitted';
  capture(event, { form: kind, topic, delivery });
}

/** First interaction with a form (focus on any field). */
export function trackFormStarted(kind: EnquiryKind) {
  capture('Form Started', { form: kind });
}

/** Validation or delivery problems. Only the field name is sent, never what was typed. */
export function trackFormError(kind: EnquiryKind, reason: 'invalid' | 'failed', field: string | null) {
  capture('Form Error', { form: kind, reason, field });
}

/**
 * Any email, phone, WhatsApp or Instagram link. For WhatsApp, `intent` says what the link is for
 * (`order`, `product`, `late_delivery` or `general`); the bag's order link also sends
 * "WhatsApp Order Clicked" with the bag.
 */
export function trackContactClicked(channel: string, location: string, intent?: string) {
  capture('Contact Clicked', { channel, location, ...(channel === 'whatsapp' ? { intent: intent || 'general' } : {}) }, { beacon: true });
  if (channel === 'whatsapp' && intent !== 'order') metaWhatsAppChat(location);
}

/**
 * The bag's "Order on WhatsApp" link was tapped: the order is placed in the chat, outside Shopify, so this is
 * the only record of what the shopper wanted and where they came from. The click is not a confirmed order.
 * Sends the bag, the delivery choice and the visit's source; never the gift note or any contact detail.
 */
export function trackWhatsAppOrderClicked(lines: CartLineView[], subtotal: number, currency: string, cartId: string | null, schedule: DeliverySchedule | null, location: string) {
  const source = savedVisitSource();
  capture('WhatsApp Order Clicked', {
    ...cartProperties(lines, subtotal, currency, cartId),
    ...scheduleProperties(schedule),
    location,
    order_source: source?.source ?? null,
    order_source_medium: source?.medium ?? null,
    order_source_campaign: source?.campaign ?? null,
  }, { beacon: true });
  metaWhatsAppOrder(lines, subtotal, currency);
}

export function trackNavigationClicked(label: string, href: string, location: string) {
  capture('Navigation Clicked', { label, href, location });
}

export function trackSectionViewed(section: string, path: string) {
  capture('Section Viewed', { section, path });
}

export function trackPageNotFound(path: string, referrer: string) {
  capture('Page Not Found', { path, referrer: referrer || null });
}

export function trackLocale(locale: Locale, changed: boolean) {
  if (!isPostHogEnabled || !posthog.__loaded) return;
  posthog.register({ locale });
  if (changed) capture('Language Changed', { locale });
}

export function registerCatalogSource(source: 'sample' | 'shopify') {
  if (!isPostHogEnabled || !posthog.__loaded) return;
  posthog.register({ catalog_source: source });
}

// ---------------------------------------------------------------------------
// Customer accounts
// ---------------------------------------------------------------------------

/**
 * Links this visitor to the customer's person, the same `shopify_customer:<id>`
 * the order webhook uses. Only the Shopify customer ID is sent.
 */
export function identifyCustomer(customerGid: string) {
  if (!isPostHogEnabled || !posthog.__loaded) return;
  const id = customerGid.split('/').pop();
  if (!id) return;
  const distinctId = `shopify_customer:${id}`;
  if (posthog.get_distinct_id() === distinctId) return;
  posthog.identify(distinctId, { shopify_customer_id: id, has_customer_account: true });
  capture('Signed In', {});
}

/** Called on sign-out, so the next person on this device starts anonymous. */
export function resetIdentity() {
  if (!isPostHogEnabled || !posthog.__loaded) return;
  capture('Signed Out', {}, { beacon: true });
  posthog.reset();
}
