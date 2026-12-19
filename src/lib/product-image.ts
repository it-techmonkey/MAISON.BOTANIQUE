import type { Product } from './types';

/**
 * The `srcSet` of a product card photo. A phone shows a card about 200 CSS px wide on a 2.6x screen, which needs
 * about 520 px; with only 480 and 1200 px files it took the 1200 px one (about 120 KB) for every card. Shopify photos
 * have a 720 px step in between; local sample photos only have 480 and 960.
 */
export function cardImageSrcSet(product: Pick<Product, 'imageSmall' | 'imageMedium' | 'image'>) {
  return product.imageMedium
    ? `${product.imageSmall} 480w, ${product.imageMedium} 720w, ${product.image} 1200w`
    : `${product.imageSmall} 480w, ${product.image} 960w`;
}
