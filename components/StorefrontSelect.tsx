'use client';

import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {Check, ChevronDown, Search} from 'lucide-react';
import styles from './StorefrontSelect.module.css';

type Option = {value: string; label: string; searchTerms?: readonly string[]};
type Props = {
  label: string; value: string; options: readonly Option[]; onChange: (value: string) => void;
  searchable?: boolean; required?: boolean; autoComplete?: string; placeholder?: string;
};

export function StorefrontSelect({label, value, options, onChange, searchable, required, autoComplete, placeholder}: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const selected = options.find(option => option.value === value);
  const needle = query.trim().toLocaleLowerCase('en');
  const matches = needle ? options.filter(option => option.label.toLocaleLowerCase('en').includes(needle) ||
    option.value.toLowerCase() === needle || option.searchTerms?.some(word => word.toLowerCase().includes(needle))) : options;
  function show() {
    const rect = trigger.current?.getBoundingClientRect();
    setUp(Boolean(rect && window.innerHeight - rect.bottom < 260 && rect.top > window.innerHeight - rect.bottom));
    setQuery(''); setActive(Math.max(0, options.findIndex(option => option.value === value))); setOpen(true);
  }
  function choose(option: Option) { onChange(option.value); setOpen(false); trigger.current?.focus({preventScroll:true}); }
  useEffect(() => {
    if (!open) return;
    if (searchable) search.current?.focus({preventScroll:true});
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, searchable]);
  useEffect(() => {
    if (!open) return;
    const item = document.getElementById(id + '-' + active);
    const list = item?.parentElement;
    if (!item || !list) return;
    const diff = item.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (diff < 0) list.scrollTop += diff;
    else if (diff + item.offsetHeight > list.clientHeight) list.scrollTop += diff + item.offsetHeight - list.clientHeight;
  }, [active, id, open]);
  function keys(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); trigger.current?.focus(); return; }
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); show(); return; }
    if (!open) return;
    if (event.key === 'Enter' || (event.key === ' ' && event.target !== search.current)) {
      event.preventDefault(); if (matches[active]) choose(matches[active]); return;
    }
    const last = Math.max(0, matches.length - 1);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); setActive(Math.max(0, Math.min(last, active + (event.key === 'ArrowDown' ? 1 : -1))));
    } else if (event.target !== search.current && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault(); setActive(event.key === 'Home' ? 0 : last);
    }
  }
  return <div ref={root} className={styles.root} onKeyDown={keys}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
    {autoComplete && <select className={styles.native} aria-hidden="true" tabIndex={-1} required={required}
      autoComplete={autoComplete} name={autoComplete} value={value}
      onInvalid={event => {event.preventDefault(); trigger.current?.focus();}}
      onChange={event => onChange(event.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>}
    <button ref={trigger} type="button" className={styles.trigger} role={open && searchable ? undefined : 'combobox'} aria-label={label}
      aria-haspopup="listbox" aria-controls={open ? id : undefined} aria-expanded={open} aria-required={required}
      aria-activedescendant={open && !searchable && matches[active] ? id + '-' + active : undefined}
      onClick={() => open ? setOpen(false) : show()}>
      <span>{selected?.label ?? placeholder}</span><ChevronDown size={16} aria-hidden="true"/>
    </button>
    {open && <div className={styles.panel} data-up={up || undefined}>
      {searchable && <div className={styles.search}><Search size={16} aria-hidden="true"/>
        <input ref={search} role="combobox" aria-label={'Search ' + label.toLowerCase()} autoComplete="off"
          placeholder={'Search ' + label.toLowerCase()} aria-expanded="true" aria-controls={id} aria-autocomplete="list"
          aria-activedescendant={matches[active] ? id + '-' + active : undefined} value={query}
          onChange={event => {setQuery(event.target.value); setActive(0);}}/></div>}
      <ul id={id} role="listbox" aria-label={label} className={styles.list}>
        {matches.map((option, i) => <li role="option" aria-selected={value === option.value} id={id + '-' + i}
          data-active={active === i || undefined} key={option.value}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
          {option.label}{value === option.value && <Check size={15} aria-hidden="true"/>}
        </li>)}
      </ul>
      {matches.length === 0 && <p role="status" className={styles.empty}>No matches</p>}
    </div>}
  </div>;
}
