'use client';

import Image from 'next/image';
import { AtelierNotes } from './AtelierNotes';
import type { AtelierNote } from '@/lib/atelierNotes';
import Link from 'next/link';
import type { ReactNode, TouchEvent, MouseEvent } from 'react';
import {selectedOptionPrice,selectedCompareAtPrice,selectedPreviousPrice,selectedPriceConfidence} from '@/lib/storefrontSizePrice';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Ruler,
  RotateCcw,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import {SavePieceButton} from '@/components/SavedPiecesClient';
import {ProductShareButton} from '@/components/ProductShareButton';
import {OwnerPdpMobileInfoToggle} from '@/components/OwnerPdpMobileInfoToggle';
import { FeyaColorSwatch } from '@/components/FeyaColorSwatch';
import { CouplePartnerColorSelector } from '@/components/CouplePartnerColorSelector';
import { coupleColorSelection, couplePairLabel } from '@/lib/bonanzaCoupleColorChoices';
import { verifiedColorPriceRows } from '@/lib/bonanzaColorPriceExceptions';
import {regionalBuyerInformation} from '@/lib/marketBuyerInformation';
import {romanianProductUrl} from '@/lib/romanianMarketInfo';
import type {PdpLandingSelection} from '@/lib/pdpLandingSelection';
import {resolvePdpLandingMedia} from '@/lib/pdpLandingMedia';
import {
  CUSTOM_MEASUREMENTS_PREVIEW_EUR_MINOR,customMeasurementRequiredCount,customMeasurementSelectionNeedsReview,
} from '@/lib/commerceCustomMeasurementsPreview';
import { productColorChoices, colorChoiceLabel } from '@/lib/bonanzaColorChoices';
import { ProductCard } from '@/components/ProductCard';
import {StorefrontCarousel} from '@/components/StorefrontCarousel';
import { SalePrice } from '@/components/SalePrice';
import {marketAmount, fromEurMinor, type PaymentCurrency} from '@/lib/payments/marketMoney';
import {gbStandardCheckoutMinor} from '@/lib/gbDelivery';
import { resolveThefeyaRightPdpPanel } from '@/lib/thefeyaSeoDoctrine';
import { trackEcommerceEvent } from '@/lib/measurementClient';
import { compareStorefrontBundle } from '@/lib/storefrontBundleComparison';
import type { StorefrontProduct } from '@/lib/types';
import { storefrontIncludedOptions } from '@/lib/storefrontIncludedOptions';
import {
  resolveStorefrontSellableOffer,
  sellableOfferAvailabilitySentence,
  sellableOfferIncludedLabels,
  sellableOfferCoupleIncludedGroups,
} from '@/lib/storefrontSellableOffer';
import {
  categoryLabel,
  colorOptions,
  componentCode,
  formatPrice,
  isFullSetOption,
  optionKey,
  optionLabel,
  productSlug,
  productTitle,
  sortedOptions,
  splitTitle,
} from '@/lib/storefront';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Custom'];
const CART_KEY = 'feya_visual_cart_v1';
const COUNT_KEY = 'feya_visual_bag';
const GENERATED_DESCRIPTION_BLOCK_ORDER: Record<string, number> = {
  about_this_piece: 0,
  why_youll_love_it: 1,
  ideal_for: 2,
  main_description: 3,
};

type DraftBlock = {
  block_key?: string;
  placement?: string;
  heading?: string;
  body?: string;
};

type SeoDraftPreview = {
  h1?: string | null;
  intro?: string | null;
  meta_description?: string | null;
  pdp_blocks?: DraftBlock[] | null;
};

type ReviewItem = {
  id: string;
  author: string;
  date: string;
  rating: number;
  body: string;
  images: string[];
};

type ProductDetailProps = {
  atelierNotes?: AtelierNote[];
  product: StorefrontProduct;
  related: StorefrontProduct[];
  draft?: SeoDraftPreview | null;
  previewMode?: boolean;
  embedded?: boolean;
  marketCurrency?: PaymentCurrency;
  romanianPrices?: boolean;
  initialLandingSelection?: PdpLandingSelection|null;
};

function compactHead(raw: string) {
  return raw
    .replace(/\s+with\s+top\s+&\s+skirt/i, ' with Top & Skirt')
    .replace(/\s+metallic\s+costume\s+set.*$/i, '')
    .replace(/\s+party\s+rave\s+wear.*$/i, '')
    .trim();
}

function readCart() {
  try {
    const parsed = window.localStorage.getItem(CART_KEY);
    const value = parsed ? JSON.parse(parsed) : [];
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function ProductDetailClient({
  product: p,
  atelierNotes,
  related,
  draft = null,
  previewMode = false,
  embedded = false,
  initialLandingSelection = null,
  marketCurrency = 'EUR',
  romanianPrices = false,
}: ProductDetailProps) {
  const gallery = useMemo(() => resolvePdpLandingMedia(p,initialLandingSelection).gallery, [p,initialLandingSelection]);
  const options = useMemo(() => sortedOptions(p), [p]);
  const full = options.find((o, i) => isFullSetOption(o, i));
  const fullKey = full ? optionKey(full, options.indexOf(full)) : '';
  const pricedColors = verifiedColorPriceRows(p.canonical_product_id,options);
  const photographedPriceRow = pricedColors?.find(option=>option.configuration_color?.toLowerCase()
    === colorChoiceLabel(p.default_color_choice||'').toLowerCase()) || null;

  const [idx, setIdx] = useState(0);
  const [configKey, setConfigKey] = useState(initialLandingSelection?.configurationId || (pricedColors!==null
    ? (photographedPriceRow ? optionKey(photographedPriceRow,options.indexOf(photographedPriceRow)) : '')
    : fullKey || (options.length === 1 ? optionKey(options[0], 0) : '')));
  const [selectionWarning, setSelectionWarning] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [size, setSize] = useState(initialLandingSelection?.size || '');
  const [customMeasurementsEnabled,setCustomMeasurementsEnabled]=useState(false);
  const couple = useMemo(() => coupleColorSelection(p), [p]);
  const [womenColorCode, setWomenColorCode] = useState(initialLandingSelection?.womenColorCode || couple?.defaultPair.women || '');
  const [menColorCode, setMenColorCode] = useState(initialLandingSelection?.menColorCode || couple?.defaultPair.men || '');
  const [womenSize, setWomenSize] = useState(initialLandingSelection?.womenSize || '');
  const [menSize, setMenSize] = useState(initialLandingSelection?.menSize || '');
  const [colorIdx, setColorIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const thumbnailRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mainMediaRef = useRef<HTMLButtonElement | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const measuredViewProductRef = useRef('');

  const activeConfig = options.find((o, i) => optionKey(o, i) === configKey) || (options.length === 1 ? options[0] : null);
  const activeConfigIndex = activeConfig ? Math.max(0, options.indexOf(activeConfig)) : 0;
  const activeConfigLabel = activeConfig ? optionLabel(activeConfig, activeConfigIndex) : 'Select configuration';
  const isCoupleSet = Boolean(couple && activeConfig && isFullSetOption(activeConfig,activeConfigIndex));
  const priceSize = isCoupleSet ? womenSize : size;
  const display = selectedOptionPrice(activeConfig,priceSize) ?? p.full_set_display_price_amount ?? p.max_price ?? p.min_price ?? 0;
  const compareAt = selectedCompareAtPrice(activeConfig,priceSize);
  const hasCompareAt = compareAt != null && display != null && compareAt > display;
  const regular = marketAmount(compareAt ?? display, marketCurrency);
  const sale = marketAmount(display, marketCurrency);
  const basePrevious = selectedPreviousPrice(activeConfig,priceSize);
  const campaignBase = basePrevious == null ? null : marketAmount(basePrevious, marketCurrency);
  const currency = marketCurrency;
  const target = initialLandingSelection?.deliveryCountry;
  const deliveryMarket = currency === 'SEK' ? 'SE' : romanianPrices ? 'RO' : currency === 'HUF' ? 'HU'
    : currency === 'MXN' ? 'MX' : currency === 'NZD' ? 'NZ' : target === 'IE' ? 'IE' : undefined;
  const buyerInfo = activeConfig && (deliveryMarket === 'HU' || deliveryMarket === 'MX')
    ? regionalBuyerInformation(deliveryMarket, activeConfig.public_label || '', Math.round(sale * 100), currency) : null;
  const colors = colorOptions(p);
  const reviewedColors = productColorChoices(p);
  const audience = String(activeConfig?.configuration_audience || '').toLowerCase();
  const activePartner = couple && (audience === 'women' || audience === 'men') ? audience : null;
  const selectedColorCode = isCoupleSet ? null
    : activePartner === 'women' ? womenColorCode
    : activePartner === 'men' ? menColorCode
    : reviewedColors[colorIdx]?.code || null;
  const selectedColor = isCoupleSet
    ? couplePairLabel({women:womenColorCode,men:menColorCode})
    : activePartner && selectedColorCode
      ? colorChoiceLabel(selectedColorCode)
      : reviewedColors.length
        ? colors[colorIdx] || colors[0]
        : activeConfig?.configuration_color || colors[colorIdx] || colors[0] || 'Mirror';
  const selectedSize = isCoupleSet ? `Women's ${womenSize} · Men's ${menSize}` : size;
  const sizingSelection = {
    size:isCoupleSet?null:size,
    womens_size:isCoupleSet?womenSize:null,
    mens_size:isCoupleSet?menSize:null,
  };
  const customOutfits=customMeasurementRequiredCount(sizingSelection);
  const customFeeMinor = customOutfits * fromEurMinor(CUSTOM_MEASUREMENTS_PREVIEW_EUR_MINOR, currency);
  const unitWithFitMinor = Math.round(sale * 100) + customFeeMinor;
  const romanianUnitMinor = romanianPrices && activeConfig
    ? fromEurMinor(Math.round(display * 100), 'RON') + customOutfits * fromEurMinor(CUSTOM_MEASUREMENTS_PREVIEW_EUR_MINOR, 'RON')
    : null;
  const unitWithFit = unitWithFitMinor / 100;
  const total = unitWithFitMinor * qty / 100;
  const showGbDelivery = currency === 'EUR' && initialLandingSelection?.deliveryCountry === 'GB' && !!activeConfig;
  const gbTotal = showGbDelivery ? gbStandardCheckoutMinor(unitWithFitMinor, qty) / 100 : null;
  const slug = productSlug(p);
  const originalTitle = splitTitle(productTitle(p));
  const draftTitle = String(draft?.h1 || '').trim();
  const head = draftTitle || originalTitle.head;
  const tail = draftTitle ? '' : originalTitle.tail;
  const shortHead = compactHead(head);
  const sizeChartIndex = gallery.findIndex(photo => photo.media_type === 'image' && /\bsize chart\b/i.test(photo.alt || ''));
  const sizeGuide = <a href={sizeChartIndex >= 0 ? '#size-chart-photo' : '/size-guide'}
    onClick={event => {
      if (sizeChartIndex < 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setIdx(sizeChartIndex);
      setLightboxOpen(true);
    }} className="eyebrow-dim hover:text-white flex items-center gap-1"><Ruler size={12}/> Size guide</a>;
  const activeImage = gallery[idx];
  const main = activeImage?.url || p.primary_image_url || '';
  const draftBlocks = Array.isArray(draft?.pdp_blocks)
    ? draft.pdp_blocks
      .filter((block) => block?.placement === 'left_description' && block?.body)
      .sort((left, right) => (
        (GENERATED_DESCRIPTION_BLOCK_ORDER[String(left.block_key || '')] ?? 99)
        - (GENERATED_DESCRIPTION_BLOCK_ORDER[String(right.block_key || '')] ?? 99)
      ))
    : [];
  const reviewSummary = useMemo(() => readReviewSummary(p), [p]);
  const sellableOffer = useMemo(() => resolveStorefrontSellableOffer(p), [p]);
  const selectedIsFullSet = isFullSetOption(activeConfig, activeConfigIndex);
  const physicalLines = selectedIsFullSet ? sellableOfferIncludedLabels(sellableOffer, activeConfig) : [];
  const includedLines = physicalLines.length ? [...new Set(physicalLines)] : storefrontIncludedOptions(p, activeConfig);
  const coupleIncludedGroups = sellableOfferCoupleIncludedGroups(sellableOffer);
  const singleFull = sellableOffer.aggregate_options.filter(row => row.is_full_set);
  const availabilitySentence = activeConfig && !selectedIsFullSet && singleFull.length === 1 && singleFull[0].member_labels.length && sellableOffer.status === 'ready'
    ? 'Full set includes ' + new Intl.ListFormat('en').format([...new Set(singleFull[0].member_labels)]) + '.'
    : sellableOfferAvailabilitySentence(sellableOffer);
  const canChoosePiecesSeparately = options.length > 1 && Boolean(full);
  const rightPdpPanel = useMemo(() => resolveThefeyaRightPdpPanel({
    canonical_product_id: p.canonical_product_id,
  }), [p.canonical_product_id]);

  const comparison = useMemo(() => {
    const base = compareStorefrontBundle({offer: sellableOffer, options, selected: activeConfig, size, womenSize, menSize});
    if (!base || currency === 'EUR') return base;
    const separateTotal = marketAmount(base.separateTotal, currency);
    return {...base, separateTotal, savings: separateTotal - marketAmount(base.separateTotal - base.savings, currency)};
  }, [sellableOffer, options, activeConfig, size, womenSize, menSize, currency]);

  useEffect(() => {
    const thumb = thumbnailRefs.current[idx];
    const rail = thumb?.parentElement;
    if (lightboxOpen || !thumb || !rail?.clientHeight) return;
    const item = thumb.getBoundingClientRect();
    const bounds = rail.getBoundingClientRect();
    const shift = item.top < bounds.top ? item.top - bounds.top : Math.max(0, item.bottom - bounds.bottom);
    if (shift) rail.scrollBy({top: shift, behavior: 'instant'});
  }, [idx, lightboxOpen]);

  useEffect(() => {
    if (!p.canonical_product_id || measuredViewProductRef.current === p.canonical_product_id) return;
    measuredViewProductRef.current = p.canonical_product_id;
    trackEcommerceEvent('view_item',{
      canonical_product_id:p.canonical_product_id,
      sku_id:activeConfig?.configuration_id || activeConfig?.configuration_price_id || activeConfig?.source_price_row_id || null,
      quantity:1,
      item_price:sale,
      item_value:sale,
      currency,
    },{currency,value:sale});
  },[p.canonical_product_id,activeConfig,sale,currency]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusClose = () => lightboxCloseRef.current?.focus({preventScroll:true});
    const frame = window.requestAnimationFrame(focusClose);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setLightboxOpen(false);
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        focusClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      (previousFocus || mainMediaRef.current)?.focus({preventScroll:true});
    };
  }, [lightboxOpen]);

  const moveImage = (direction: number) => {
    if (gallery.length <= 1) return;
    setIdx(current => (current + direction + gallery.length) % gallery.length);
  };

  // Observe the gesture without cancelling native vertical scroll or pinch-to-zoom.
  const galleryGestures = {
    onTouchStart(event: TouchEvent<HTMLElement>) {
      const touch = event.touches[0];
      const single = event.touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1.01;
      touchOrigin.current = single ? {x: touch.clientX, y: touch.clientY} : null;
      dragged.current = !single;
    },
    onTouchMove(event: TouchEvent<HTMLElement>) {
      if (event.touches.length !== 1) { touchOrigin.current = null; dragged.current = true; return; }
      const start = touchOrigin.current;
      const touch = event.touches[0];
      if (start && Math.max(Math.abs(touch.clientX - start.x), Math.abs(touch.clientY - start.y)) > 8) dragged.current = true;
    },
    onTouchEnd(event: TouchEvent<HTMLElement>) {
      const start = touchOrigin.current;
      touchOrigin.current = null;
      if (!start || event.touches.length || (window.visualViewport?.scale ?? 1) > 1.01) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (Math.abs(dx) >= 32 && Math.abs(dx) > 1.35 * Math.abs(dy)) {
        dragged.current = true;
        moveImage(dx < 0 ? 1 : -1);
      }
    },
    onTouchCancel() { touchOrigin.current = null; dragged.current = true; },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (dragged.current && event.detail) { event.preventDefault(); event.stopPropagation(); }
      dragged.current = false;
    },
    onPointerDown(event: {pointerType: string}) { if (event.pointerType === 'mouse') dragged.current = false; },
  };

  const addToBag = (goToCart = false) => {
    if (previewMode) return;
    if (!activeConfig || (pricedColors!==null && !pricedColors.some(o=>optionKey(o,options.indexOf(o))===configKey))
      || (isCoupleSet ? !womenSize || !menSize : !size)
      || customMeasurementSelectionNeedsReview(sizingSelection,customMeasurementsEnabled)) {
      setSelectionWarning(true); return;
    }
    setSelectionWarning(false);
    const current = readCart();
    const id = `${p.canonical_product_id || slug}-${configKey}-${selectedSize}-${selectedColor}`;
    const existingIndex = current.findIndex((item: { id: string }) => item.id === id);
    const nextItem = {
      id,
      slug,
      title: shortHead,
      image: p.primary_image_url || main,
      config: activeConfigLabel,
      size: selectedSize,
      // Whole-pair selections are independent choices, not invented price SKUs.
      womens_size: isCoupleSet ? womenSize : null,
      mens_size: isCoupleSet ? menSize : null,
      // Preview-only addon selection. Never overwrite the approved merchandise
      // price, configuration identity or server quote with a browser amount.
      custom_measurements_selected:customOutfits>0 && customMeasurementsEnabled,
      color: selectedColor,
      color_code: selectedColorCode,
      womens_color_code: isCoupleSet ? womenColorCode : null,
      mens_color_code: isCoupleSet ? menColorCode : null,
      qty,
      price: display,
      gb_delivery_offer: showGbDelivery || undefined,
      currency: 'EUR',
      ch_delivery_offer: currency === 'CHF' || undefined,
      delivery_market: deliveryMarket,
      price_contract_version: p.price_contract_version || null,
      price_confidence_status: selectedPriceConfidence(activeConfig,priceSize) || p.price_confidence_status || null,
      label_confidence_status: activeConfig?.needs_label_review ? 'needs_review' : activeConfig?.public_label ? 'approved' : null,
      component_code: componentCode(activeConfig),
      component_family: activeConfig?.component_family || null,
      is_full_set: activeConfig ? isFullSetOption(activeConfig, activeConfigIndex) : false,
      is_bundle: activeConfig?.is_bundle || false,
      configuration_id: activeConfig?.configuration_id || activeConfig?.configuration_price_id || activeConfig?.source_price_row_id || null,
      public_label: activeConfig?.public_label || activeConfigLabel,
      unit_price_amount: display,
      compare_at_price_amount: hasCompareAt ? compareAt : null,
    };
    const next = existingIndex >= 0
      ? current.map((item: { id: string; qty: number }) => item.id === id ? { ...item, ...nextItem, qty: item.qty + qty } : item)
      : [...current, nextItem];
    window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.localStorage.setItem(COUNT_KEY, String(next.reduce((sum: number, item: { qty: number }) => sum + item.qty, 0)));
    window.dispatchEvent(new Event('storage'));
    trackEcommerceEvent('add_to_cart',{
      canonical_product_id:p.canonical_product_id,
      sku_id:activeConfig?.configuration_id || activeConfig?.configuration_price_id || activeConfig?.source_price_row_id || null,
      quantity:qty,
      item_price:sale,
      item_value:sale*qty,
      currency,
    },{currency,value:sale*qty});
    setAdded(true);
    if (goToCart) {
      const destination = deliveryMarket ?? (currency === 'CHF' ? 'CH' : showGbDelivery ? 'GB' : null);
      window.location.href = destination ? '/cart?ship_to=' + destination : '/cart';
      return;
    }
    setTimeout(() => setAdded(false), 1300);
  };

  return <div data-testid="product-page" className={`relative ${embedded ? 'pt-0' : 'pt-[104px] lg:pt-[104px]'}`}>
    {!embedded ? <div className="container-feya py-3">
      <div className="flex items-center gap-2 text-[10px] tracking-[0.22em] uppercase text-[var(--smoke)]">
        <Link href="/" className="hover:text-white">Home</Link><ChevronRight size={10} />
        <Link href="/shop" className="hover:text-white">Shop</Link><ChevronRight size={10} />
        <span className="text-[var(--bone-dim)] truncate max-w-[160px]">{categoryLabel(p)}</span><ChevronRight size={10} />
        <span className="text-white truncate max-w-[280px]">{shortHead}</span>
      </div>
    </div> : null}

    <section className="container-feya pb-4 grid grid-cols-12 gap-5 lg:gap-7">
      <div className="col-span-12 lg:col-span-7 grid grid-cols-12 gap-3 lg:flex lg:items-start lg:gap-2">
        <div className="hidden lg:flex lg:w-[132px] lg:shrink-0 flex-col gap-3 max-h-[650px] overflow-y-auto pr-0 [scrollbar-width:thin]">
          {gallery.map((g, i) => <button
            type="button"
            ref={(node) => { thumbnailRefs.current[i] = node; }}
            key={`${i}-${g.url}`}
            onClick={() => setIdx(i)}
            aria-label={`Show image ${i + 1} of ${gallery.length}`}
            aria-pressed={idx === i}
            className={`relative w-full aspect-[4/5] rounded-sm overflow-hidden border transition-all shrink-0 bg-[rgba(255,255,255,0.025)] ${idx === i ? 'border-white opacity-100' : 'border-[rgba(216,214,211,0.12)] opacity-55 hover:opacity-100'}`}>
            {g.url ? <Image src={String(g.url)} alt={g.alt || ''} fill sizes="132px" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-center" /> : null}
          </button>)}
        </div>
        <div className="col-span-12 lg:min-w-0 lg:flex-1 lg:self-start flex justify-center">
          <button
            ref={mainMediaRef} id={sizeChartIndex >= 0 ? 'size-chart-photo' : undefined}
            {...galleryGestures}
            type="button"
            onClick={() => main && setLightboxOpen(true)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault();
                moveImage(-1);
              } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                moveImage(1);
              }
            }}
            aria-label={`Open image ${idx + 1} of ${gallery.length || 1}. Use Left and Right Arrow keys to browse images.`}
            className="relative w-full max-w-[520px] aspect-[4/5] rounded-md overflow-hidden bg-[rgba(255,255,255,0.025)] border border-[rgba(216,214,211,0.12)] text-left">
            {main ? <Image src={String(main)} alt={activeImage?.alt || shortHead} fill sizes="(max-width: 1023px) calc(100vw - 48px), 520px" loading={idx === 0 ? 'eager' : 'lazy'} fetchPriority={idx === 0 ? 'high' : 'auto'} className="absolute inset-0 w-full h-full object-cover object-center" /> : null}
            {gallery.length > 1 ? <>
              <span aria-hidden="true" onClick={(event) => { event.stopPropagation(); moveImage(-1); }} className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 backdrop-blur border border-white/15 flex items-center justify-center hover:bg-white hover:text-ink transition-all"><ChevronLeft size={17} /></span>
              <span aria-hidden="true" onClick={(event) => { event.stopPropagation(); moveImage(1); }} className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 backdrop-blur border border-white/15 flex items-center justify-center hover:bg-white hover:text-ink transition-all"><ChevronRight size={17} /></span>
            </> : null}
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/55 backdrop-blur text-xs text-white">{idx + 1} / {gallery.length || 1}</span>
          </button>
        </div>
      </div>

      <aside className={`col-span-12 lg:col-span-5 self-start ${embedded ? 'lg:sticky lg:top-6' : 'lg:sticky lg:top-[104px]'}`}>
        <h1 className="font-tall text-bone leading-[0.98] tracking-[0.01em] line-clamp-2" style={{ fontSize: 'clamp(28px, 2.8vw, 38px)' }}>{shortHead}</h1>
        {tail ? <p className="editorial-italic text-[var(--bone-dim)] text-[12px] mt-1 leading-relaxed line-clamp-1">{tail}</p> : null}
        {reviewSummary.count > 0 ? <ReviewAnchor average={reviewSummary.average} count={reviewSummary.count} /> : null}

        <div className="mt-2" aria-live="polite">{gbTotal !== null && <div data-testid="gb-checkout-price">
          <div className="eyebrow text-[10px]">Pay at checkout · Standard delivery to Great Britain</div>
          <div className="font-price text-gold-grad text-[32px] lg:text-[38px]">{formatPrice(gbTotal,currency)}</div>
          <span className="eyebrow text-[10px]">Item price</span>
        </div>}{activeConfig && customFeeMinor > 0 && !showGbDelivery && <div data-testid="pdp-price-with-fit" className="font-price text-gold-grad text-[32px] lg:text-[38px]">{formatPrice(unitWithFit,currency)}</div>}
          {activeConfig && customFeeMinor > 0 && !showGbDelivery && <span className="mr-1 text-[13px] text-[var(--bone-dim)]">Item</span>}
          {activeConfig ? <SalePrice regular={regular} sale={sale} previous={campaignBase} currency={currency} compact={customFeeMinor > 0 || showGbDelivery} variant="pdp" testidPrefix="pdp-price" /> : <span className="text-sm text-[var(--bone-dim)]">{pricedColors!==null ? 'Color requires a custom quote' : 'Select a configuration to see the price'}</span>}</div>

        {buyerInfo && <details lang={buyerInfo.lang} className="mt-2 text-[13px] leading-6 text-[var(--bone-dim)]">
          <summary className="w-fit cursor-pointer underline underline-offset-4">{buyerInfo.title}</summary>
          <p>{buyerInfo.details}</p><a className="underline" href={buyerInfo.url}>{buyerInfo.terms}</a>
        </details>}
        {romanianUnitMinor !== null && <p className="mt-1 text-[16px] font-medium text-[var(--bone)]" data-testid="ro-local-unit-price">{formatPrice(romanianUnitMinor / 100, 'RON')} · Pay in EUR{' · '}<a href={romanianProductUrl(slug, activeConfig?.configuration_id)} lang="ro" hrefLang="ro" target="_blank" rel="noopener" className="text-sm underline underline-offset-4">Fișa produsului în română</a></p>}
        {options.length > 1 && pricedColors===null ? <div className="mt-2 relative">
          <div className="flex items-center justify-between mb-1.5"><div className="eyebrow text-[10px]">Configuration</div><div className="eyebrow-dim">{options.length || 1} options</div></div>
          <button
            type="button"
            aria-expanded={configOpen}
            aria-controls="product-configuration-options"
            onClick={() => setConfigOpen((open) => !open)}
            className="feya-config-trigger w-full h-10 rounded-md text-bone px-4 focus:outline-none flex items-center justify-between text-left">
            <span className="truncate">{activeConfigLabel}</span>
            <ChevronDown size={15} className={`transition-transform ${configOpen ? 'rotate-180' : ''}`} />
          </button>
          {configOpen ? <div id="product-configuration-options" className="feya-config-menu absolute left-0 right-0 top-full mt-2 z-[80] max-h-[250px] overflow-auto">
            {options.map((o, i) => {
              const key = optionKey(o, i);
              const active = key === configKey;
              return <button key={key} type="button" onClick={() => {
                setConfigKey(key); setConfigOpen(false); setSelectionWarning(false);
                setSize('');setWomenSize('');setMenSize('');setCustomMeasurementsEnabled(false);
              }} className={`feya-config-option w-full text-left px-4 py-2.5 rounded-md text-[13px] transition-all ${active ? 'feya-config-option-active text-[var(--gold-warm)]' : 'text-[var(--bone-dim)] hover:text-white'}`}>{optionLabel(o, i)}</button>;
            })}
          </div> : null}
        </div> : null}
        {comparison && comparison.savings > 0 ? <p data-testid="full-set-savings" className="mt-1.5 text-[12px] leading-relaxed text-[#a6a09a]">
          {comparison.bestValue ? 'Best value · ' : ''}Save <strong className="font-medium text-[#9bc6a5]">{formatPrice(comparison.savings, currency)}</strong>
          {' vs ordering '}{comparison.basis === 'pieces' ? 'all pieces' : comparison.basis === 'outfits' ? 'both outfits' : 'the matching options'} separately ({formatPrice(comparison.separateTotal, currency)})
        </p> : null}

        {isCoupleSet && couple
          ? <CouplePartnerColorSelector
              available={couple.available}
              women={womenColorCode} men={menColorCode}
              womenSize={womenSize} menSize={menSize} sizes={SIZES}
              showSizeWarning={selectionWarning && (!womenSize || !menSize)}
              onChange={(partner,code)=>{
                if(!couple.available.includes(code))return;
                if(partner==='women')setWomenColorCode(code);
                else setMenColorCode(code);
                setSelectionWarning(false);
              }}
              onSizeChange={(partner,selectedSize)=>{
                if(!SIZES.includes(selectedSize))return;
                const nextWomen=partner==='women'?selectedSize:womenSize;
                const nextMen=partner==='men'?selectedSize:menSize;
                if(partner==='women')setWomenSize(selectedSize);
                else setMenSize(selectedSize);
                setCustomMeasurementsEnabled(nextWomen==='Custom'||nextMen==='Custom');
                setSelectionWarning(false);
              }}/>
          : <>
          <div className="mt-2">
            <div className="flex items-center justify-between mb-1.5"><div className="eyebrow text-[10px]">Color · {selectedColor}</div><div className="eyebrow-dim">{colors.length || 1} shade</div></div>
            <div className="flex flex-wrap items-center gap-3.5 py-1" role="radiogroup" aria-label="Select a complete colorway">{colors.map((c, i) => <button
              type="button" key={c + i} role="radio" aria-label={`Select ${c}`} aria-checked={c===selectedColor}
              onClick={() => {
                if (reviewedColors.length) {
                  if (pricedColors!==null) {
                    const observed=pricedColors.find(o=>o.configuration_color?.toLowerCase()===c.toLowerCase());
                    setColorIdx(i);
                    setConfigKey(observed ? optionKey(observed,options.indexOf(observed)) : '');
                    setSelectionWarning(false);
                    return;
                  }
                  const code=reviewedColors[i]?.code;
                  if (code && activePartner === 'women') setWomenColorCode(code);
                  else if (code && activePartner === 'men') setMenColorCode(code);
                  else setColorIdx(i);
                  return;
                }
                const variantIndex = options.findIndex(option => option.configuration_color === c);
                if (variantIndex >= 0) setConfigKey(optionKey(options[variantIndex], variantIndex));
                else setColorIdx(i);
              }}
              className="group inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e3c887]"
              title={c}>
                <FeyaColorSwatch color={c} selected={c===selectedColor} size={27}/>
              </button>)}</div>
  
          </div>
            </>}

        {isCoupleSet && <div className="flex justify-end">{sizeGuide}</div>}
        {!isCoupleSet && <div className="mt-2">
          <div className="flex items-center justify-between mb-1.5"><div className="eyebrow text-[10px]">Size · {size || 'Select size'}</div>{sizeGuide}</div>
          <div className="flex flex-wrap gap-1.5">{SIZES.map((s) => <button type="button" key={s} aria-pressed={size === s} onClick={() => {
            setSize(s); setCustomMeasurementsEnabled(s==='Custom');
            setSelectionWarning(false);
          }} className={`size-pill ${size === s && s !== 'Custom' ? 'size-pill-active' : ''} ${size === s && s === 'Custom' ? 'size-pill-custom' : ''}`}>{s}</button>)}</div>
          {selectionWarning ? <p role="alert" className="mt-2 text-[11px] text-[#e9bd95]">{!activeConfig ? pricedColors!==null ? 'This color needs a custom price quote. ' : 'Choose a configuration first. ' : ''}{!size ? 'Select a size to continue.' : ''}</p> : null}
        </div>}

        {customOutfits>0 ? <p className="mt-2 text-[11px] leading-5 text-[#d4b26a]">
          Made to your measurements · +{formatPrice(customFeeMinor / 100,currency)}{customOutfits > 1 ? ' for both outfits' : ' per outfit'}.
        </p> : null}

        <div className="mt-3 border-t border-[rgba(216,214,211,0.12)] pt-3 flex items-end justify-between"><div className="eyebrow text-[10px]">{showGbDelivery ? 'With Standard delivery' : 'Total'} · {activeConfig ? `${qty} × ${formatPrice(unitWithFit,currency)}` : 'Choose configuration'}</div><div className="font-price text-gold-grad text-[29px] leading-none">{activeConfig ? formatPrice(gbTotal ?? total,currency) : '—'}</div></div>
        {previewMode
          ? <button type="button" disabled className="btn-chrome justify-center rounded-md h-10 w-full mt-2 opacity-45"><ShieldCheck size={14} /> Preview only</button>
          : <>
            <div className="mt-2 grid grid-cols-[112px_1fr] gap-2.5"><div className="h-10 rounded-md border border-[rgba(216,214,211,0.18)] grid grid-cols-3 items-center"><button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span className="text-center" aria-live="polite">{qty}</span><button type="button" aria-label="Increase quantity" onClick={() => setQty(qty + 1)}>+</button></div><button type="button" className="btn-chrome justify-center rounded-md h-10" onClick={() => addToBag(false)}>{added ? <Check size={14} /> : <ShoppingBag size={14} />} Add to bag</button></div>
            <button type="button" className="btn-gold justify-center rounded-md h-10 w-full mt-2" onClick={() => addToBag(true)}>Buy it now <ArrowUpRight size={13} /></button>
          </>}
        <div className="recovered-policy-row mt-2.5 flex flex-wrap justify-center gap-4 text-[9px] tracking-[0.22em] uppercase">
          <SavePieceButton piece={{id:p.canonical_product_id,slug,title:shortHead,image:String(p.primary_image_url||'')}}/>
          <ProductShareButton slug={slug} title={shortHead}/>
          <Link href="/shipping"><Truck size={11} className="inline mr-1"/>Shipping</Link>
          <Link href="/returns"><RotateCcw size={11} className="inline mr-1"/>Returns</Link>
          <Link href="/terms"><FileText size={11} className="inline mr-1"/>Store policies</Link>
        </div>
      </aside>
    </section>

    <section id="description" className="container-feya py-7 border-t border-[rgba(216,214,211,0.12)] grid grid-cols-12 gap-7">
      <div className="col-span-12 lg:col-span-7">
        {draftBlocks.length
          ? <GeneratedDescription
              title={shortHead}
              blocks={draftBlocks}
              includedLines={includedLines}
              coupleIncludedGroups={coupleIncludedGroups}
              canChooseSeparately={canChoosePiecesSeparately}
              availabilitySentence={availabilitySentence}
            />
          : <DefaultDescription
              product={p}
              title={shortHead}
              includedLines={includedLines}
              coupleIncludedGroups={coupleIncludedGroups}
              canChooseSeparately={canChoosePiecesSeparately}
              availabilitySentence={availabilitySentence}
            />}
      </div>
      <div className="col-span-12 lg:col-span-5 space-y-0">
        {rightPdpPanel.map((block) => <Detail
          key={block.block_key}
          icon={rightPanelIcon(block.block_key)}
          title={block.heading}
          id={rightPanelId(block.block_key)}
          lines={[...block.lines]}
        />)}
        <OwnerPdpMobileInfoToggle/>
      </div>
    </section>

    {atelierNotes ? <AtelierNotes key={p.canonical_product_id} id={p.canonical_product_id} title={head} items={atelierNotes} hasReviews={reviewSummary.count > 0}>
      <ReviewsSection summary={reviewSummary} />
    </AtelierNotes> : <ReviewsSection summary={reviewSummary} />}

    {related.length > 0 && <section className="container-feya related-pieces" aria-labelledby="related-pieces-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="related-pieces-heading" className="display-section text-bone text-[clamp(23px,2.4vw,32px)]">Similar pieces</h2>
        <Link href="/shop" prefetch={false} className="catalog-collections-link">Browse full catalog <ArrowUpRight size={13} aria-hidden="true"/></Link>
      </div>
      <StorefrontCarousel label="similar pieces" variant="pieces" count={related.length}>
        {related.map((item, index) => <ProductCard key={item.canonical_product_id} product={item} index={index}/>)}
      </StorefrontCarousel>
    </section>}

    {lightboxOpen ? <div
      {...galleryGestures}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          moveImage(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Image viewer: ${shortHead}`}
      className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(event) => { if (event.target === event.currentTarget) setLightboxOpen(false); }}>
      <button ref={lightboxCloseRef} type="button" aria-label="Close image viewer" className="absolute z-10 right-5 top-5 h-10 w-10 rounded-full border border-white/20 bg-black/40 text-white text-xl" onClick={() => setLightboxOpen(false)}>×</button>
      {gallery.length > 1 ? <span aria-live="polite" className="pointer-events-none absolute bottom-4 rounded-full bg-black/70 px-3 py-1 text-xs text-white">{idx + 1} / {gallery.length}</span> : null}
      {main ? <img draggable={false} src={String(main)} alt={activeImage?.alt || shortHead} className="max-h-[90vh] max-w-full object-contain" /> : null}
    </div> : null}
  </div>;
}

function GeneratedDescription({
  title,
  blocks,
  includedLines,
  coupleIncludedGroups,
  canChooseSeparately,
  availabilitySentence,
}: {
  title: string;
  blocks: DraftBlock[];
  includedLines: string[];
  coupleIncludedGroups: ReturnType<typeof sellableOfferCoupleIncludedGroups>;
  canChooseSeparately: boolean;
  availabilitySentence: string;
}) {
  return <div>
    <div className="eyebrow-gold mb-3">{blocks[0]?.heading || 'About this piece'}</div>
    <h2 className="display-section text-bone mb-4" style={{ fontSize: 'clamp(24px, 2.3vw, 34px)' }}>{title}</h2>
    <div className="space-y-6 text-[15px] text-[var(--bone-dim)] leading-[1.8]">
      {blocks.map((block, index) => <div key={`${block.block_key || 'block'}-${index}`}>
        <article>
          {index > 0 ? <h3 className="text-bone text-[22px] leading-tight mb-2">{block.heading || humanize(block.block_key)}</h3> : null}
          <DisplayBody body={String(block.body || '')} />
        </article>
        {index === 0 && includedLines.length
          ? <IncludedDetail lines={includedLines} groups={coupleIncludedGroups} canChooseSeparately={canChooseSeparately} availabilitySentence={availabilitySentence} />
          : null}
      </div>)}
    </div>
  </div>;
}

function DefaultDescription({
  product,
  title,
  includedLines,
  coupleIncludedGroups,
  canChooseSeparately,
  availabilitySentence,
}: {
  product: StorefrontProduct;
  title: string;
  includedLines: string[];
  coupleIncludedGroups: ReturnType<typeof sellableOfferCoupleIncludedGroups>;
  canChooseSeparately: boolean;
  availabilitySentence: string;
}) {
  return <div>
    <div className="eyebrow-gold mb-3">About this piece</div>
    <h2 className="display-section text-bone mb-4" style={{ fontSize: 'clamp(24px, 2.3vw, 34px)' }}>{title}</h2>
    <div className="space-y-4 text-[15px] text-[var(--bone-dim)] leading-[1.8]">
      <p>{product.meta_description || `${title} is a studio-created statement piece for festival, stage, and editorial looks.`}</p>
      {includedLines.length ? <IncludedDetail lines={includedLines} groups={coupleIncludedGroups} canChooseSeparately={canChooseSeparately} availabilitySentence={availabilitySentence} /> : null}
      <p>Its silhouette is designed to stay visually clear in motion, from a distance, and on camera. Product-specific material, finish, and fit details are shown in the selected configuration and information panel.</p>
      <p>Made to order in standard or custom sizing, with worldwide tracked delivery options selected in the cart.</p>
    </div>
  </div>;
}

function DisplayBody({ body }: { body: string }) {
  const lines = body
    .split(/\n/)
    .map((line) => line.replace(/^\s*(?:[-*•●▪◦]+|\d+[.)])\s*/, '').trim())
    .filter(Boolean);
  const looksLikeList = lines.length > 1;
  if (!looksLikeList) return <p>{body}</p>;
  return <ul className="m-0 list-none space-y-2 p-0">{lines.map((line, index) => <li key={`${line}-${index}`} className="flex gap-2"><span className="mt-[.7em] h-1 w-1 shrink-0 rounded-full bg-[var(--gold-warm)]" /><span>{line}</span></li>)}</ul>;
}

function Detail({ icon, title, lines, id }: { icon: ReactNode; title: string; lines: string[]; id?: string }) {
  return <div id={id} className="border-t border-[rgba(216,214,211,0.12)] py-5"><div className="eyebrow-gold mb-3 flex items-center gap-2">{icon}{title}</div><div className="space-y-1.5 text-[14px] text-[var(--bone-dim)] leading-relaxed">{lines.filter(Boolean).map((line) => <p key={line}>{line}</p>)}</div></div>;
}

function IncludedDetail({
  lines,
  groups,
  canChooseSeparately,
  availabilitySentence,
}: {
  lines: string[];
  groups: ReturnType<typeof sellableOfferCoupleIncludedGroups>;
  canChooseSeparately: boolean;
  availabilitySentence: string;
}) {
  return <section data-testid="included-detail" className="border-t border-[rgba(216,214,211,0.12)] mt-6 pt-5">
    <div className="eyebrow-gold mb-3 flex items-center gap-2"><Scissors size={15} />What&apos;s included</div>
    {groups.length ? <div className="grid gap-5 sm:grid-cols-2">
      {groups.map((group) => <div key={group.code}>
        <h3 className="mb-2 text-[16px] text-bone">{group.heading}</h3>
        <IncludedList lines={group.lines} />
      </div>)}
    </div> : <IncludedList lines={lines} />}
    {groups.length ? <p className="mt-3 text-[12px] leading-relaxed text-[var(--bone-dim)]">
      The selected option determines what you receive and the price shown.
    </p> : canChooseSeparately ? <p className="mt-3 text-[12px] leading-relaxed text-[var(--bone-dim)]">
      {availabilitySentence || 'Choose the Full Set or order available pieces separately.'}
    </p> : null}
  </section>;
}

function IncludedList({ lines }: { lines: string[] }) {
  return <ul className="m-0 list-none space-y-2 p-0 text-[14px] text-[var(--bone-dim)]">
    {lines.map((line) => <li key={line} className="flex items-start gap-2">
      <Check size={14} className="mt-0.5 shrink-0 text-[var(--gold-warm)]" />
      <span>{line}</span>
    </li>)}
  </ul>;
}

function ReviewAnchor({ average, count }: { average: number; count: number }) {
  return <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-[11px] text-[var(--bone-dim)] hover:text-white">
    <span className="flex gap-0.5" aria-hidden="true"><Stars value={average} size={11} /></span>
    <span>{average.toFixed(1)}</span>
    <span className="text-[var(--smoke)]">·</span>
    <span>{count} {count === 1 ? 'review' : 'reviews'}</span>
  </a>;
}

function ReviewsSection({ summary }: { summary: { average: number; count: number; items: ReviewItem[] } }) {
  if (!summary.count) {
    return <section id="reviews" data-empty="true" className="container-feya py-5 border-t border-[rgba(216,214,211,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex items-center gap-4">
          <div className="eyebrow-gold">Customer reviews</div>
          <div className="flex gap-1 text-[var(--gold-warm)] opacity-70" aria-hidden="true"><Stars value={0} size={14} /></div>
        </div>
        <div className="text-[13px] text-[var(--bone-dim)]">No reviews yet. Reviews from customers who ordered this piece will appear here.</div>
      </div>
    </section>;
  }

  return <section id="reviews" className="container-feya py-8 border-t border-[rgba(216,214,211,0.12)]">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="eyebrow-gold mb-2">Customer reviews</div>
        <div className="text-[17px] text-bone">{summary.average.toFixed(1)} from {summary.count} {summary.count === 1 ? 'review' : 'reviews'}</div>
      </div>
      <div className="flex gap-1 text-[var(--gold-warm)]" aria-label={`${summary.average.toFixed(1)} out of 5 stars`}><Stars value={summary.average} size={16} /></div>
    </div>

    {summary.items.length ? <div className="mt-5 grid gap-4 lg:grid-cols-3">{summary.items.slice(0, 3).map((review) => <article key={review.id} className="rounded-xl border border-[rgba(216,214,211,.12)] bg-[rgba(255,255,255,.02)] p-5">
      <div className="flex items-start justify-between gap-4"><div><div className="text-bone text-[13px]">{review.author}</div><div className="mt-1 text-[10px] uppercase tracking-[.14em] text-[var(--smoke)]">{review.date}</div></div><div className="flex gap-0.5 text-[var(--gold-warm)]"><Stars value={review.rating} size={11} /></div></div>
      <p className="mt-4 text-[14px] leading-relaxed text-[var(--bone-dim)]">{review.body}</p>
      {review.images.length ? <div className="mt-4 flex gap-2">{review.images.slice(0, 3).map((image) => <Image key={image} src={image} alt="Customer review" width={64} height={64} sizes="64px" loading="lazy" className="h-16 w-16 rounded-md object-cover border border-[rgba(216,214,211,.12)]" />)}</div> : null}
    </article>)}</div> : null}
  </section>;
}

function Stars({ value, size }: { value: number; size: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(value)));
  return <>{[0, 1, 2, 3, 4].map((index) => <Star key={index} size={size} strokeWidth={1.5} fill={index < filled ? 'currentColor' : 'none'} />)}</>;
}

function rightPanelIcon(key: string) {
  if (key === 'sizing_fit') return <Ruler size={15} />;
  if (key === 'production_timing') return <Clock3 size={15} />;
  if (key === 'shipping_delivery') return <Truck size={15} />;
  if (key === 'material') return <ShieldCheck size={15} />;
  if (key === 'care') return <Sparkles size={15} />;
  if (key === 'customization') return <Scissors size={15} />;
  return <FileText size={15} />;
}

function rightPanelId(key: string) {
  if (key === 'shipping_delivery') return 'shipping';
  return undefined;
}

function readReviewSummary(product: StorefrontProduct) {
  const record = product as Record<string, any>;
  const rawItems = firstDefined(record, ['reviews', 'review_items', 'reviews_json']);
  const sourceItems = parseArray(rawItems);
  const items = sourceItems.map(normalizeReview).filter((item): item is ReviewItem => Boolean(item));
  const explicitCount = numberValue(firstDefined(record, ['review_count', 'reviews_count', 'rating_count']));
  const explicitAverage = numberValue(firstDefined(record, ['average_rating', 'rating_average', 'review_rating']));
  const count = Math.max(explicitCount, items.length);
  const calculatedAverage = items.length ? items.reduce((sum, item) => sum + item.rating, 0) / items.length : 0;
  const average = clampRating(explicitAverage || calculatedAverage);
  return { count, average, items };
}

function normalizeReview(value: any, index: number): ReviewItem | null {
  if (!value || typeof value !== 'object') return null;
  const body = String(value.body || value.text || value.comment || value.review || '').trim();
  if (!body) return null;
  const images = parseArray(value.images || value.photos || value.media)
    .map((item) => typeof item === 'string' ? item : item?.url)
    .filter((item): item is string => typeof item === 'string' && /^https?:\/\//i.test(item));
  return {
    id: String(value.id || value.review_id || index),
    author: maskAuthor(String(value.author || value.name || value.customer_name || 'Verified customer')),
    date: formatReviewDate(value.date || value.created_at || value.reviewed_at),
    rating: clampRating(numberValue(value.rating || value.stars) || 5),
    body,
    images,
  };
}

function firstDefined(record: Record<string, any>, keys: string[]) {
  for (const key of keys) if (record[key] != null) return record[key];
  return null;
}

function parseArray(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function numberValue(value: any) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function clampRating(value: number) {
  return Math.max(0, Math.min(5, value || 0));
}

function maskAuthor(value: string) {
  const clean = value.trim();
  if (!clean || clean.toLowerCase() === 'verified customer') return 'Verified customer';
  if (clean.length <= 2) return `${clean.charAt(0) || 'C'}***`;
  return `${clean.charAt(0)}***${clean.charAt(clean.length - 1)}`;
}

function formatReviewDate(value: any) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function humanize(value: any) {
  return String(value || '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, (letter) => letter.toUpperCase());
}
