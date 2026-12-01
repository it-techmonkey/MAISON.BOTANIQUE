// Conscious Curations hamper pieces (handle `cc-<code>`) still exist in Shopify but are no longer sold: the hamper builder was
// removed, so they stay off the shop, the sitemap and the product pages.
export const isHamperProduct = (id: string) => /^cc-/.test(id);
