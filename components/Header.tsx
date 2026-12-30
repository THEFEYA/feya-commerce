'use client';

import {publicProductPath} from '@/lib/productPublicPath';
import Image from 'next/image';
import Link from 'next/link';
import {AboutNavigationLink} from './AboutNavigationLink';
import { usePathname, useRouter } from 'next/navigation';
import { Search, ShoppingBag, User, Menu, ArrowUpRight, ChevronDown, Dna, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FeyaButterfly, FeyaMark } from '@/components/FeyaMark';
import branches from './NavigationBranch.module.css';
import {
  enabledNavigationGroups,
  navigationPanel,
  publicPrimaryNavigation,
  type StorefrontNavigationItem,
} from '@/config/storefrontNavigation';
import {
  DEFAULT_EVENTS_PERFORMANCE_MEGA_PREVIEW,
  DEFAULT_SHOP_MEGA_PREVIEW,
  DEFAULT_STYLE_MEGA_PREVIEW,
  EVENTS_PERFORMANCE_MEGA_PREVIEWS,
  SHOP_MEGA_PREVIEWS,
  STYLE_MEGA_PREVIEWS,
} from '@/config/megaMenuPresentation';

function navIsActive(pathname: string, href: string, code: string) {
  if (href === '/') return pathname === '/';
  if (code === 'shop') return pathname === '/shop' || pathname.startsWith('/shop/');
  if (href.includes('#')) return false;
  return pathname === href;
}

function MegaLeaf({
  item,
  onNavigate,
  onMobileNavigate,
  onPreview,
  nested = false,
}: {
  item: StorefrontNavigationItem;
  onNavigate?: () => void;
  onMobileNavigate?: (href: string) => void;
  onPreview?: (label: string) => void;
  nested?: boolean;
}) {
  if (!item.enabled) return null;

  const rowClass = `group flex min-h-11 lg:min-h-0 items-center justify-between border-b border-white/[0.07] py-2.5 text-[12px] tracking-[0.11em] uppercase transition-colors ${nested ? branches.link : ''}`;

  return (
    <div className={nested ? branches.node : undefined}>
      {item.href ? (
        <Link
          href={item.href}
          onClick={onNavigate}
          scroll={onMobileNavigate && !item.href.includes('#') ? false : undefined}
          onNavigate={onMobileNavigate ? () => onMobileNavigate(item.href!) : undefined}
          onMouseEnter={() => onPreview?.(item.label)}
          onFocus={() => onPreview?.(item.label)}
          className={`${rowClass} text-[#C8C2B5] hover:text-white`}
        >
          <span>{item.label}</span>
          <ArrowUpRight size={10} className="opacity-35 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
        </Link>
      ) : (
        <div aria-disabled="true" className={`${rowClass} cursor-default text-[rgba(200,194,181,.42)]`}>
          <span>{item.label}</span>
        </div>
      )}
      {item.children?.length ? (
        <div>
          {item.children.filter((child) => child.enabled).map((child) => (
            <MegaLeaf key={child.code} item={child} onNavigate={onNavigate} onMobileNavigate={onMobileNavigate} onPreview={onPreview} nested />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Header({ coutureLogo = false }: { coutureLogo?: boolean } = {}) {
  const pathname = usePathname();
  // Scoped owner review: use the existing approved brand asset, not a redrawn mark.
  // Owner 2026-12-02 13:04: the approved gold logo and compact header are the default on every collection page.
  const compactShoulder=pathname==='/collections/shoulder-armor'||pathname==='/collections/cyberpunk-outfits'||pathname.startsWith('/collections/');
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [count, setCount] = useState(0);
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileSection, setOpenMobileSection] = useState<string | null>(null);
  const [menuPreviewLabel, setMenuPreviewLabel] = useState(DEFAULT_SHOP_MEGA_PREVIEW);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const disclosureRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const mobileDialogRef = useRef<HTMLDivElement | null>(null);
  const mobileOpenedWithKeyboard = useRef(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    const readBag = () => setCount(Number(window.localStorage.getItem('feya_visual_bag') || '0'));
    onScroll();
    readBag();
    window.addEventListener('scroll', onScroll, { passive: true });
    const timer = window.setInterval(readBag, 700);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setOpenPanel(null);
    setSearchOpen(false);
    cancelScheduledClose();
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const frame = window.requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (mobileOpen) {
        setMobileOpen(false);
        window.requestAnimationFrame(() => mobileMenuButtonRef.current?.focus());
        return;
      }
      if (openPanel) {
        const disclosure = disclosureRefs.current[openPanel];
        setOpenPanel(null);
        window.requestAnimationFrame(() => disclosure?.focus());
        return;
      }
      setSearchOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, openPanel]);

  useEffect(() => {
    if (!mobileOpen) return;
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    const focusable = () => [...dialog.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled])')]
      .filter((element) => element.offsetParent !== null);
    // Touch/pointer opening must not paint an unsolicited browser focus ring on Shop.
    // Keyboard opening still lands on the first actionable link.
    const frame = window.requestAnimationFrame(() => {
      if (mobileOpenedWithKeyboard.current) focusable()[0]?.focus({preventScroll:true});
      else dialog.focus({preventScroll:true});
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      dialog.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const primaryNavigation = useMemo(() => publicPrimaryNavigation(), []);

  const navigateFromMobile = (href: string) => {
    setMobileOpen(false);
    // Avoid the automatic scroll-to-first-content aligning a new heading
    // underneath the fixed header. Preserve native hash navigation.
    if (!href.includes('#')) window.scrollTo({top:0,behavior:'instant'});
  };

  const cancelScheduledClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const cancelScheduledOpen = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };

  const defaultPreviewForPanel = (panelCode: string) =>
    panelCode === 'shop'
      ? DEFAULT_SHOP_MEGA_PREVIEW
      : panelCode === 'events_performance'
        ? DEFAULT_EVENTS_PERFORMANCE_MEGA_PREVIEW
        : DEFAULT_STYLE_MEGA_PREVIEW;

  const openNavigationPanel = (panelCode: string) => {
    cancelScheduledClose();
    cancelScheduledOpen();
    setSearchOpen(false);
    setOpenPanel(panelCode);
    setMenuPreviewLabel(defaultPreviewForPanel(panelCode));
  };

  const schedulePanelOpen = (panelCode: string) => {
    cancelScheduledOpen();
    cancelScheduledClose();
    const delay = openPanel && openPanel !== panelCode ? 80 : 320;
    openTimerRef.current = setTimeout(() => openNavigationPanel(panelCode), delay);
  };

  const schedulePanelClose = () => {
    cancelScheduledOpen();
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => setOpenPanel(null), 300);
  };

  const panelFocusables = (panelCode: string) => {
    const panel=document.getElementById(`nav-panel-${panelCode}`);
    if(!panel)return [];
    return [...panel.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')]
      .filter((element)=>element.offsetParent!==null);
  };

  const focusNextTopLevelLink = (panelCode: string) => {
    const currentIndex=primaryNavigation.findIndex((item)=>'panel' in item && String(item.panel||'')===panelCode);
    const next=primaryNavigation[currentIndex+1];
    if(next)document.getElementById(`primary-nav-link-${next.code}`)?.focus();
  };

  const handlePanelTab = (event: React.KeyboardEvent<HTMLDivElement>, panelCode: string) => {
    if(event.key!=='Tab')return;
    const items=panelFocusables(panelCode);
    if(!items.length)return;
    const first=items[0];
    const last=items[items.length-1];
    if(event.shiftKey&&document.activeElement===first){
      event.preventDefault();
      disclosureRefs.current[panelCode]?.focus();
    }else if(!event.shiftKey&&document.activeElement===last){
      event.preventDefault();
      setOpenPanel(null);
      focusNextTopLevelLink(panelCode);
    }
  };

  return (
    <header
      data-testid="site-header"
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
        scrolled ? 'backdrop-blur-xl bg-[rgba(7,7,10,0.78)] border-b border-[rgba(216,214,211,0.18)]' : 'bg-transparent'
      }`}
      onMouseEnter={cancelScheduledClose}
      onMouseLeave={schedulePanelClose}
      onFocusCapture={() => {
        cancelScheduledOpen();
        cancelScheduledClose();
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpenPanel(null);
      }}
    >
      {!compactShoulder?<div data-header-announcement className={`overflow-hidden transition-all duration-500 ${scrolled ? 'max-h-0 opacity-0' : 'max-h-10 opacity-100'}`}>
        <div className="bg-gradient-to-r from-transparent via-[rgba(212,178,106,0.10)] to-transparent text-center py-2 text-[10px] tracking-[0.32em] uppercase text-silver">
          Express DHL · Worldwide shipping · Made to order in our atelier
        </div>
      </div>:null}

      <div className="container-feya flex items-center justify-between py-3 lg:py-3.5">
        <Link href="/" aria-label="TheFEYA home" data-testid="logo-link" className="flex items-center gap-2.5 group">
          {(coutureLogo || compactShoulder)?<Image src="/thefeya-approved-logo-transparent.webp" alt="TheFEYA" width={144} height={48} className="h-8 w-auto object-contain sm:h-9" unoptimized priority/>:<>
            <FeyaButterfly width={30} className="hidden sm:block opacity-90 transition-transform duration-500 group-hover:scale-[1.05]" />
            <FeyaMark variant="chrome" width={78} className="transition-transform duration-500 group-hover:scale-[1.03]" />
          </>}
        </Link>

        <nav aria-label="Main" className="hidden lg:block" data-testid="primary-nav">
          <ul className={branches.primary}>
            {primaryNavigation.map((item) => {
              const active = navIsActive(pathname, item.href, item.code);
              const NavLink = item.href === '/about' ? AboutNavigationLink : Link;
              const hasPanel = 'panel' in item && Boolean(item.panel);
              const panelCode = hasPanel ? String(item.panel) : '';
              const expanded = hasPanel && openPanel === panelCode;
              return (
                <li key={item.code} className="flex items-center">
                  <NavLink
                    id={`primary-nav-link-${item.code}`}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onMouseEnter={() => {
                      if (hasPanel) schedulePanelOpen(panelCode);
                      else {
                        cancelScheduledOpen();
                        setOpenPanel(null);
                      }
                    }}
                    onMouseLeave={() => {
                      if (hasPanel) schedulePanelClose();
                    }}
                    className={`${branches.primaryLink} relative py-3 uppercase transition-colors duration-300 ${
                      active || expanded
                        ? 'text-white nav-active-glow'
                        : 'text-[#C8C2B5] hover:text-white'
                    }`}
                  >
                    <span className="feya-navigation-gold">{item.label}</span>
                  </NavLink>
                  {hasPanel ? (
                    <button
                      ref={(node) => { disclosureRefs.current[panelCode] = node; }}
                      type="button"
                      aria-label={`${item.label} submenu`}
                      aria-expanded={expanded}
                      aria-controls={`nav-panel-${panelCode}`}
                      onClick={() => expanded ? setOpenPanel(null) : openNavigationPanel(panelCode)}
                      onKeyDown={(event) => {
                        if(event.key==='Tab'&&!event.shiftKey&&expanded){
                          const first=panelFocusables(panelCode)[0];
                          if(first){
                            event.preventDefault();
                            first.focus();
                          }
                        }
                      }}
                      className={branches.disclosure}
                    >
                      <ChevronDown size={12} className={`transition-transform ${expanded ? 'rotate-180' : ''}`}/>
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <button
            aria-label={searchOpen ? 'Close search' : 'Search'}
            aria-expanded={searchOpen}
            onClick={() => {
              setOpenPanel(null);
              setMobileOpen(false);
              setSearchOpen((value) => !value);
            }}
            className="flex w-11 h-11 sm:w-9 sm:h-9 items-center justify-center rounded-full border border-transparent text-[#C8C2B5] hover:text-white hover:border-[rgba(216,214,211,0.4)] transition-all"
          >
            {searchOpen ? <X size={15} strokeWidth={1.4} /> : <Search size={15} strokeWidth={1.4} />}
          </button>
          <Link href="/account" aria-label="Account" className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full border border-transparent text-[#C8C2B5] hover:text-white hover:border-[rgba(216,214,211,0.4)] transition-all">
            <User size={15} strokeWidth={1.4} />
          </Link>
          <Link href="/cart" aria-label="Bag" className={`relative flex items-center gap-2 px-3.5 h-11 sm:h-9 rounded-full border transition-all ${
            count > 0
              ? 'border-[var(--gold)] text-white bg-[rgba(212,178,106,0.10)]'
              : 'border-[rgba(216,214,211,0.4)] text-white'
          }`}>
            <ShoppingBag size={14} strokeWidth={1.4} />
            <span className="text-[10.5px] tracking-[0.22em] uppercase hidden md:inline">Bag</span>
            <span className="text-[10px] text-silver">·</span>
            <span className={`text-[11px] tabular-nums font-semibold ${count > 0 ? 'text-[var(--gold-warm)]' : ''}`}>{count}</span>
          </Link>
          <button
            ref={mobileMenuButtonRef}
            aria-label={mobileOpen ? 'Close menu' : 'Menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-site-navigation"
            onClick={(event) => {
              if (!mobileOpen) mobileOpenedWithKeyboard.current = event.detail === 0;
              setMobileOpen((value) => !value);
            }}
            className="lg:hidden w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center rounded-full border border-[rgba(216,214,211,0.18)] text-white"
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div className="absolute left-0 right-0 top-full border-y border-white/[0.10] bg-[rgba(8,8,10,.985)] shadow-[0_28px_80px_rgba(0,0,0,.68)] backdrop-blur-xl">
          <form
            role="search"
            className="container-feya flex items-center gap-3 py-5"
            onSubmit={(event) => {
              event.preventDefault();
              const value = searchQuery.trim();
              setSearchOpen(false);
              router.push(value ? `/shop?search=${encodeURIComponent(value)}` : '/shop');
            }}
          >
            <Search size={18} strokeWidth={1.3} className="shrink-0 text-[#aaa2a0]" />
            <input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search TheFEYA products"
              placeholder="Search products, looks and pieces…"
              className="min-w-0 flex-1 bg-transparent text-[18px] text-[#f4f1ea] outline-none placeholder:text-[rgba(170,162,160,.48)]"
            />
            <button type="submit" className="visual-primary-cta !min-h-10 !px-5">Search</button>
          </form>
        </div>
      ) : null}

      {primaryNavigation.map((parentItem) => {
        if (!('panel' in parentItem) || !parentItem.panel) return null;
        const panelCode = String(parentItem.panel);
        const panel = navigationPanel(panelCode);
        const groups = enabledNavigationGroups(panelCode);
        if (!panel || !groups.length) return null;
        const shopColumns = [['shop_all', 'shop_for'], ['full_body', 'upper_body', 'lower_body'], ['arms', 'legs']];
        const columns = panelCode === 'shop' ? [
          ...shopColumns.map(codes => groups.filter(group => codes.includes(group.code))),
          groups.filter(group => !shopColumns.some(codes => codes.includes(group.code))),
        ].filter(column => column.length) : groups.map(group => [group]);
        const previewMap =
          panelCode === 'shop'
            ? SHOP_MEGA_PREVIEWS
            : panelCode === 'events_performance'
              ? EVENTS_PERFORMANCE_MEGA_PREVIEWS
              : STYLE_MEGA_PREVIEWS;
        const defaultPreviewLabel = defaultPreviewForPanel(panelCode);
        const activePreviewLabel = openPanel === panelCode ? menuPreviewLabel : defaultPreviewLabel;
        const menuPreview = previewMap[activePreviewLabel] || previewMap[defaultPreviewLabel];
        const expanded = openPanel === panelCode;

        return (
          <div
            key={panelCode}
            id={`nav-panel-${panelCode}`}
            aria-hidden={!expanded}
            onMouseEnter={() => {
              cancelScheduledClose();
              cancelScheduledOpen();
              if (!expanded) openNavigationPanel(panelCode);
            }}
            onMouseLeave={schedulePanelClose}
            onKeyDown={(event) => handlePanelTab(event,panelCode)}
            className={`${expanded ? 'hidden lg:block' : 'hidden'} absolute left-0 right-0 top-full max-h-[calc(100vh-7rem)] overflow-y-auto border-y border-[rgba(216,214,211,0.14)] bg-[linear-gradient(180deg,rgba(13,13,18,0.995),rgba(7,7,10,0.995))] backdrop-blur-2xl shadow-[0_35px_90px_rgba(0,0,0,0.82)]`}
          >
            <div className="container-feya py-7">
              <div className="flex items-center justify-between gap-6 border-b border-white/10 pb-4">
                <div>
                  <div className={`${branches.heading} feya-navigation-gold mb-1`}>{panel.code === 'shop' ? <><Dna size={19} strokeWidth={1.35} aria-hidden="true"/> Product DNA</> : panel.code === 'style' ? 'Find your look' : panel.label}</div>
                  <p className="text-[13px] leading-5 text-[var(--bone-dim)]">
                    {panel.code === 'shop' ? 'Choose a product family.' : panel.code === 'events_performance' ? 'Choose an event or performance path.' : 'Choose a style or persona.'}
                  </p>
                </div>
                {panel.code !== 'shop' && <Link
                  href={parentItem.href}
                  onClick={() => setOpenPanel(null)}
                  className="text-[10px] uppercase tracking-[0.24em] text-[var(--gold-warm)] hover:text-white transition-colors"
                >
                  {panel.code === 'style' ? 'View all styles' : 'View all events & performance'} <ArrowUpRight size={11} className="inline-block ml-1" />
                </Link>}
              </div>

              <div className="mt-5 grid grid-cols-[minmax(0,1fr)_minmax(280px,.34fr)] gap-8">
                <div className={`grid min-w-0 gap-x-8 gap-y-8 ${
                  panel.code === 'shop'
                    ? 'grid-cols-4'
                    : panel.code === 'events_performance'
                      ? 'grid-cols-3'
                      : 'grid-cols-2'
                }`}>
                  {columns.map(column => <div key={column[0].code} className={branches.column}>
                    {column.map(group => (
                    <section
                      key={group.code}
                      className="min-w-0"
                      onMouseEnter={() => {
                        if (previewMap[group.label]) setMenuPreviewLabel(group.label);
                      }}
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
                        {group.href && group.code !== 'shop_all' ? (
                          <Link
                            href={group.href}
                            onFocus={() => {
                              if (previewMap[group.label]) setMenuPreviewLabel(group.label);
                            }}
                            onClick={() => setOpenPanel(null)}
                            className={`${branches.heading} feya-navigation-gold`}
                          >
                            {group.code === 'performance_roles' ? 'Stage & Performance' : group.label}
                          </Link>
                        ) : (
                          <div className={`${branches.heading} feya-navigation-gold`}>{group.code === 'shop_all' ? 'Catalog' : group.label}</div>
                        )}
                        {group.href && group.code !== 'shop_all' ? <ArrowUpRight size={10} className="text-[var(--gold-warm)] opacity-60" /> : null}
                      </div>
                      <div className={panel.code === 'shop' ? branches.family : 'mt-1'}>
                        {group.items.filter((item) => item.enabled && (group.code !== 'performance_roles' || item.href !== group.href)).map((item) => (
                          <MegaLeaf
                            key={item.code}
                            item={item}
                            onNavigate={() => setOpenPanel(null)}
                            onPreview={(label) => {
                              if (previewMap[label]) setMenuPreviewLabel(label);
                            }}
                          />
                        ))}
                      </div>
                    </section>))}
                  </div>)}
                </div>

                {menuPreview ? (
                  <aside className="sticky top-0 h-[390px] overflow-hidden rounded-[14px] border border-[rgba(216,181,109,.09)] bg-[#111117]">
                    <Image
                      key={`${panel.code}:${menuPreview.label}`}
                      src={menuPreview.imageUrl}
                      alt={`${menuPreview.label} visual preview`}
                      fill
                      sizes="(max-width: 1280px) 30vw, 360px"
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover animate-[feyaPreviewFade_.28s_ease_both]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/62 via-black/10 to-transparent" />
                    <div className="visual-tile-label-band visual-mega-preview-band absolute inset-x-0 bottom-0 px-5 py-4">
                      <div className="text-[9px] uppercase tracking-[.18em] text-[#e7cf96]">
                        {menuPreview.collectionHref ? 'Collection preview' : panel.code === 'style' ? menuPreview.axis : panel.code === 'shop' ? 'Product preview' : 'Look preview'}
                      </div>
                      <div className="font-tall mt-1.5 text-[28px] leading-none text-[#f7f3ec]">{menuPreview.label}</div>
                      <Link
                        href={menuPreview.collectionHref || publicProductPath(menuPreview.productSlug)}
                        onClick={() => setOpenPanel(null)}
                        className="mt-3 inline-flex items-center gap-2 text-[10px] uppercase tracking-[.14em] text-[#d9d2c8] hover:text-white"
                      >
                        {menuPreview.collectionHref ? 'Explore collections' : 'Preview piece'} <ArrowUpRight size={11} />
                      </Link>
                    </div>
                  </aside>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}

      <div
        id="mobile-site-navigation"
        ref={mobileDialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        aria-hidden={!mobileOpen}
        className={`${branches.mobileDialog} ${mobileOpen ? 'lg:hidden' : 'hidden'} absolute left-0 right-0 top-full max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain border-y border-[rgba(216,214,211,0.14)] bg-[rgba(7,7,10,0.99)] backdrop-blur-2xl shadow-[0_35px_90px_rgba(0,0,0,0.72)]`}
      >
        <div className="container-feya pt-1 pb-[max(.75rem,env(safe-area-inset-bottom))]">
          {primaryNavigation.map((item) => {
            const hasPanel = 'panel' in item && Boolean(item.panel);
            if (!hasPanel) {
              const NavLink = item.href === '/about' ? AboutNavigationLink : Link;
              return (
                <NavLink key={item.code} href={item.href} scroll={!item.href.includes('#') ? false : undefined} onNavigate={() => navigateFromMobile(item.href)} className="flex min-h-11 items-center border-b border-white/10 py-2 text-[12px] uppercase tracking-[0.24em] text-[#D8D6D3]">
                  <span className="feya-navigation-gold text-[14px]">{item.label}</span>
                </NavLink>
              );
            }

            const mobileGroups = enabledNavigationGroups(String(item.panel));
            const expanded = openMobileSection === item.code;
            const mobilePanelId = `mobile-panel-${item.code}`;

            return (
              <div key={item.code} className="border-b border-white/10">
                <div className={branches.mobileParent}>
                  <Link href={item.href} scroll={!item.href.includes('#') ? false : undefined} onNavigate={() => navigateFromMobile(item.href)}
                    className={branches.mobileParentLink}>
                    <span className="feya-navigation-gold">{item.label}</span>
                    <ArrowUpRight size={12} aria-hidden="true" className={branches.parentDestination}/>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Expand or collapse ${item.label}`}
                    aria-expanded={expanded}
                    aria-controls={mobilePanelId}
                    onClick={() => setOpenMobileSection(expanded ? null : item.code)}
                    className={branches.mobileDisclosure}
                  >
                    <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                <div id={mobilePanelId} className={expanded ? 'pb-1' : 'hidden'}>
                  {mobileGroups.map((group) => (
                    <div key={group.code} className="border-t border-white/[0.06] py-1">
                      {group.code === 'styles' ? null : group.code === 'shop_all' ? (
                        <div className={`${branches.heading} feya-navigation-gold min-h-11`}><Dna size={17} strokeWidth={1.35} aria-hidden="true"/> Product DNA</div>
                      ) : group.href ? (
                        <Link
                          href={group.href}
                          scroll={!group.href.includes('#') ? false : undefined}
                          onNavigate={() => navigateFromMobile(group.href!)}
                          className={`${branches.heading} feya-navigation-gold inline-flex min-h-11 items-center`}
                        >
                          {group.code === 'performance_roles' ? 'Stage & Performance' : group.label}
                        </Link>
                      ) : (
                        <div className={`${branches.heading} feya-navigation-gold`}>{group.label}</div>
                      )}
                      <div className={item.code === 'shop' ? branches.family : 'mt-2 pl-3'}>
                        {group.items.filter(child => child.enabled && child.href !== item.href && (group.code !== 'performance_roles' || child.href !== group.href)).map((child) => (
                          <MegaLeaf key={child.code} item={child} onMobileNavigate={navigateFromMobile} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
}
