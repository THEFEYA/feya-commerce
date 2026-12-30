import {PRODUCT_SLUG_REDIRECTS} from './config/productSlugRedirects.ts';
import type { NextConfig } from 'next';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {ARCHIVED_COLLECTIONS} from './config/collectionArchive.ts';
import {LEGACY_REDIRECTS} from './config/legacyRedirects.ts';
import {collectionPortraitSources as portraitSources} from './config/collectionPortraitSources.ts';

// A replacement master selects its native Next image until matching mobile files exist.
const publicDirectory = join(process.cwd(), 'public');
const carnivalMaster = join(publicDirectory, portraitSources.carnival);
const carnivalRevision = existsSync(carnivalMaster)
  ? createHash('sha256').update(readFileSync(carnivalMaster)).digest('hex').slice(0, 12)
  : '';
const carnivalMobileBase = '/editorial/mobile-portraits/carnival-' + carnivalRevision;
const carnivalMobileReady = carnivalRevision && [480, 731].every(width =>
  existsSync(join(publicDirectory, carnivalMobileBase + '-' + width + '.avif'))
);

// Owner-approved V13 navigation: Production on this project or the two exact
// protected V13 preview branches. No env flags are enabled for payments.
const v13Navigation=process.env.VERCEL==='1'
  &&process.env.VERCEL_PROJECT_ID==='prj_ePIymo4sUG33wrRjHBxWrSlaxPID'
  &&(process.env.VERCEL_ENV==='production'
    ||(process.env.VERCEL_ENV==='preview'
      &&['storefront/campaign-and-catalog-navigation','storefront/navigation-polish-20261206','storefront/contact-compact-20261207','storefront/mobile-finishing-20261207','storefront/size-guide-20261207','work/v13-public-presentation-release-20261012','work/v13-public-hubs-release-20261012','work/paired-set-buyer-checkout-20261026','work/approved-color-ux-recovery-20261106','work/social-links-product-actions-20261106', 'work/collections-directory-route-boundary-20261106', 'release/approved-collections-navigation-20261204', 'perf/approved-mobile-image-delivery-20261205'].includes(process.env.VERCEL_GIT_COMMIT_REF||'')
      &&process.env.FEYA_OWNER_PREVIEW_DISABLED!=='true'));

const nextConfig: NextConfig = {
  env:{
    NEXT_PUBLIC_FEYA_V13_PUBLIC_DESIGN:v13Navigation?'1':'0',
    NEXT_PUBLIC_FEYA_CARNIVAL_MOBILE_BASE:carnivalMobileReady?carnivalMobileBase:'',
  },
  cacheComponents: true,
  // Next uses this matcher both for blocking <head> metadata and for Vercel's
  // prerender bypass. Match the whole User-Agent so a mobile or desktop crawler
  // receives a fresh render instead of resuming a shell built for browsers.
  htmlLimitedBots: /.*(?:Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight).*/i,
  // Owner-approved Shipping & Delivery V13 public presentation; canonical URL
  // and ACTIVE Search Release v12 index/noindex behavior remain /shipping.
  // Other public routes, Footer and Contact do not participate in this rewrite.
  async rewrites() {
    return {beforeFiles:[
      {source:'/shipping',destination:'/shipping-public-v13'},
    ],afterFiles:[],fallback:[]};
  },
  async redirects() {
    return [
      ...ARCHIVED_COLLECTIONS.map(({path})=>({source:path,destination:'/collections',permanent:false})),
      { source: '/collections/burning-man-looks', destination: '/collections/burning-man-outfits', permanent: true },
      { source: '/collections/stage-outfits', destination: '/collections/performance-costumes', permanent: true },
      ...LEGACY_REDIRECTS,
      ...PRODUCT_SLUG_REDIRECTS,
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.etsystatic.com',
        pathname: '/**',
      },
    ],
    // Current imported Etsy media paths carry versioned image identifiers.
    // Keep optimized variants warm without treating the external source as immutable forever.
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
};

export default nextConfig;
