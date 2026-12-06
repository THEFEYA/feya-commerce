'use client';

import {useRef, useState, type PointerEvent} from 'react';
import styles from './CatalogPriceRange.module.css';

type Bound = 'min' | 'max';

function AmountField({bound, value, limit, onChange}: {
  bound: Bound; value: number; limit: number; onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (amount: number) => bound === 'min'
    ? Math.max(0, Math.min(amount, limit))
    : Math.max(limit, Math.min(amount, 100000));
  const parse = (text: string) => Number(text.replace(',', '.'));
  return <input className={styles.amount} type="text" inputMode="decimal" aria-label={bound === 'min' ? 'Minimum price in euros' : 'Maximum price in euros'}
    value={draft ?? value}
    onFocus={event => event.currentTarget.select()}
    onChange={event => {
      const text = event.target.value;
      if (!/^\d{0,6}(?:[.,]\d{0,2})?$/.test(text)) return;
      setDraft(text);
      const next = parse(text);
      if (text !== '' && Number.isFinite(next) && next === clamp(next)) onChange(next);
    }}
    onBlur={() => {
      if (draft !== null) {
        const amount = draft === '' ? (bound === 'min' ? 0 : 1000) : parse(draft);
        if (Number.isFinite(amount)) onChange(clamp(amount));
      }
      setDraft(null);
    }}
    onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}/>;
}

export function CatalogPriceRange({min, max, setMin, setMax}: {
  min: number; max: number; setMin: (value: number) => void; setMax: (value: number) => void;
}) {
  const drag = useRef<{id: number; bound: Bound | null; start: number; ceiling: number} | null>(null);
  const ceiling = Math.max(1000, min, max);
  function atPointer(event: PointerEvent<HTMLDivElement>, scale: number) {
    const rect = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - rect.left - 10) / Math.max(1, rect.width - 20);
    return Math.max(0, Math.min(scale, Math.round(fraction * scale)));
  }
  function apply(bound: Bound, value: number) {
    if (bound === 'min') setMin(Math.min(value, max));
    else setMax(Math.max(value, min));
  }
  return <div>
    <div className={styles.sliders}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        const value = atPointer(event, ceiling);
        const bound = min === max && Math.abs(value - min) < ceiling * .04 ? null
          : Math.abs(value - min) <= Math.abs(value - max) ? 'min' : 'max';
        drag.current = {id: event.pointerId, bound, start: value, ceiling};
        event.currentTarget.setPointerCapture(event.pointerId);
        if (bound) apply(bound, value);
      }}
      onPointerMove={event => {
        const active = drag.current;
        if (!active || active.id !== event.pointerId) return;
        const value = atPointer(event, active.ceiling);
        if (!active.bound && value !== active.start) active.bound = value < active.start ? 'min' : 'max';
        if (active.bound) apply(active.bound, value);
      }}
      onLostPointerCapture={() => { drag.current = null; }}>
      <div className={styles.rail}><i style={{left: (100 * min / ceiling) + '%', right: (100 - 100 * max / ceiling) + '%'}}/></div>
      {(['min', 'max'] as const).map(bound =>
        <input key={bound} type="range" min={0} max={ceiling} step="any"
          aria-label={bound === 'min' ? 'Minimum price slider' : 'Maximum price slider'}
          aria-valuemin={bound === 'min' ? 0 : min} aria-valuemax={bound === 'min' ? max : ceiling}
          aria-valuetext={'€' + (bound === 'min' ? min : max)} value={bound === 'min' ? min : max}
          onChange={event => apply(bound, Number(event.target.value))}
          onKeyDown={event => {
            const value = bound === 'min' ? min : max;
            const next: Record<string, number> = {ArrowLeft: value - 1, ArrowDown: value - 1, ArrowRight: value + 1, ArrowUp: value + 1, PageDown: value - 10, PageUp: value + 10, Home: 0, End: ceiling};
            if (event.key in next) { event.preventDefault(); apply(bound, Math.max(0, Math.min(ceiling, next[event.key]))); }
          }}/>)}
    </div>
    <div className={styles.fields}>
      <AmountField bound="min" value={min} limit={max} onChange={setMin}/>
      <span>to</span>
      <AmountField bound="max" value={max} limit={min} onChange={setMax}/>
    </div>
  </div>;
}
