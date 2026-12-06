'use client';
import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {usePathname} from 'next/navigation';
import {createPortal} from 'react-dom';
import {ChevronDown, ChevronUp} from 'lucide-react';
import styles from './CatalogScrollControl.module.css';

type Direction = 'up' | 'down';
const BATCH_SIZE = 20;
function visibleCatalog() {
  return [...document.querySelectorAll<HTMLElement>('[data-product-grid]')]
    .find(grid => grid.getClientRects().length > 0 && grid.clientWidth > 0 && grid.children.length >= BATCH_SIZE);
}

/** One shared control on public storefront routes. Long catalogues activate
 * at item 20; other long pages activate after roughly one viewport. Once
 * activated, the control remains available through the footer. */
export function CatalogScrollControl() {
  const pathname = usePathname();
  const [state, setState] = useState<{pathname:string;direction:Direction;catalog:boolean} | null>(null);
  const listRef = useRef<HTMLElement | undefined>(undefined);

  useEffect(() => {
    let reached = false;
    let previousList: HTMLElement | undefined;
    let previousQuery = window.location.search;
    let previousFirst: Element | null | undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const header = document.querySelector<HTMLElement>('header[data-testid="site-header"]');
      const height = window.innerHeight;
      const max = document.documentElement.scrollHeight - height;
      if (!header || !header.getClientRects().length || pathname.startsWith('/admin') || max < height * .8) {
        setState(null);
        return;
      }
      const list = visibleCatalog();
      const first = list?.firstElementChild;
      if (list !== previousList || first !== previousFirst || previousQuery !== window.location.search) {
        reached = false;
        previousList = list;
        previousFirst = first;
        previousQuery = window.location.search;
      }
      listRef.current = list;
      const threshold = list?.children[BATCH_SIZE - 1];
      if (threshold ? threshold.getBoundingClientRect().top <= height * .9 : window.scrollY >= height * .8) reached = true;
      const direction: Direction = window.scrollY <= Math.min(height * .25, 160) ? 'down' : 'up';
      setState(old => !reached ? null : old?.pathname === pathname && old.direction === direction && old.catalog === Boolean(list)
        ? old : {pathname,direction,catalog:Boolean(list)});
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    schedule();
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    return () => {
      listRef.current = undefined;
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  function jump(event: MouseEvent<HTMLButtonElement>) {
    if (!state || state.pathname !== pathname) return;
    const up = state.direction === 'up';
    const last = listRef.current?.lastElementChild as HTMLElement | null | undefined;
    const target = up ? document.querySelector<HTMLElement>('main h1, h1') : last?.querySelector<HTMLElement>('a[href]') ?? last ?? document.querySelector<HTMLElement>('footer');
    if (event.detail === 0 && target) {
      if (!target.matches('a,button,[tabindex]')) target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (up) window.scrollTo({top:0, behavior});
    else if (last) last.scrollIntoView({block:'end', behavior});
    else window.scrollTo({top:document.documentElement.scrollHeight, behavior});
  }

  if (!state || state.pathname !== pathname) return null;
  const label = state.direction === 'up' ? 'Back to top' : state.catalog ? 'End of loaded products' : 'Go to bottom';
  const Icon = state.direction === 'up' ? ChevronUp : ChevronDown;
  return createPortal(<button type="button" className={styles.jump} data-catalog-jump aria-label={label} onClick={jump}>
    <Icon size={20} strokeWidth={1.6} aria-hidden="true"/><span aria-hidden="true">{label}</span>
  </button>, document.body);
}
