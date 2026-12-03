import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import AnalyticsListeners from '@/components/analytics/AnalyticsListeners';
import ShopifyAnalytics from '@/components/analytics/ShopifyAnalytics';
import ShopifyScriptTags from '@/components/analytics/ShopifyScriptTags';
import { SITE_URL } from '@/lib/site';
import { siteSchema } from '@/lib/site-schema';
import '@/styles/fonts.css';

// The faces needed on first paint; every font and its rules are in src/styles/fonts.css.
const PRELOAD_FONTS = ['cormorant-garamond-latin', 'cormorant-garamond-italic-latin', 'dm-sans-latin', 'noto-naskh-arabic-arabic'];

// The review site stays out of search results until SITE_INDEXABLE=true.
const indexable = process.env.SITE_INDEXABLE === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Maison Botanique — Flowers for the Art of Giving',
    template: '%s · Maison Botanique',
  },
  description: 'Considered bouquets and thoughtful gifts for the people, places and moments that matter. A floral house in Dubai.',
  openGraph: { siteName: 'Maison Botanique', type: 'website', locale: 'en_AE', alternateLocale: ['ar_AE'] },
  robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F5F2EB',
};

// Applies the Arabic preference before the first paint: ?lang=ar|en in the link
// (saved for later pages), else the saved choice. The page stays hidden until
// the store provider has rendered Arabic text (or 1.5s pass).
const localeScript = `try{var k='maison-botanique-locale',q=new URLSearchParams(location.search).get('lang'),v=q==='ar'||q==='en'?q:null;try{if(v)localStorage.setItem(k,v);else v=localStorage.getItem(k)}catch(e){}if(v==='ar'){var d=document.documentElement;d.lang='ar';d.dir='rtl';d.classList.add('mb-locale-pending');setTimeout(function(){d.classList.remove('mb-locale-pending')},1500)}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        {PRELOAD_FONTS.map((name) => <link key={name} rel="preload" href={`/assets/fonts/${name}.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />)}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteSchema()).replace(/</g, '\\u003c') }} />
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
        <ShopifyScriptTags />
      </head>
      <body>
        {children}
        <ShopifyAnalytics />
        <AnalyticsListeners />
      </body>
    </html>
  );
}
