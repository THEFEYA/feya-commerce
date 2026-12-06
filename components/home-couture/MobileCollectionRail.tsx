'use client';

import {useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type TouchEvent, type UIEvent} from 'react';
import Link from 'next/link';
import {ArrowLeft, ArrowRight, Pause, Play} from 'lucide-react';
import {ArcArtwork, ArcFloor} from './ArcArtwork';
import {AUTOPLAY_MS, indexOfPhase, offsetOf} from './arcGeometry';
import type {CollectionTile} from './collections';
import s from './homeDesign.module.css';

const LAPS = 101;
type Props = {
  items: CollectionTile[];
  initialIndex: number;
  reduced: boolean;
  playing: boolean;
  autoAdvanceMs?: number;
  pauseAfterInteraction: () => void;
  setPlaying: (value: boolean) => void;
};

// The browser owns touch movement, braking and deceleration. Only the nearest
// collection changes React state; the ten real links are reused across laps.
export function MobileCollectionRail({items, initialIndex, reduced, playing, setPlaying, autoAdvanceMs, pauseAfterInteraction}: Props) {
  const count = items.length;
  const middle = Math.floor(LAPS / 2) * count;
  const initialSlot = middle + initialIndex;
  const rail = useRef<HTMLDivElement>(null);
  const slot = useRef(initialSlot);
  const step = useRef(0);
  const [active, setActive] = useState(initialSlot);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [announce, setAnnounce] = useState('');
  const quietTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inMotion = useRef(false);
  const lastMovement = useRef(-Infinity);
  const destination = useRef<number | null>(null);
  const contact = useRef<{x: number; y: number; braking: boolean} | null>(null);
  const suppressTap = useRef(false);
  const nearest = indexOfPhase(active, count);

  useLayoutEffect(() => {
    const port = rail.current;
    if (!port) return;
    let lastWidth = 0;
    const measure = () => {
      const width = port.clientWidth;
      if (!width || width === lastWidth) return;
      lastWidth = width;
      step.current = Math.min(Math.round(width * .45), 243);
      port.style.setProperty('--slot-step', step.current + 'px');
      port.style.setProperty('--rail-width', width + 'px');
      port.scrollLeft = slot.current * step.current;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(port);
    return () => {
      observer.disconnect();
      if (quietTimer.current !== null) clearTimeout(quietTimer.current);
    };
  }, []);

  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    const port = rail.current;
    if (!port || !step.current) return;
    const current = Math.round(port.scrollLeft / step.current);
    if (slot.current !== current) {
      slot.current = current;
      setActive(current);
    }
    inMotion.current = true;
    lastMovement.current = event.timeStamp;
    if (quietTimer.current !== null) clearTimeout(quietTimer.current);
    quietTimer.current = setTimeout(() => {
      inMotion.current = false;
      destination.current = null;
      // Preserve the exact pixel offset and never reposition an active finger.
      if (!contact.current && (slot.current < count * 2 || slot.current > count * (LAPS - 2))) {
        port.scrollLeft += (middle + indexOfPhase(slot.current, count) - slot.current) * step.current;
      }
    }, 140);
  };

  const advance = useCallback((direction: number, manual = true) => {
    const port = rail.current;
    if (!port || !step.current || count < 2) return;
    const next = (destination.current ?? Math.round(port.scrollLeft / step.current)) + direction;
    destination.current = next;
    if (manual) {
      pauseAfterInteraction();
      const index = indexOfPhase(next, count);
      setAnnounce(items[index].label + ', ' + (index + 1) + ' of ' + count);
    }
    port.scrollTo({left: next * step.current, behavior: reduced ? 'instant' : 'smooth'});
  }, [count, items, reduced, pauseAfterInteraction]);

  useEffect(() => {
    if (!playing || keyboardFocus || reduced || count < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden && !contact.current && !inMotion.current) advance(1, false);
    }, autoAdvanceMs ?? AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [playing, keyboardFocus, reduced, count, advance, autoAdvanceMs]);

  function touchStart(event: TouchEvent) {
    const touch = event.touches[0];
    const control = (event.target as Element).closest('button');
    if (!control) pauseAfterInteraction();
    destination.current = null;
    suppressTap.current = false;
    // A compositor may deliver touchstart after its scroll events have gone
    // quiet. Compare input timestamps as well as the current motion state.
    const braking = !control && (inMotion.current || event.timeStamp - lastMovement.current < 180);
    contact.current = {x: touch.clientX, y: touch.clientY, braking};
  }
  function touchEnd(event: TouchEvent) {
    const start = contact.current;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = Math.abs(touch.clientX - start.x);
    const dy = Math.abs(touch.clientY - start.y);
    const moved = Math.max(dx, dy) > 8;
    if (moved && dx > dy) lastMovement.current = event.timeStamp;
    suppressTap.current = moved || start.braking;
    if (start.braking && !moved && event.cancelable) event.preventDefault();
    contact.current = null;
  }

  return <div className={s.arc + ' ' + s.mobileArc} data-testid="home-collection-arc" data-ready="true"
    role="region" aria-roledescription="carousel" aria-label="Shop by collection"
    onFocus={event => {if (event.target.matches(':focus-visible')) {if (autoAdvanceMs) setKeyboardFocus(true); else setPlaying(false);}}}
    onBlur={event => {if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboardFocus(false);}}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        advance(event.key === 'ArrowRight' ? 1 : -1);
      }
    }}>
    <ArcFloor/>
    <div ref={rail} className={s.nativePort} data-collection-scrollport="" onScroll={onScroll}
      onPointerDownCapture={event => {if (event.pointerType !== 'touch') suppressTap.current = false;}}
      tabIndex={-1} onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={() => {contact.current = null;}}
      onClickCapture={event => {
        if (suppressTap.current && event.detail > 0) {
          suppressTap.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}>
      <div className={s.nativeRunway} style={{'--slot-count': count * LAPS - 1} as CSSProperties}>
        {count > 1 && <div className={s.nativeControls}>
          <button type="button" className={s.arcArrow + ' ' + s.arcPrev} aria-label="Previous collection" onClick={() => advance(-1)}><ArrowLeft size={18}/></button>
          <button type="button" className={s.arcArrow + ' ' + s.arcNext} aria-label="Next collection" onClick={() => advance(1)}><ArrowRight size={18}/></button>
          {autoAdvanceMs === undefined && !reduced && <button type="button" className={s.arcRotation} aria-label={playing ? 'Pause collection rotation' : 'Start collection rotation'} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={13}/> : <Play size={13}/>}</button>}
        </div>}
        {items.map((item, index) => {
          const offset = offsetOf(index, nearest, count);
          const front = offset === 0;
          const style = {'--slot': active + offset, '--tone': item.tone, zIndex: front ? 3 : 2} as CSSProperties;
          return <Link key={item.id} className={s.arcTile} href={item.href} prefetch={false} style={style}
            data-collection={item.id} data-offset={offset} data-front={front} data-cutout="true"
            tabIndex={front ? 0 : -1} aria-hidden={Math.abs(offset) > 1 || undefined} aria-label={item.label} draggable={false}>
            <ArcArtwork item={item}/>
          </Link>;
        })}
      </div>
    </div>
    <span className="sr-only" aria-live="polite">{announce}</span>
  </div>;
}
