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

/** The add-on's own page (not in the shop, search or sitemap): the bag links here. */
export const WELCOME_GIFT_PATH = `/shop/${WELCOME_GIFT_ID}`;

/** A second photograph, kept with the site (the Shopify product carries the first). */
export const WELCOME_GIFT_GALLERY = [`/collection/${WELCOME_GIFT_ID}-2-960.webp`];

/**
 * What the page says about the box. The ingredients and allergens are the manufacturer's: the page points to the box
 * for the full list. Check "Contains" against the box that is delivered.
 */
export const WELCOME_GIFT_DETAILS = [
  {
    title: { en: 'About the box', ar: 'عن العلبة' },
    body: {
      en: 'Ferrero Rocher Moments: a crunchy wafer shell covered in chocolate crumbs, with a smooth heart of cocoa and hazelnut cream. A gift box of 16 pieces, delivered with your flowers.',
      ar: 'فيريرو روشيه موميتس: قشرة ويفر مقرمشة مغطاة بفتات الشوكولاتة، بقلب ناعم من كريمة الكاكاو والبندق. علبة هدايا من ١٦ قطعة، تصلك مع زهورك.',
    },
  },
  {
    title: { en: 'Ingredients and allergens', ar: 'المكونات ومسببات الحساسية' },
    body: {
      en: 'Contains hazelnuts, milk and wheat. The full ingredients, allergens and nutrition information are printed on the box.',
      ar: 'يحتوي على البندق والحليب والقمح. المكونات الكاملة ومسببات الحساسية والمعلومات الغذائية مطبوعة على العلبة.',
    },
  },
  {
    title: { en: 'Delivery and storage', ar: 'التوصيل والتخزين' },
    body: {
      en: 'It travels with your flowers, on the day and in the time window you choose. Keep the box cool and dry, away from direct sun and heat.',
      ar: 'تصل مع زهورك في اليوم والفترة التي تختارها. احفظ العلبة في مكان بارد وجاف بعيداً عن الشمس المباشرة والحرارة.',
    },
  },
  {
    title: { en: 'The welcome gift', ar: 'هدية الترحيب' },
    body: {
      en: 'Sign up for the welcome offer and one box is free with your first order, one per customer. Otherwise it is AED 25 as an add-on.',
      ar: 'سجّل في عرض الترحيب لتحصل على علبة مجاناً مع طلبك الأول، علبة واحدة لكل عميل. وإلا فسعرها ٢٥ درهماً كإضافة.',
    },
  },
];
