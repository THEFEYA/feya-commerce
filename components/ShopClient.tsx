'use client';

import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import { ArrowUpRight, Check, ChevronDown, Columns2, Square, Info, Search, SlidersHorizontal, X } from 'lucide-react';
import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FeyaColorSwatch } from '@/components/FeyaColorSwatch';
import { ProductCard } from '@/components/ProductCard';
import { ShopPagination } from '@/components/ShopPagination';
import type { StorefrontProduct } from '@/lib/types';
import {savedLookLabel,type CollectionSavedLook} from '@/lib/collectionSavedLooks';
import {
  AUDIENCES,
  BODY_AREA_TREE,
  COLORS,
  DANCE,
  EFFECTS,
  EVENTS,
  MATERIALS,
  PERFORMANCE,
  PERSONAS,
  SHOP_PAGE_SIZE as PAGE_SIZE,
  SORTS,
  STYLES,
  availableShopPieces,
  defaultShopFilters,
  catalogPageHref,
  filterShopProducts,
  parseShopNavigation,
  isShopTrackingParam,
  shopPageHref,
  type ShopFilters,
  type ShopNavigation,
} from '@/lib/shopCatalogNavigation';

function toggleValue(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function allowedParamValues(value: string | null, allowed: readonly string[]) {
  if (!value) return [];
  const result = value
    .split(',')
    .map((entry) => allowed.find((item) => item.toLowerCase() === entry.trim().toLowerCase()) || '')
    .filter(Boolean);
  return [...new Set(result)];
}

function FilterBox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all ${
        checked
          ? 'border-[#d8b56d] bg-transparent text-[#e6c886] shadow-[0_0_0_3px_rgba(212,178,106,.09),0_0_13px_rgba(212,178,106,.18)]'
          : 'border-[rgba(216,214,211,.34)] bg-transparent text-transparent'
      }`}
    >
      {checked ? <Check size={10} strokeWidth={3} /> : null}
    </span>
  );
}

function FilterSection({
  title,
  activeCount = 0,
  defaultOpen = false,
  children,
}: {
  title: string;
  activeCount?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen || activeCount > 0);

  return (
    <section className="border-t border-white/[0.08] pt-4 first:border-t-0 first:pt-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 py-1 text-left"
      >
        <span className="eyebrow text-[10.5px]">{title}</span>
        <span className="flex items-center gap-2 text-[10px] text-[var(--smoke)]">
          {activeCount > 0 ? (
            <span className="min-w-5 rounded-full border border-[rgba(212,178,106,.35)] px-1.5 py-0.5 text-center text-[var(--gold-warm)]">
              {activeCount}
            </span>
          ) : null}
          <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open ? <div className="pt-3">{children}</div> : null}
    </section>
  );
}

function CheckboxList({
  values,
  selected,
  onToggle,
  available,
}: {
  values: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
  available?: Set<string>;
}) {
  return (
    <div className="space-y-0.5">
      {values.map((value) => {
        const checked = selected.includes(value);
        const disabled = Boolean(available && !available.has(value) && !checked);
        return (
          <div key={value}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onToggle(value)}
              className={`flex w-full items-center justify-between gap-2 py-1.5 text-left text-[12px] transition-colors ${
                disabled ? 'cursor-not-allowed text-[rgba(170,162,160,.38)]' : 'text-[var(--bone-dim)] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <FilterBox checked={checked} />
                <span>{value}</span>
              </span>
              {disabled ? <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white/[.10]" /> : null}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function BodyAreaTree({
  parts,
  pieces,
  onTogglePart,
  onTogglePiece,
  availableParts,
  availablePieces,
}: {
  parts: string[];
  pieces: string[];
  onTogglePart: (value: string) => void;
  onTogglePiece: (value: string) => void;
  availableParts: Set<string>;
  availablePieces: Set<string>;
}) {
  const initiallyExpanded = BODY_AREA_TREE
    .filter((group) => parts.includes(group.part) || group.pieces.some((piece) => pieces.includes(piece)))
    .map((group) => group.part);

  const [expanded, setExpanded] = useState<string[]>(initiallyExpanded);

  const toggleExpanded = (part: string) => {
    setExpanded((current) => toggleValue(current, part));
  };

  return (
    <div className="divide-y divide-white/[0.07]">
      {BODY_AREA_TREE.map((group) => {
        const isOpen = expanded.includes(group.part);
        const childSelections = group.pieces.filter((piece) => pieces.includes(piece)).length;
        const partChecked = parts.includes(group.part);
        const partDisabled = !availableParts.has(group.part) && !partChecked;

        return (
          <div key={group.part}>
            <div className="flex items-center gap-2 py-2.5">
              <button
                type="button"
                aria-label={`Select all ${group.part}`}
                disabled={partDisabled}
                onClick={() => onTogglePart(group.part)}
                className={`shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b56d]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0e12] ${partDisabled ? 'cursor-not-allowed opacity-35' : ''}`}
              >
                <FilterBox checked={partChecked} />
              </button>

              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleExpanded(group.part)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d8b56d]/45"
              >
                <span className={`text-[12px] ${partDisabled ? 'text-[rgba(210,206,196,.42)]' : 'text-[#D2CEC4]'}`}>{group.part}</span>
                <span className="flex items-center gap-2">
                  {childSelections > 0 ? (
                    <span className="rounded-full border border-white/10 px-1.5 py-0.5 text-[9px] text-[var(--gold-warm)]">
                      {childSelections}
                    </span>
                  ) : null}
                  <ChevronDown size={12} className={`text-[var(--smoke)] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </span>
              </button>
            </div>

            {isOpen ? (
              <div className="border-t border-white/[0.06] py-2 pl-7">
                <CheckboxList values={group.pieces} selected={pieces} onToggle={onTogglePiece} available={availablePieces} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

type FilterPanelProps = {
  inCollection: boolean;
  filters: ShopFilters;
  setSearch: (value: string) => void;
  setAudience: (value: string[]) => void;
  setPart: (value: string[]) => void;
  setPiece: (value: string[]) => void;
  setPriceMin: (value: number) => void;
  setPriceMax: (value: number) => void;
  setColor: (value: string[]) => void;
  setColorMode: (value: 'photo' | 'available') => void;
  setEvent: (value: string[]) => void;
  setPerformance: (value: string[]) => void;
  setDance: (value: string[]) => void;
  setStyle: (value: string[]) => void;
  setPersona: (value: string[]) => void;
  setMaterial: (value: string[]) => void;
  setEffect: (value: string[]) => void;
  clear: () => void;
  activeCount: number;
  defaultOpenFilterSections?: string[];
  availability: {
    audience: Set<string>;
    parts: Set<string>;
    pieces: Set<string>;
    events: Set<string>;
    performance: Set<string>;
    dance: Set<string>;
    styles: Set<string>;
    personas: Set<string>;
    materials: Set<string>;
    effects: Set<string>;
  };
};

function CatalogFilterPanel({
  inCollection,
  filters,
  setSearch,
  setAudience,
  setPart,
  setPiece,
  setPriceMin,
  setPriceMax,
  setColor,
  setColorMode,
  setEvent,
  setPerformance,
  setDance,
  setStyle,
  setPersona,
  setMaterial,
  setEffect,
  clear,
  activeCount,
  defaultOpenFilterSections = [],
  availability,
}: FilterPanelProps) {
  const toggleAudience = (value: string) => setAudience(toggleValue(filters.audience, value));
  const togglePart = (value: string) => setPart(toggleValue(filters.part, value));
  const togglePiece = (value: string) => setPiece(toggleValue(filters.piece, value));
  const toggleEvent = (value: string) => setEvent(toggleValue(filters.event, value));
  const togglePerformance = (value: string) => setPerformance(toggleValue(filters.performance, value));
  const toggleDance = (value: string) => setDance(toggleValue(filters.dance, value));
  const toggleStyle = (value: string) => setStyle(toggleValue(filters.style, value));
  const togglePersona = (value: string) => setPersona(toggleValue(filters.persona, value));
  const toggleMaterial = (value: string) => setMaterial(toggleValue(filters.material, value));
  const toggleEffect = (value: string) => setEffect(toggleValue(filters.effect, value));

  return (
    <div className="space-y-4">
      <div>
        <div className="eyebrow text-[10.5px] mb-2">Search</div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--smoke)]" />
          <input
            value={filters.search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={inCollection ? "Search this collection…" : "Search TheFEYA…"}
            className="w-full h-9 rounded-md bg-[rgba(255,255,255,0.03)] border border-[rgba(216,214,211,0.18)] text-bone pl-9 pr-3 text-[12.5px] focus:outline-none focus:border-white"
          />
        </div>
      </div>

      <FilterSection title="Audience" activeCount={filters.audience.length} defaultOpen>
        <CheckboxList values={AUDIENCES} selected={filters.audience} onToggle={toggleAudience} available={availability.audience} />
      </FilterSection>

      <FilterSection title="Body Area" activeCount={filters.part.length + filters.piece.length} defaultOpen>
        <BodyAreaTree
          parts={filters.part}
          pieces={filters.piece}
          onTogglePart={togglePart}
          onTogglePiece={togglePiece}
          availableParts={availability.parts}
          availablePieces={availability.pieces}
        />
      </FilterSection>

      <FilterSection
        title="Price"
        activeCount={filters.priceMin > 0 || filters.priceMax < 1000 ? 1 : 0}
        defaultOpen
      >
        <div className="relative h-7">
          <div className="absolute top-3 left-0 right-0 h-px bg-[rgba(216,214,211,0.25)]" />
          <input
            className="price-range absolute inset-x-0 top-0 w-full bg-transparent appearance-none"
            type="range"
            min="0"
            max="1000"
            value={filters.priceMin}
            onChange={(event) => setPriceMin(Math.min(Number(event.target.value), filters.priceMax - 10))}
          />
          <input
            className="price-range absolute inset-x-0 top-0 w-full bg-transparent appearance-none"
            type="range"
            min="0"
            max="1000"
            value={filters.priceMax}
            onChange={(event) => setPriceMax(Math.max(Number(event.target.value), filters.priceMin + 10))}
          />
        </div>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <input
            value={filters.priceMin}
            onChange={(event) => setPriceMin(Number(event.target.value) || 0)}
            className="min-w-0 w-full h-8 bg-white/5 border border-white/10 rounded px-2 text-xs"
          />
          <span className="text-smoke">to</span>
          <input
            value={filters.priceMax}
            onChange={(event) => setPriceMax(Number(event.target.value) || 1000)}
            className="min-w-0 w-full h-8 bg-white/5 border border-white/10 rounded px-2 text-xs"
          />
        </div>
      </FilterSection>

      <FilterSection title="Color" activeCount={filters.color.length} defaultOpen>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3">
          {COLORS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setColor(toggleValue(filters.color, value))}
              aria-label={'Filter color: ' + value}
              aria-pressed={filters.color.includes(value)}
              className="flex flex-col items-center gap-1 group"
            >
              <FeyaColorSwatch color={value} size={28} selected={filters.color.includes(value)} />
              <span className={`text-[9px] tracking-[0.12em] uppercase ${filters.color.includes(value) ? 'text-white' : 'text-[#9b988e]'}`}>
                {value}
              </span>
            </button>
          ))}
        </div>
        <label title="Also include items available to order in your selected colors, even when the photo shows a different shade."
          className="mt-3 flex cursor-pointer items-center gap-2 border-t border-white/[0.07] pt-3 text-[11px] leading-4 text-[var(--bone-dim)] hover:text-white">
          <input type="checkbox" checked={filters.colorMode === 'available'}
            onChange={(e)=>setColorMode(e.target.checked ? 'available' : 'photo')}
            className="h-3.5 w-3.5 shrink-0 rounded border border-white/30 accent-[#c9a966]"
            aria-label="Include other available colors" />
          <span>Include other available colors</span>
        </label>
      </FilterSection>

      <FilterSection title="Event" activeCount={filters.event.length} defaultOpen={defaultOpenFilterSections.includes('Event')}>
        <CheckboxList values={EVENTS} selected={filters.event} onToggle={toggleEvent} available={availability.events} />
      </FilterSection>

      <FilterSection title="Performance" activeCount={filters.performance.length + filters.dance.length} defaultOpen={defaultOpenFilterSections.includes('Performance')}>
        <CheckboxList values={PERFORMANCE} selected={filters.performance} onToggle={togglePerformance} available={availability.performance} />
        <div className="mt-1">
          <CheckboxList values={DANCE} selected={filters.dance} onToggle={toggleDance} available={availability.dance} />
        </div>
      </FilterSection>

      <FilterSection title="Style" activeCount={filters.style.length} defaultOpen={defaultOpenFilterSections.includes('Style')}>
        <CheckboxList values={STYLES} selected={filters.style} onToggle={toggleStyle} available={availability.styles} />
      </FilterSection>

      <FilterSection title="Persona" activeCount={filters.persona.length} defaultOpen={defaultOpenFilterSections.includes('Persona')}>
        <CheckboxList values={PERSONAS} selected={filters.persona} onToggle={togglePersona} available={availability.personas} />
      </FilterSection>

      <FilterSection title="Material" activeCount={filters.material.length} defaultOpen={defaultOpenFilterSections.includes('Material')}>
        <CheckboxList values={MATERIALS} selected={filters.material} onToggle={toggleMaterial} available={availability.materials} />
      </FilterSection>

      <FilterSection title="Visual Effect" activeCount={filters.effect.length} defaultOpen={defaultOpenFilterSections.includes('Visual Effect')}>
        <CheckboxList values={EFFECTS} selected={filters.effect} onToggle={toggleEffect} available={availability.effects} />
      </FilterSection>

      {activeCount > 0 ? (
        <button
          type="button"
          onClick={clear}
          className="w-full flex items-center gap-2 text-[var(--gold)] hover:text-white text-[11px] tracking-[0.22em] uppercase pt-4 border-t border-[rgba(216,214,211,0.10)]"
        >
          <X size={12} /> Clear all filters
        </button>
      ) : null}
    </div>
  );
}

function CollectionFilterLocation({catalogPath, onNavigate}: {
  catalogPath: string;
  onNavigate: (filters: ShopFilters) => void;
}) {
  const query = useSearchParams().toString();
  const previous = useRef(query);
  useEffect(() => {
    if (previous.current === query) return;
    previous.current = query;
    const params = new URLSearchParams(query);
    if (window.location.pathname !== catalogPath || new URLSearchParams(window.location.search).toString() !== query) return;
    const navigation = parseShopNavigation(Object.fromEntries(params), {collectionPath:catalogPath, ignoreUnknownParams:true});
    if (navigation?.page === 1) onNavigate(navigation.filters);
  }, [catalogPath, query, onNavigate]);
  return null;
}

function CollectionCatalogScope() {
  return (
    <div data-testid="collection-catalog-scope" className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5 border-b border-white/10 py-3 text-[13px] leading-5 text-[var(--bone-dim)]">
      <span>Filters apply to this collection.</span>
      <nav aria-label="Browse beyond this collection" className="flex flex-wrap gap-x-4">
        <Link prefetch={false} href="/shop" className="text-[var(--gold-warm)] underline decoration-white/25 underline-offset-4 hover:decoration-current">Shop all</Link>
        <Link prefetch={false} href="/collections" className="underline decoration-white/25 underline-offset-4 hover:text-white">All collections</Link>
      </nav>
    </div>
  );
}

export function ShopClient({
  products,
  error,
  navigation,
  initialNavigation,
  defaultOpenFilterSections = [],
  embedded = false,
  catalogPath = '/shop',
}: {
  products: StorefrontProduct[];
  error?: string;
  navigation?: ShopNavigation;
  initialNavigation?: ShopNavigation;
  defaultOpenFilterSections?: string[];
  embedded?: boolean;
  catalogPath?: string;
}) {
  const compactShoulder=embedded&&(catalogPath==='/collections/shoulder-armor'||catalogPath==='/collections/cyberpunk-outfits'||catalogPath==='/collections/performance-costumes'||catalogPath==='/collections/festival-outfits'||catalogPath==='/collections/bodysuits');
  const seedNavigation=navigation ?? initialNavigation;
  const initial = seedNavigation?.filters ?? defaultShopFilters();

  const [page, setPage] = useState(navigation?.page ?? 1);
  const [piece, setPiece] = useState<string[]>(initial.piece);
  const [part, setPart] = useState<string[]>(initial.part);
  const [priceMin, setPriceMin] = useState(initial.priceMin);
  const [priceMax, setPriceMax] = useState(initial.priceMax);
  const [color, setColor] = useState<string[]>(initial.color);
  const [colorMode, setColorMode] = useState<'photo' | 'available'>(initial.colorMode);
  const [event, setEvent] = useState<string[]>(initial.event);
  const [performance, setPerformance] = useState<string[]>(initial.performance);
  const [dance, setDance] = useState<string[]>(initial.dance);
  const [style, setStyle] = useState<string[]>(initial.style);
  const [persona, setPersona] = useState<string[]>(initial.persona);
  const [audience, setAudience] = useState<string[]>(initial.audience);
  const [material, setMaterial] = useState<string[]>(initial.material);
  const [effect, setEffect] = useState<string[]>(initial.effect);
  const [search, setSearch] = useState(initial.search);
  const [sort, setSort] = useState(initial.sort);
  const syncCollectionUrl = embedded && catalogPath.startsWith('/collections/');
  const syncEmbeddedUrl = syncCollectionUrl || (embedded && (catalogPath === '/events-performance' || catalogPath === '/style'));
  const [look,setLook]=useState<CollectionSavedLook|undefined>(syncCollectionUrl?initial.look:undefined);
  const [columns, setColumns] = useState<1 | 2>(2);
  useEffect(() => {
    try { setColumns(localStorage.getItem('feya.catalog.columns') === '1' ? 1 : 2); } catch { /* Storage is optional. */ }
  }, []);
  const selectColumns = (value: 1 | 2) => {
    setColumns(value);
    try { localStorage.setItem('feya.catalog.columns', String(value)); } catch { /* The selection still applies to this page. */ }
  };
  const [sortOpen, setSortOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const filterDialog = useRef<HTMLDialogElement>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileFiltersOpen || !filterDialog.current) return;
    const dialog = filterDialog.current;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onResize = () => { if (desktop.matches) setMobileFiltersOpen(false); };
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    desktop.addEventListener('change', onResize);
    return () => {
      desktop.removeEventListener('change', onResize);
      dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      filterTrigger.current?.focus({preventScroll: true});
    };
  }, [mobileFiltersOpen]);


  useEffect(() => {
    if (navigation || initialNavigation || embedded) return;
    const params = new URLSearchParams(window.location.search);

    const nextPiece = allowedParamValues(params.get('piece'), ['Full Look', ...BODY_AREA_TREE.flatMap((group) => group.pieces)]);
    const nextPart = allowedParamValues(params.get('part'), BODY_AREA_TREE.map((group) => group.part));
    const nextEvent = allowedParamValues(params.get('event'), EVENTS);
    const nextPerformance = allowedParamValues(params.get('performance'), PERFORMANCE);
    const nextDance = allowedParamValues(params.get('dance'), DANCE);
    const nextStyle = allowedParamValues(params.get('style'), STYLES);
    const nextPersona = allowedParamValues(params.get('persona'), PERSONAS);
    const nextAudience = allowedParamValues(params.get('audience'), AUDIENCES);
    const nextMaterial = allowedParamValues(params.get('material'), MATERIALS);
    const nextEffect = allowedParamValues(params.get('effect'), EFFECTS);
    const nextSearch = params.get('search')?.trim() || '';

    if (nextPiece.length) setPiece(nextPiece);
    if (nextPart.length) setPart(nextPart);
    if (nextEvent.length) setEvent(nextEvent);
    if (nextPerformance.length) setPerformance(nextPerformance);
    if (nextDance.length) setDance(nextDance);
    if (nextStyle.length) setStyle(nextStyle);
    if (nextPersona.length) setPersona(nextPersona);
    if (nextAudience.length) setAudience(nextAudience);
    if (params.get('color_mode') === 'available') setColorMode('available');
    const nextColor = allowedParamValues(params.get('color'), COLORS);
    if (nextColor.length) setColor(nextColor);
    if (nextMaterial.length) setMaterial(nextMaterial);
    if (nextEffect.length) setEffect(nextEffect);
    if (nextSearch) setSearch(nextSearch);
  }, [navigation, initialNavigation, embedded]);

  const filters = useMemo<ShopFilters>(
    () => ({
      piece,
      part,
      priceMin,
      priceMax,
      color,
      colorMode,
      event,
      performance,
      dance,
      style,
      persona,
      audience,
      material,
      effect,
      search,
      sort,
      look,
    }),
    [piece, part, priceMin, priceMax, color, colorMode, event, performance, dance, style, persona, audience, material, effect, search, sort, look],
  );

  useEffect(() => {
    if (navigation || (embedded&&!syncEmbeddedUrl) || typeof window==='undefined') return;
    const baseHref=syncEmbeddedUrl?catalogPageHref(1,filters,catalogPath):shopPageHref(1,filters);
    const target=new URL(baseHref,window.location.origin);
    const current=new URLSearchParams(window.location.search);
    for (const [key,value] of current.entries()) {
      if (isShopTrackingParam(key)) target.searchParams.append(key,value);
    }
    const hash=syncEmbeddedUrl?window.location.hash:'';
    const nextHref=target.pathname+(target.searchParams.size?'?'+target.searchParams.toString():'')+hash;
    const currentHref=window.location.pathname+window.location.search+hash;
    // Next observes native URL changes when they are made as shopper navigation.
    if (nextHref!==currentHref) window.history.replaceState(syncEmbeddedUrl ? null : window.history.state,'',nextHref);
  }, [navigation, embedded, filters, catalogPath, syncEmbeddedUrl]);

  const deferredFilters = useDeferredValue(filters);
  const filtered = useMemo(() => filterShopProducts(products, deferredFilters), [products, deferredFilters]);
  const availableModeCount = useMemo(() =>
    color.length && colorMode === 'photo'
      ? filterShopProducts(products, {...deferredFilters,colorMode:'available'}).length
      : 0, [products, deferredFilters, color.length, colorMode]);

  const availability = useMemo(() => {
    const collect = (key: keyof NonNullable<StorefrontProduct['facets']>) =>
      new Set(products.flatMap((product) => {
        const value = product.facets?.[key];
        return Array.isArray(value) ? value : [];
      }));

    return {
      audience: collect('audience'),
      parts: collect('parts'),
      pieces: availableShopPieces(collect('subtypes')),
      events: collect('events'),
      performance: collect('performance'),
      dance: collect('dance'),
      styles: collect('styles'),
      personas: collect('personas'),
      materials: collect('materials'),
      effects: collect('effects'),
    };
  }, [products]);

  const [previousFilters, setPreviousFilters] = useState(filters);
  if (previousFilters !== filters) {
    setPreviousFilters(filters);
    if (page !== 1) setPage(1);
  }

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [piece, part, priceMin, priceMax, color, colorMode, event, performance, dance, style, persona, audience, material, effect, search, sort, look]);

  const visibleProducts = navigation
    ? filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filtered.slice(0, visibleCount);

  const canLoadMore = visibleCount < filtered.length;

  const applyFilters = (next: ShopFilters) => {
    setPiece(next.piece);
    setPart(next.part);
    setPriceMin(next.priceMin);
    setPriceMax(next.priceMax);
    setColor(next.color);
    setColorMode(next.colorMode);
    setEvent(next.event);
    setPerformance(next.performance);
    setDance(next.dance);
    setStyle(next.style);
    setPersona(next.persona);
    setAudience(next.audience);
    setMaterial(next.material);
    setEffect(next.effect);
    setSearch(next.search);
    setSort(next.sort);
    setLook(next.look);
  };
  const clear = () => applyFilters(defaultShopFilters());
  const restoreCollectionFilters = (next: ShopFilters) => {
    if (catalogPageHref(1, next, catalogPath) !== catalogPageHref(1, filters, catalogPath)) applyFilters(next);
  };

  const activeCount =
    piece.length +
    part.length +
    Number(priceMin > 0 || priceMax < 1000) +
    color.length +
    event.length +
    performance.length +
    dance.length +
    style.length +
    persona.length +
    audience.length +
    material.length +
    effect.length +
    Number(Boolean(search)) + Number(Boolean(look));

  const panelProps: FilterPanelProps = {
    inCollection: syncCollectionUrl,
    filters,
    setSearch,
    setAudience,
    setPart,
    setPiece,
    setPriceMin,
    setPriceMax,
    setColor,
    setColorMode,
    setEvent,
    setPerformance,
    setDance,
    setStyle,
    setPersona,
    setMaterial,
    setEffect,
    clear,
    activeCount,
    defaultOpenFilterSections,
    availability,
  };

  const activeChips = [
    ...(look?[{key:'look:'+look,label:savedLookLabel(look),remove:()=>setLook(undefined)}]:[]),
    ...audience.map((value) => ({ key: `audience:${value}`, label: value, remove: () => setAudience((current) => current.filter((item) => item !== value)) })),
    ...part.map((value) => ({ key: `part:${value}`, label: value, remove: () => setPart((current) => current.filter((item) => item !== value)) })),
    ...piece.map((value) => ({ key: `piece:${value}`, label: value, remove: () => setPiece((current) => current.filter((item) => item !== value)) })),
    ...(priceMin > 0 || priceMax < 1000 ? [{ key: 'price', label: `€${priceMin}–€${priceMax}`, remove: () => { setPriceMin(0); setPriceMax(1000); } }] : []),
    ...color.map((value) => ({ key: `color:${value}`, label: value, remove: () => setColor((current) => current.filter((item) => item !== value)) })),
    ...event.map((value) => ({ key: `event:${value}`, label: value, remove: () => setEvent((current) => current.filter((item) => item !== value)) })),
    ...performance.map((value) => ({ key: `performance:${value}`, label: value, remove: () => setPerformance((current) => current.filter((item) => item !== value)) })),
    ...dance.map((value) => ({ key: `dance:${value}`, label: value, remove: () => setDance((current) => current.filter((item) => item !== value)) })),
    ...style.map((value) => ({ key: `style:${value}`, label: value, remove: () => setStyle((current) => current.filter((item) => item !== value)) })),
    ...persona.map((value) => ({ key: `persona:${value}`, label: value, remove: () => setPersona((current) => current.filter((item) => item !== value)) })),
    ...material.map((value) => ({ key: `material:${value}`, label: value, remove: () => setMaterial((current) => current.filter((item) => item !== value)) })),
    ...effect.map((value) => ({ key: `effect:${value}`, label: value, remove: () => setEffect((current) => current.filter((item) => item !== value)) })),
    ...(search ? [{ key: 'search', label: `Search: ${search}`, remove: () => setSearch('') }] : []),
  ];

  return (
    <div data-testid="shop-page" className={`visual-commerce-shell relative ${embedded ? 'visual-commerce-embedded pt-0' : 'pt-24 lg:pt-28'}`}>
      {syncEmbeddedUrl && !navigation && (
        <Suspense fallback={null}><CollectionFilterLocation catalogPath={catalogPath} onNavigate={restoreCollectionFilters}/></Suspense>
      )}
      {!embedded && activeChips.length ? <section data-testid="shop-filtered-hero" className="container-feya border-b border-white/[0.08] py-5 lg:py-7">
        <div className="mb-2 text-[10px] uppercase tracking-[0.18em] text-[#aaa2a0]">TheFEYA catalog · filtered</div>
        <h1 className="visual-display text-[clamp(34px,4vw,56px)] font-medium leading-[.95] tracking-[-.04em] text-[#f7f3ec]">
          {activeChips.length === 1 ? activeChips[0].label : `${activeChips[0].label} + ${activeChips.length - 1} more`}
        </h1>
        <p className="mt-2 text-[14px] leading-6 text-[#aaa2a0]">{filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'} from the full catalog, made to order.</p>
      </section> : null}
      {!embedded && !activeChips.length ? <section data-catalog-intro className="container-feya border-b border-white/[0.08]">
        <div className="catalog-kicker">TheFEYA catalog</div>
        <h1 className="visual-display font-medium text-[#f7f3ec]">Find your piece</h1>
        <div className="catalog-intro-actions">
          <p>Filter by audience, style or piece.</p>
        </div>
      </section> : null}

      {syncCollectionUrl && <CollectionCatalogScope/>}
      <section data-catalog-grid-section className={`${embedded ? '' : 'container-feya'} grid grid-cols-12 gap-7 lg:gap-10 ${compactShoulder ? 'pt-2 pb-2' : activeChips.length && !embedded ? 'pt-6 pb-10' : 'py-10'}`}>
        <aside className="hidden lg:block col-span-3 xl:col-span-2 pr-1" data-testid="filter-sidebar">
          <CatalogFilterPanel {...panelProps} />
        </aside>

        <main className="col-span-12 lg:col-span-9 xl:col-span-10">
          <div className="catalog-toolbar">
            <div className="catalog-toolbar-selection">
              <Link href="/collections" prefetch={false} aria-label="Explore curated collections" className="catalog-collections-link">
                Explore collections <ArrowUpRight size={14} aria-hidden="true"/>
              </Link>
              {activeChips.length ? (
                <>
                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.remove}
                      aria-label={`Remove filter ${chip.label}`}
                      className="inline-flex min-h-8 items-center gap-2 rounded-full border border-white/[0.12] bg-[#17171e] px-3 text-[10px] uppercase tracking-[.12em] text-[#d9d2c8] transition-colors hover:border-[#d8b56d] hover:text-white"
                    >
                      {chip.label}<X size={10} />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clear}
                    className="min-h-8 px-2 text-[10px] uppercase tracking-[.12em] text-[#e7cf96] hover:text-white"
                  >
                    Clear all
                  </button>
                </>
              ) : null}
            </div>
            <div className="catalog-result-count eyebrow-dim">Showing {visibleProducts.length} of {filtered.length} pieces</div>
            <div className="catalog-toolbar-controls">
              <button
                type="button"
                ref={filterTrigger}
                aria-haspopup="dialog"
                onClick={() => setMobileFiltersOpen(true)}
                className="chip flex items-center gap-2 lg:hidden"
              >
                <SlidersHorizontal size={13} /> Filters{activeCount ? ` · ${activeCount}` : ''}
              </button>

              <div data-catalog-sort className="relative shrink-0">
                <button aria-expanded={sortOpen} onClick={() => setSortOpen((value) => !value)} className="chip flex items-center gap-2">
                  <SlidersHorizontal size={13} /> {sort}
                </button>
                {sortOpen ? (
                  <div className="absolute right-0 top-full mt-2 w-[278px] rounded-xl border border-[rgba(216,214,211,.22)] bg-[rgba(5,5,8,.96)] p-2 z-[100] shadow-[0_28px_80px_rgba(0,0,0,.75)] backdrop-blur-xl flex flex-col gap-1 overflow-hidden">
                    {SORTS.map((value) => (
                      <button
                        key={value}
                        onClick={() => {
                          setSort(value);
                          setSortOpen(false);
                        }}
                        className={`block w-full text-left px-4 py-2.5 rounded-lg text-[10px] tracking-[0.20em] uppercase transition-all ${
                          sort === value
                            ? 'text-[var(--gold-warm)] bg-[rgba(212,178,106,.12)]'
                            : 'text-[var(--bone-dim)] hover:text-white hover:bg-white/8'
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="catalog-layout" role="group" aria-label="Catalog layout">
                <button type="button" aria-label="Two products per row" aria-pressed={columns === 2} onClick={() => selectColumns(2)}><Columns2 size={16} aria-hidden="true"/></button>
                <button type="button" aria-label="One product per row" aria-pressed={columns === 1} onClick={() => selectColumns(1)}><Square size={15} aria-hidden="true"/></button>
              </div>
            </div>
          </div>

          {color.length>0 ? <div role="status" className="mb-5 flex items-start gap-2.5 border-l-2 border-[#bfa26f]/60 bg-white/[0.025] px-3 py-2.5 text-[11px] leading-relaxed text-[var(--bone-dim)]">
            <Info size={14} className="mt-0.5 shrink-0 text-[#d6b56c]" />
            {colorMode==='photo'
              ? <p>Results match the colors in each listing’s main preview. For multi-color looks, select all shown colors. Tick “Include other available colors” for additional variants.</p>
              : <p>Available to order in <span className="text-[#e6d5b0]">{color.join(' or ')}</span>. Some photos show another shade; choose the color inside the product.</p>}
          </div> : null}
          {error && products.length === 0 ? <div className="glass rounded-xl p-6 text-bone-dim">{error}</div> : null}
          {products.length > 0 && filtered.length === 0 ? <div className="glass rounded-xl p-6 text-bone-dim">
            <p>No products match these filters.</p>
            {availableModeCount>0 ? <button type="button" onClick={()=>setColorMode('available')}
              className="mt-3 text-[12px] text-[#e2c482] underline underline-offset-4 hover:text-white">
              Show {availableModeCount} designs available to order in {color.join(' or ')} →
            </button> : null}
          </div> : null}

          <div data-product-grid data-columns={columns} className="grid grid-cols-2 gap-x-2.5 gap-y-4 sm:gap-x-4 sm:gap-y-8 md:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map((product, index) => <ProductCard key={product.canonical_product_id} product={product} index={index} oneColumn={columns === 1} matchingColors={filters.colorMode === 'available' ? filters.color : []} />)}
          </div>

          {navigation ? (
            <ShopPagination page={page} count={filtered.length} filters={filters} basePath={catalogPath} />
          ) : canLoadMore ? (
            <div className={`flex justify-center ${compactShoulder ? "pt-5" : "pt-10"}`} data-testid="collection-load-more">
              {embedded && !syncCollectionUrl ? (
                <button onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))} className="btn-ghost">
                  Show 20 more
                </button>
              ) : (
                // Keep zero-network load-more for shoppers. The real next-page href
                // preserves either Shop or the governed collection membership.
                <a
                  href={catalogPageHref(Math.floor(visibleCount / PAGE_SIZE) + 1, filters, catalogPath)}
                  onClick={(event) => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length));
                  }}
                  className="btn-ghost"
                  style={compactShoulder?{padding:"10px 20px",fontSize:"11px",letterSpacing:".16em"}:undefined}
                >
                  Show 20 more
                </a>
              )}
            </div>
          ) : null}
        </main>
      </section>

      {mobileFiltersOpen ? (
        <dialog ref={filterDialog} aria-label="Catalog filters"
          onCancel={event => {event.preventDefault(); setMobileFiltersOpen(false);}}
          onClick={event => {if (event.target === event.currentTarget) setMobileFiltersOpen(false);}}
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 text-inherit backdrop:bg-black/70 lg:hidden">
          <div className="ml-auto flex h-full w-full flex-col bg-[#0c0c10] px-[max(1.25rem,env(safe-area-inset-left),env(safe-area-inset-right))] pt-[max(.75rem,env(safe-area-inset-top))] sm:max-w-[26rem] sm:border-l sm:border-white/10">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="eyebrow-gold">Filters</div>
                <div aria-live="polite" className="mt-1 text-[12px] text-[var(--bone-dim)]">{filtered.length} matching pieces</div>
              </div>
              <button type="button" aria-label="Close filters" autoFocus onClick={() => setMobileFiltersOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white">
                <X size={17} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4">
              {syncCollectionUrl && <div className="mb-4"><CollectionCatalogScope/></div>}
              <CatalogFilterPanel {...panelProps} />
            </div>
            <div className="shrink-0 border-t border-white/10 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="btn-chrome w-full justify-center">
                View {filtered.length} pieces
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
