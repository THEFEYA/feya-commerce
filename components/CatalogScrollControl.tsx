'use client';
import {useEffect, useRef, useState, type MouseEvent, type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {ChevronDown, ChevronUp} from 'lucide-react';
import styles from './CatalogScrollControl.module.css';

export function CatalogScrollControl({grid, count, batchSize}: {
  grid: RefObject<HTMLDivElement | null>; count: number; batchSize: number;
}) {
  const reached = useRef(false);
  const [direction, setDirection] = useState<'up' | 'down' | null>(null);
  useEffect(() => {
    const list = grid.current;
    const threshold = list?.children[batchSize - 1];
    if (!list || !threshold) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const height = window.innerHeight;
      if (threshold.getBoundingClientRect().top <= height * .9) reached.current = true;
      const bottom = list.getBoundingClientRect().bottom;
      setDirection(!reached.current || bottom < 80 ? null : window.scrollY < height / 2 ? 'down' : 'up');
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(list);
    schedule();
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [grid, count, batchSize]);

  function jump(event: MouseEvent<HTMLButtonElement>) {
    const list = grid.current;
    if (!list || !direction) return;
    const up = direction === 'up';
    const last = list.lastElementChild as HTMLElement | null;
    const target = up ? document.querySelector<HTMLElement>('h1') : last?.matches('a[href]') ? last : last?.querySelector<HTMLElement>('a[href]');
    if (event.detail === 0 && target) {
      if (!target.matches('a,button,[tabindex]')) target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (up) window.scrollTo({top:0, behavior});
    else list.lastElementChild?.scrollIntoView({block:'end', behavior});
  }
  if (!direction || count < batchSize) return null;
  const label = direction === 'up' ? 'Back to top' : 'End of loaded products';
  const Icon = direction === 'up' ? ChevronUp : ChevronDown;
  return createPortal(<button type="button" className={styles.jump} data-catalog-jump aria-label={label} onClick={jump}>
    <Icon size={20} strokeWidth={1.6} aria-hidden="true"/><span aria-hidden="true">{label}</span>
  </button>, document.body);
}
