'use client';
import {publicProductPath} from '@/lib/productPublicPath';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { FeyaColorSwatch } from '@/components/FeyaColorSwatch';
import { BONANZA_COLOR_PARTS, productAvailableBaseColors } from '@/lib/bonanzaColorChoices';
import { trackEcommerceEvent } from '@/lib/measurementClient';
import { SalePrice } from '@/components/SalePrice';
import { storefrontCardImageSizes, storefrontSingleCardImageSizes } from '@/lib/storefrontCardImageSizes';
import type { StorefrontProduct } from '@/lib/types';
import { colorOptions, mainCompareAtPrice, mainRegularPrice, productSlug, productTitle, worldLabel } from '@/lib/storefront';

function isUrl(value: unknown): value is string {
  return typeof value === 'string' && (/^https?:\/\//i.test(value.trim()) || value.trim().startsWith('/'));
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function collectUrls(value: unknown, depth = 0): string[] {
  if (depth > 5 || value == null) return [];

  if (isUrl(value)) return [value.trim()];

  if (typeof value === 'string') {
    const parsed = parseJson(value);
    if (parsed !== value) return collectUrls(parsed, depth + 1);
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => collectUrls(item, depth + 1));
  }

  if (typeof value === 'object') {
    const item = value as Record<string, unknown>;
    const priorityKeys = [
      'hover_image_url',
      'secondary_image_url',
      'primary_image_url',
      'url',
      'image_url',
      'src',
      'public_url',
      'media_url',
      'secure_url',
      'thumbnail_url',
      'preview_url',
      'original_url',
      'cdn_url',
    ];

    const priority = priorityKeys.flatMap((key) => collectUrls(item[key], depth + 1));
    const nested = Object.entries(item)
      .filter(([key]) => !priorityKeys.includes(key) && !/alt|title|label|type|id|slug/i.test(key))
      .flatMap(([, nestedValue]) => collectUrls(nestedValue, depth + 1));

    return [...priority, ...nested];
  }

  return [];
}

function uniqueUrls(urls: string[]) {
  const seen = new Set<string>();
  return urls.filter((url) => {
    const key = url.trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function galleryUrls(product: StorefrontProduct) {
  return uniqueUrls(collectUrls(product.media_gallery));
}

export function ProductCard({ product: p, index = 0, matchingColors = [], oneColumn = false }: { product: StorefrontProduct; index?: number; matchingColors?: string[]; oneColumn?: boolean }) {
  const router = useRouter();
  const cardSizes = oneColumn ? storefrontSingleCardImageSizes : storefrontCardImageSizes;
  const prefetched = useRef(false);
  const [hoverRequested, setHoverRequested] = useState(false);
  const [hoverReady, setHoverReady] = useState(false);
  const primary = p.primary_image_url || '';
  const gallery = galleryUrls(p);
  const mediaCandidates = uniqueUrls([
    p.hover_image_url || '',
    p.secondary_image_url || '',
    ...gallery,
  ]);
  const cleanSwap = mediaCandidates.find((url) => url && url !== primary) || '';
  const video = p.has_video ? (p.video_url || '') : '';
  const hasHoverMedia = Boolean(video || cleanSwap);
  const primaryClassName = hasHoverMedia && hoverReady
    ? 'primary-media transition-opacity duration-500 group-hover:opacity-0'
    : 'primary-static-media h-full w-full object-cover transition-transform duration-700';
  const colors = colorOptions(p);
  const shownCode = p.default_color_choice;
  const shownParts: string[] = p.photo_color_filter_values?.length
    ? p.photo_color_filter_values
    : shownCode && shownCode in BONANZA_COLOR_PARTS
      ? [...BONANZA_COLOR_PARTS[shownCode as keyof typeof BONANZA_COLOR_PARTS]]
      : colors.slice(0,1);
  // Cards reveal the COMPLETE color availability; only the filter uses
  // photographed colors by default. Never depict a combined SKU as one dot.
  const allAvailableColors = productAvailableBaseColors(p);
  const previewColors = allAvailableColors.length ? allAvailableColors : shownParts;
  const availableNotShown = matchingColors.filter((color) => p.color_filter_values?.includes(color));
  const requiresExplanation = availableNotShown.length > 0 && !matchingColors.some((color) => shownParts.includes(color));
  const display = mainRegularPrice(p);
  const compareAt = mainCompareAtPrice(p);
  const hasCompareAt = compareAt != null && display != null && compareAt > display;
  const regular = hasCompareAt ? compareAt : display;
  const sale = display;
  const currency = p.currency || 'EUR';
  const slug = productSlug(p);
  const title = productTitle(p);
  const href = publicProductPath(slug);
  const requestIntent = () => {
    if (hasHoverMedia) setHoverRequested(true);
    if (!prefetched.current) {
      prefetched.current = true;
      router.prefetch(href);
    }
  };
  return (
    <Link
      prefetch={false}
      href={href}
      data-testid={`product-card-${slug}`}
      onClick={() => trackEcommerceEvent('select_item',{
        canonical_product_id:p.canonical_product_id,
        item_price:display,
        item_value:display,
        currency,
      },{currency,value:display??undefined})}
      onPointerEnter={requestIntent}
      onFocus={requestIntent}
      onTouchStart={requestIntent}
      className={`product-card reveal group block focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60 ${hasHoverMedia ? 'has-hover-media' : ''}`}
      style={{ animationDelay: `${(index % 8) * 60}ms` }}>
      <div className="img-wrap relative overflow-hidden">
        {primary ? <Image src={primary} alt={p.primary_image_alt || title} fill sizes={cardSizes} loading="lazy" className={primaryClassName} /> : <div className="h-full grid place-items-center text-sm text-[var(--smoke)]">Missing image</div>}
        {hoverRequested && video ? <video src={video} muted playsInline loop preload="metadata" onCanPlay={() => setHoverReady(true)} className="hover-media absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" /> : hoverRequested && cleanSwap ? <Image src={cleanSwap} alt="" fill sizes={cardSizes} loading="lazy" onLoad={() => setHoverReady(true)} className="hover-media absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" /> : null}
      </div>
      <div data-card-caption className="flex flex-col gap-1.5 px-3 py-3 sm:px-4 sm:py-4 lg:px-5 lg:py-5">
        <h3 className="product-card-title text-bone text-[18px] lg:text-[19px] leading-[1.15] line-clamp-2 min-h-[2.45em]" title={title}>{title}</h3>
        <div data-card-world className="flex items-center justify-between gap-2 mt-0.5">
          <div className="flex items-center gap-2 text-[10px] tracking-[0.22em] uppercase text-[var(--smoke)] min-w-0"><span className="truncate">{worldLabel(p)}</span></div>
        </div>
        {previewColors.length > 0 ? <div data-card-colors
          className="flex min-h-4 items-center gap-2"
          aria-label={`Available colors: ${previewColors.join(', ')}`}
          title={`Available colors: ${previewColors.join(', ')}`}>
          <span className="shrink-0 text-[9px] tracking-[0.18em] uppercase text-[#9b988e]">Colors</span>
          <div className="flex min-w-0 flex-wrap items-center gap-x-[5px] gap-y-1">
            {previewColors.map((c) => <FeyaColorSwatch key={c} color={c} size={12} />)}
          </div>
        </div> : null}
        {requiresExplanation ? <div className="text-[10px] tracking-[0.04em] text-[#d4bb85]">Available in {availableNotShown.join(' or ')}</div> : null}
        <div data-card-price className="flex items-end justify-between mt-1.5 pt-2 sm:mt-2.5 sm:pt-2.5 border-t border-[rgba(216,214,211,0.10)] gap-2"><SalePrice regular={regular} previous={p.previous_card_price_amount} sale={sale} currency={currency} variant="card" testidPrefix={`card-price-${slug}`} /><span className="max-sm:hidden inline-flex items-center gap-1 text-[10.5px] tracking-[0.22em] uppercase text-[#C8C2B5] group-hover:text-white group-hover:gap-1.5 transition-all shrink-0">View <ArrowUpRight size={12} /></span></div>
      </div>
    </Link>
  );
}
