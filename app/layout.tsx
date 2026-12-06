import type { Metadata } from 'next';
import {Suspense} from 'react';
import {connection} from 'next/server';
import {headers} from 'next/headers';
import { getSiteUrl } from '@/lib/siteConfig';
import { MeasurementRuntime } from '@/components/MeasurementRuntime';
import {CatalogScrollControl} from '@/components/CatalogScrollControl';
import './globals.css';


export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: 'TheFEYA',
    template: '%s | TheFEYA',
  },
  description: 'Handmade stage, festival and performance fashion by TheFEYA.',
  // Fail closed globally. Only an ACTIVE immutable search release may opt a page into indexing.
  robots: { index: false, follow: true, nocache: true },
};

async function SearchReleaseRuntimeMarker(){
  // Search Release activation is mutable runtime governance. This null marker
  // gives release-aware generateMetadata() a request-time boundary while Cache
  // Components can continue prerendering the visible storefront shell.
  await connection();
  const country = (await headers()).get('x-vercel-ip-country');
  // Previous displayed prices are available separately from the campaign's regular price.
  if (!country || !/^[A-Z]{2}$/.test(country) || /^(AT|BE|BG|HR|CY|CZ|DK|EE|FI|FR|DE|GR|HU|IS|IE|IT|LV|LI|LT|LU|MT|NL|NO|PL|PT|RO|SK|SI|ES|SE)$/.test(country)) return null;
  return <style>{'.storefront-price-history{display:none!important}'}</style>;
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Italiana&family=Manrope:wght@300;400;500;600;700&display=swap" />
      </head>
      <body>
        <Suspense fallback={null}><SearchReleaseRuntimeMarker /></Suspense>
        <Suspense fallback={null}><MeasurementRuntime /></Suspense>
        {children}
        <Suspense fallback={null}><CatalogScrollControl /></Suspense>
      </body>
    </html>
  );
}
