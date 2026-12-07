import { readFileSync } from 'node:fs';
import type { NextConfig } from 'next';
import { POSTHOG_HOSTS, POSTHOG_RELAY_PATH } from './src/lib/analytics/config';

// Product names and URLs changed on 2026-10-20: each old /shop/<handle> goes to the new one.
const renamedProducts: Array<{ oldHandle: string; handle: string }> = JSON.parse(
  readFileSync(new URL('./catalog/shopify-export/product-renames.json', import.meta.url), 'utf8'),
);

// Second hop for Tansy (21 Oct 2026: "Flower Bag" became "Flower Bouquet"), and products taken off the shop: their addresses
// go to the Birthday filter so old links and search results do not dead-end.
const interimRenames = [{ oldHandle: 'tansy-tanacetum-flower-bag', handle: 'tansy-tanacetum-flower-bouquet' }];
const retiredProducts = new Set(['penelope-peony-birthday-bouquet']);
const RETIRED_DESTINATION = '/shop#occasion/birthday';
const productDestination = (handle: string) => (retiredProducts.has(handle) ? RETIRED_DESTINATION : `/shop/${handle}`);
const allRenames = [...renamedProducts, ...interimRenames];
// Diwali 2026 was taken down on 1 Dec 2026: its pages and the toran pieces now go to the shop.
const takenDownDiwali = ['marigold-toran', 'the-doorstep-set', 'the-marigold-welcome', 'the-marigold-and-mithai-trunk', 'the-hosts-trunk', 'thoranam-door-arch', 'entrance-pair'];
// Seasonal pieces whose delivery window has ended (Halloween to 1 Nov, Alam flag boxes to 6 Dec 2026) are hidden: their addresses go to the shop.
const endedSeasonal = ['pumpkin-and-pralines', 'the-pumpkin-basket', 'jack-o-bloom', 'the-midnight-pumpkin', 'alam-heart-uae-flag-roses', 'alam-round-uae-flag-roses'];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Shopify product photography; local concept images need no entry. No
    // `search` key, so Shopify's `?v=` cache-busting query is allowed.
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.shopify.com', pathname: '/**' }],
    qualities: [75],
  },
  // PostHog's API paths end in a slash. src/proxy.ts still strips trailing
  // slashes from every other URL, so site URLs behave as before.
  skipTrailingSlashRedirect: true,
  // Without Shopify settings the catalogue photos are local files; the product link-preview image reads them from disk.
  outputFileTracingIncludes: { '/shop/*/opengraph-image*': ['./public/collection/**'] },
  async headers() {
    return [{
      // Font files never change under the same name.
      source: '/assets/fonts/:file*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }, {
      source: '/:path*',
      headers: [
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // No framing by other sites, except PostHog's heatmap and toolbar views.
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://us.posthog.com https://eu.posthog.com" },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.shopify.com")' },
      ],
    }];
  },
  async redirects() {
    return [
      // Keep older campaign links working and leave the paths available for future events.
      { source: '/flag-day', destination: '/year-end-sale', permanent: false },
      { source: '/national-day', destination: '/year-end-sale', permanent: false },
      { source: '/diwali', destination: '/shop', permanent: true },
      { source: '/diwali/:path*', destination: '/shop', permanent: true },
      { source: '/diwali-hampers', destination: '/conscious-curations', permanent: true },
      { source: '/conscious-curations/diwali', destination: '/conscious-curations', permanent: true },
      ...takenDownDiwali.map((handle) => ({ source: `/shop/${handle}`, destination: '/shop', permanent: true })),
      ...takenDownDiwali.map((handle) => ({ source: `/products/${handle}`, destination: '/shop', permanent: true })),
      ...endedSeasonal.map((handle) => ({ source: `/shop/${handle}`, destination: '/shop', permanent: true })),
      ...endedSeasonal.map((handle) => ({ source: `/products/${handle}`, destination: '/shop', permanent: true })),
      { source: '/jvc', destination: '/?offer=open', permanent: true },
      ...allRenames.map(({ oldHandle, handle }) => ({ source: `/products/${oldHandle}`, destination: productDestination(handle), permanent: true })),
      ...[...retiredProducts].map((handle) => ({ source: `/products/${handle}`, destination: RETIRED_DESTINATION, permanent: true })),
      ...[...retiredProducts].map((handle) => ({ source: `/shop/${handle}`, destination: RETIRED_DESTINATION, permanent: true })),
      { source: '/products/:handle', destination: '/shop/:handle', permanent: true },
      { source: '/products', destination: '/shop', permanent: true },
      { source: '/collections/all', destination: '/shop', permanent: true },
      { source: '/policies/refund-policy', destination: '/refund-policy', permanent: true },
      { source: '/policies/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/policies/terms-of-service', destination: '/terms', permanent: true },
      ...allRenames.map(({ oldHandle, handle }) => ({ source: `/shop/${oldHandle}`, destination: productDestination(handle), permanent: true })),
      // The initial SEO pilot has two useful landing pages; other occasions keep their filters.
      { source: '/occasions/just-because', destination: '/shop#occasion/gifts-for-her', permanent: true },
      { source: '/occasions/:occasion((?!birthday$|love$)[^/]+)', destination: '/shop#occasion/:occasion', permanent: true },
      { source: '/occasions', destination: '/#occasions', permanent: true },
    ];
  },
  async rewrites() {
    // Same-origin relay to PostHog, so ad blockers don't drop analytics.
    return [
      { source: `${POSTHOG_RELAY_PATH}/static/:path*`, destination: `${POSTHOG_HOSTS.assets}/static/:path*` },
      { source: `${POSTHOG_RELAY_PATH}/array/:path*`, destination: `${POSTHOG_HOSTS.assets}/array/:path*` },
      { source: `${POSTHOG_RELAY_PATH}/:path*`, destination: `${POSTHOG_HOSTS.ingest}/:path*` },
    ];
  },
};

export default nextConfig;
