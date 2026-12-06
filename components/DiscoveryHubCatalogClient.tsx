'use client';

import {useSearchParams} from 'next/navigation';
import {ShopClient} from '@/components/ShopClient';
import {parseShopNavigation} from '@/lib/shopCatalogNavigation';
import type {StorefrontProduct} from '@/lib/types';

export function DiscoveryHubCatalogClient({products, defaultOpenFilterSections = [], hubPath}: {
  products: StorefrontProduct[]; defaultOpenFilterSections?: string[]; hubPath: string;
}) {
  const params = useSearchParams();
  const navigation = parseShopNavigation(Object.fromEntries(params), {ignoreUnknownParams: true});
  return <ShopClient products={products} embedded catalogPath={hubPath} initialNavigation={navigation ?? undefined} defaultOpenFilterSections={defaultOpenFilterSections}/>;
}
