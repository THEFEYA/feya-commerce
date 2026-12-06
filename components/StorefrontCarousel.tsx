'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import {ArrowLeft, ArrowRight} from 'lucide-react';
import styles from './StorefrontCarousel.module.css';

function step(track: HTMLDivElement, direction: number, smooth: boolean) {
  const max = track.scrollWidth - track.clientWidth;
  const first = track.children[0] as HTMLElement | undefined;
  const second = track.children[1] as HTMLElement | undefined;
  if (!first || !second || max < 2) return;
  const width = second.offsetLeft - first.offsetLeft;
  const atEdge = direction > 0 ? track.scrollLeft >= max - 2 : track.scrollLeft <= 2;
  const left = atEdge ? (direction > 0 ? 0 : max) : Math.max(0, Math.min(max, (Math.round(track.scrollLeft / width) + direction) * width));
  track.scrollTo({left, behavior: smooth && !atEdge ? 'smooth' : 'instant'});
}

export function StorefrontCarousel({children, label, variant, count, interval = 3000}: {
  children: ReactNode; label: string; variant: 'pieces' | 'categories'; count: number; interval?: number;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [photosReady, setPhotosReady] = useState(false);
  useEffect(() => {
    if (variant !== 'pieces' || !track.current) return;
    const approaching = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setPhotosReady(true);
        approaching.disconnect();
      }
    }, {rootMargin: '500px 0px'});
    approaching.observe(track.current);
    return () => approaching.disconnect();
  }, [variant]);
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const container = node.parentElement!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const measure = () => setOverflow(node.scrollWidth > node.clientWidth + 2);
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    let timer: number | undefined;
    let visible = false;
    let touching = false;
    const schedule = () => {
      window.clearInterval(timer);
      if (visible && !document.hidden && !motion.matches && !touching && !container.contains(document.activeElement)
          && !(window.matchMedia('(hover: hover)').matches && container.matches(':hover')) && node.scrollWidth > node.clientWidth + 2) {
        timer = window.setInterval(() => step(node, 1, true), interval);
      }
    };
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, {threshold: 0.15});
    const touchStart = () => { touching = true; schedule(); };
    const touchEnd = () => { touching = false; schedule(); };
    const focusOut = (event: FocusEvent) => { if (!container.contains(event.relatedTarget as Node | null)) queueMicrotask(schedule); };
    seen.observe(node);
    container.addEventListener('focusin', schedule);
    container.addEventListener('focusout', focusOut);
    container.addEventListener('pointerenter', schedule);
    container.addEventListener('pointerleave', schedule);
    node.addEventListener('touchstart', touchStart, {passive: true});
    node.addEventListener('touchend', touchEnd);
    node.addEventListener('touchcancel', touchEnd);
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', schedule);
    measure();
    return () => {
      window.clearInterval(timer);
      resize.disconnect(); seen.disconnect();
      container.removeEventListener('focusin', schedule); container.removeEventListener('focusout', focusOut);
      container.removeEventListener('pointerenter', schedule); container.removeEventListener('pointerleave', schedule);
      node.removeEventListener('touchstart', touchStart); node.removeEventListener('touchend', touchEnd); node.removeEventListener('touchcancel', touchEnd);
      document.removeEventListener('visibilitychange', schedule); motion.removeEventListener('change', schedule);
    };
  }, [count, interval, overflow]);
  const move = (direction: number) => {
    if (track.current) step(track.current, direction, !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  return <div className={styles.carousel} role="region" aria-label={label} aria-roledescription="carousel">
    <div ref={track} data-carousel-track={variant} data-defer-photos={variant === 'pieces' && !photosReady || undefined}
      className={`${styles.track} ${styles[variant]}`}>{children}</div>
    {overflow && <div className={styles.arrows}>
      <button type="button" aria-label={'Previous ' + label} onClick={() => move(-1)}><ArrowLeft size={16}/></button>
      <button type="button" aria-label={'Next ' + label} onClick={() => move(1)}><ArrowRight size={16}/></button>
    </div>}
  </div>;
}
