// Click-to-chat links (https://wa.me/<number>?text=…). No WhatsApp script or
// API key is involved; the link opens the app on phones and WhatsApp Web on
// desktops. The public phone is the fallback when no separate WhatsApp number
// is configured.

import { SITE } from './site';

/** Provisional opening hours in Dubai time. Replace once the owner confirms them. */
export const WHATSAPP_HOURS = { open: 9 * 60, close: 21 * 60 };

/** A UAE number: 971 followed by 8 or 9 digits. */
export function whatsappNumber() {
  const digits = SITE.whatsapp ?? '';
  return /^971\d{8,9}$/.test(digits) ? digits : '';
}

export function whatsappLink(message = '') {
  const number = whatsappNumber();
  if (!number) return null;
  const text = message.trim().slice(0, 1500);
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

function dubaiMinutes(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((part) => [part.type, part.value]));
  return Number(parts.hour) * 60 + Number(parts.minute);
}

export function isWhatsappOpen(now = new Date()) {
  const minutes = dubaiMinutes(now);
  return minutes >= WHATSAPP_HOURS.open && minutes < WHATSAPP_HOURS.close;
}

/** What the product enquiry names. The link lets WhatsApp show the product photo. */
export interface ProductEnquiry { name: string; size: string; price?: string; delivery?: string; url?: string }

/** One piece ordered straight from its product page: what was chosen there. `signed` is already worded for the card. */
export interface ProductOrder extends ProductEnquiry { custom?: string; note?: string; signed?: string }

const MESSAGES = {
  en: {
    general: 'Hello Maison Botanique, I have a question about an order.',
    product: (p: ProductEnquiry) => [
      `Hello Maison Botanique, I'd like to ask about "${p.name}" (${p.size}${p.price ? `, ${p.price}` : ''}).`,
      p.delivery && `Delivery: ${p.delivery}`,
      p.url,
    ].filter(Boolean).join('\n'),
    events: 'Hello Maison Botanique, I would like to discuss flowers for an event (wedding, corporate or a large order).',
    order: (p: ProductOrder) => orderMessage("Hello Maison Botanique, I'd like to order:", 'Delivery', ', ', p),
    bag: (lines: string, delivery: string) => `Hello Maison Botanique, I'd like to order:\n${lines}${delivery ? `\n\nDelivery: ${delivery}` : ''}`,
  },
  ar: {
    general: 'مرحباً ميزون بوتانيك، لدي استفسار عن طلب.',
    product: (p: ProductEnquiry) => [
      `مرحباً ميزون بوتانيك، أود الاستفسار عن «${p.name}» (${p.size}${p.price ? `، ${p.price}` : ''}).`,
      p.delivery && `التوصيل: ${p.delivery}`,
      p.url,
    ].filter(Boolean).join('\n'),
    events: 'مرحباً ميزون بوتانيك، أود مناقشة تنسيق زهور لمناسبة (زفاف أو شركة أو طلب كبير).',
    order: (p: ProductOrder) => orderMessage('مرحباً ميزون بوتانيك، أود طلب:', 'التوصيل', '، ', p),
    bag: (lines: string, delivery: string) => `مرحباً ميزون بوتانيك، أود طلب:\n${lines}${delivery ? `\n\nالتوصيل: ${delivery}` : ''}`,
  },
};

/** The same layout as the bag's order message, with the price and the product link (so WhatsApp shows the photo). */
function orderMessage(greeting: string, deliveryLabel: string, comma: string, p: ProductOrder) {
  const extras = [p.custom, p.note && `“${p.note}”`, p.note && p.signed].filter(Boolean).join(' · ');
  return [
    greeting,
    `• 1 × ${p.name} (${p.size}${p.price ? `${comma}${p.price}` : ''})${extras ? ` · ${extras}` : ''}`,
    p.delivery && `\n${deliveryLabel}: ${p.delivery}`,
    p.url,
  ].filter(Boolean).join('\n');
}

export const whatsappMessage = {
  general: (arabic: boolean) => MESSAGES[arabic ? 'ar' : 'en'].general,
  events: (arabic: boolean) => MESSAGES[arabic ? 'ar' : 'en'].events,
  order: (arabic: boolean, order: ProductOrder) => MESSAGES[arabic ? 'ar' : 'en'].order(order),
  product: (arabic: boolean, enquiry: ProductEnquiry) => MESSAGES[arabic ? 'ar' : 'en'].product(enquiry),
  bag: (arabic: boolean, lines: string, delivery: string) => MESSAGES[arabic ? 'ar' : 'en'].bag(lines, delivery),
};
