'use client';

import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {CalendarDays, ChevronLeft, ChevronRight} from 'lucide-react';
import field from '@/components/StorefrontSelect.module.css';
import styles from './shipping.module.css';

const dateLabel = new Intl.DateTimeFormat('en-GB', {dateStyle:'medium',timeZone:'UTC'});
const monthLabel = new Intl.DateTimeFormat('en-GB', {month:'long',year:'numeric',timeZone:'UTC'});
const lastDate = '9998-12-31';
const iso = (date: Date) => date.toISOString().slice(0,10);
const asDate = (day: string) => new Date(day + 'T12:00:00Z');

export function OrderDatePicker({value, min, onChange}: {value: string; min: string; onChange: (day: string) => void}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState('');
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const day = asDate(cursor || value || '2000-01-01');
  const first = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1, 12));
  const monthEnd = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0, 12));
  const leading = (first.getUTCDay()+6)%7;
  function bound(target: Date) {
    if (target.getTime() > asDate(lastDate).getTime()) return lastDate;
    const candidate = iso(target);
    return candidate < min ? min : candidate;
  }
  function changeMonth(direction: number) {
    const next = new Date(first); next.setUTCMonth(next.getUTCMonth()+direction);
    const end = new Date(Date.UTC(next.getUTCFullYear(),next.getUTCMonth()+1,0,12));
    next.setUTCDate(Math.min(day.getUTCDate(),end.getUTCDate()));
    setCursor(bound(next));
  }
  function close() { setOpen(false); trigger.current?.focus({preventScroll:true}); }
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'PageUp' || event.key === 'PageDown') { event.preventDefault(); changeMonth(event.key === 'PageUp' ? -1 : 1); return; }
    const weekday = (day.getUTCDay()+6)%7;
    const moves: Record<string,number> = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday};
    if (event.key in moves) {
      event.preventDefault(); const next = new Date(day); next.setUTCDate(next.getUTCDate()+moves[event.key]); setCursor(bound(next));
    }
  }
  useEffect(() => {
    if (open) grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({preventScroll:true});
  }, [open,cursor]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {if (!root.current?.contains(e.target as Node)) setOpen(false);};
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div ref={root} className={styles.calendarRoot}
    onKeyDown={e=>{if(e.key==='Escape' && open){e.preventDefault();close();}}}
    onBlur={e=>{if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}}>
    <button ref={trigger} type="button" className={field.trigger} aria-label={'Order date' + (value ? ', '+dateLabel.format(asDate(value)) : '')}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} disabled={!min}
      onClick={()=>{
        const rect=trigger.current?.getBoundingClientRect();
        setAbove(Boolean(rect && rect.bottom+305>window.innerHeight && rect.top>305));
        setCursor(value>=min?value:min); setOpen(!open);
      }}><span>{value ? dateLabel.format(asDate(value)) : 'Order date'}</span><CalendarDays size={16}/></button>
    {open && <div id={id} role="dialog" aria-label="Choose order date" className={styles.calendar} data-up={above || undefined}>
      <div className={styles.calendarMonth}>
        <button type="button" aria-label="Previous month" disabled={iso(first).slice(0,7)<=min.slice(0,7)} onClick={()=>changeMonth(-1)}><ChevronLeft size={17}/></button>
        <strong aria-live="polite">{monthLabel.format(first)}</strong>
        <button type="button" aria-label="Next month" disabled={iso(first).slice(0,7)>=lastDate.slice(0,7)} onClick={()=>changeMonth(1)}><ChevronRight size={17}/></button>
      </div>
      <div className={styles.days} ref={grid} role="group" aria-label={monthLabel.format(first)}>
        {['Mo','Tu','We','Th','Fr','Sa','Su'].map(w=><span key={w} aria-hidden="true">{w}</span>)}
        {Array.from({length:leading},(_,i)=><i key={'empty'+i} aria-hidden="true"/>)}
        {Array.from({length:monthEnd.getUTCDate()},(_,i)=>{
          const current=new Date(first); current.setUTCDate(i+1); const key=iso(current);
          return <button type="button" key={key} aria-label={dateLabel.format(current)} disabled={key<min}
            aria-pressed={key===value} aria-current={key===min?'date':undefined} tabIndex={key===cursor?0:-1}
            onKeyDown={navigate} onClick={()=>{onChange(key);close();}}>{i+1}</button>;
        })}
      </div>
    </div>}
  </div>;
}
