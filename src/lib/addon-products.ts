// Add-ons are sold from the bag, not from the shop. The welcome gift, a box of Ferrero Rocher Moments, is a normal
// Shopify product (handle below, tagged `addon`) that stays off the shop, search, sitemap and product pages, like the
// hamper pieces. The bag offers it as "Add to your order"; with the welcome code it comes free (a Shopify
// "Buy X, get Y" code, docs/SHOPIFY_SETUP.md section 17). Without the product in Shopify the bag simply shows no add-on.

import type { Product } from './types';

/** Shopify handle of the Ferrero Rocher Moments box. */
export const WELCOME_GIFT_ID = 'ferrero-rocher-moments';

export const isAddonProduct = (id: string) => id === WELCOME_GIFT_ID;

/** The box, as the bag describes it. */
export const WELCOME_GIFT_TEXT = {
  name: { en: 'Ferrero Rocher Moments', ar: 'فيريرو روشيه موميتس' },
  detail: { en: 'Gift box · 16 pieces', ar: 'علبة هدايا · ١٦ قطعة' },
  line: { en: 'Crunchy chocolate eggs with a cocoa and hazelnut cream heart.', ar: 'بيوض شوكولاتة مقرمشة بقلب من كريمة الكاكاو والبندق.' },
};

/** The add-on for the offline preview (no Shopify): price AED 25, as in Shopify. */
export function previewAddonProduct(): Product {
  return {
    id: WELCOME_GIFT_ID, shopifyId: null, no: null,
    name: WELCOME_GIFT_TEXT.name.en, nameAr: WELCOME_GIFT_TEXT.name.ar,
    room: 'gifts', category: 'Gifts', categoryAr: 'هدايا',
    line: WELCOME_GIFT_TEXT.line.en, lineAr: WELCOME_GIFT_TEXT.line.ar, composition: [], compositionAr: [], feature: '',
    stems: null, flowers: [], format: 'gift', order: 99_999, custom: null, productType: 'Add-on', vendor: 'Maison Botanique', occasions: [],
    image: `/collection/${WELCOME_GIFT_ID}-960.webp`, imageSmall: `/collection/${WELCOME_GIFT_ID}-480.webp`, imageAlt: WELCOME_GIFT_TEXT.name.en,
    price: 25, compareAtPrice: null, currencyCode: 'AED', bg: '#E9E1D5', accent: '#673C43',
    description: WELCOME_GIFT_TEXT.line.en, descriptionAr: WELCOME_GIFT_TEXT.line.ar,
    sizes: [{ id: 'standard', name: 'Standard', nameAr: 'قياسي', detail: WELCOME_GIFT_TEXT.detail.en, detailAr: WELCOME_GIFT_TEXT.detail.ar, price: 25, compareAtPrice: null, variantId: null, available: true }],
    available: true, heroOrder: null, featured: false, answerSummary: '', answerSummaryAr: '', faq: [],
  };
}
