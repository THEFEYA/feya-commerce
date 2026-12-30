'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Expand, Star, X } from 'lucide-react';
import { readSelection, type AtelierNote } from '@/lib/atelierNotes';
import styles from './AtelierNotes.module.css';

const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function CustomerPhoto({ src, rotate90 }: { src: string; rotate90?: boolean }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [opened, setOpened] = useState(false);
  if (unavailable) return null;
  return <>
    <button className={styles.thumb} data-turn={rotate90} type="button" aria-label="Enlarge customer photo"
      onClick={() => { setOpened(true); modal.current?.showModal(); }}>
      <Image unoptimized src={src} width={84} height={100} alt="" referrerPolicy="no-referrer"
        onError={() => setUnavailable(true)} />
      <Expand size={14} aria-hidden="true" />
    </button>
    <dialog className={styles.modal} data-turn={rotate90} ref={modal} aria-label="Customer photo"
      onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
      <button type="button" onClick={() => modal.current?.close()} aria-label="Close photo"><X size={20} /></button>
      {opened && <Image unoptimized src={src} width={1000} height={1200} alt="The piece worn by a customer" referrerPolicy="no-referrer" />}
    </dialog>
  </>;
}

function Note({ item }: { item: AtelierNote }) {
  const [full, setFull] = useState(false);
  const long = item.text.length > 155;
  return <article className={styles.entry}>
    {item.photo && <CustomerPhoto src={item.photo} rotate90={item.rotate90} />}
    <div className={styles.copy}>
      <div className={styles.info}>
        <span role="img" aria-label={item.rating + ' out of 5 stars'}>
          {[1,2,3,4,5].map(i => <Star key={i} size={12} fill={i <= item.rating ? 'currentColor' : 'none'} aria-hidden="true" />)}
        </span>
        <time dateTime={item.date}>{month.format(new Date(item.date))}</time>
      </div>
      <blockquote dir="auto">{long && !full ? item.text.slice(0, 155).replace(/\s+\S*$/, '') + '…' : item.text}</blockquote>
      {long && <button type="button" aria-expanded={full} onClick={() => setFull(!full)}>{full ? 'Show less' : 'Read more'}</button>}
    </div>
  </article>;
}

export function AtelierNotes({ items, hasReviews }: { items: AtelierNote[]; hasReviews: boolean }) {
  const [all, setAll] = useState(false);
  const limit = 2;
  return <section id={hasReviews ? 'atelier-notes' : 'reviews'} aria-labelledby="atelier-heading"
    className={'container-feya ' + styles.section}>
    <div className={styles.header}>
      <h2 className="display-section text-bone" id="atelier-heading">Selected customer reviews</h2>
      {items.length > limit && <button type="button" aria-expanded={all} onClick={() => setAll(!all)}>
        {all ? 'Show fewer' : 'View ' + (items.length - limit) + ' more'}
      </button>}
    </div>
    <div className={styles.grid}>
      {(all ? items : items.slice(0, limit)).map(item => <Note key={item.date + item.text} item={item} />)}
    </div>
  </section>;
}

const cacheKey = 'thefeya.review-preview.v1';

export function AtelierPreview({ id, hasReviews, children }: { id: string; hasReviews: boolean; children: ReactNode }) {
  const [picked, setPicked] = useState<ReturnType<typeof readSelection>>([]);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    function activate() {
      const open = window.location.hash === '#review-preview';
      setActive(open);
      if (!open) return;
      try {
        const input = sessionStorage.getItem(cacheKey);
        if (input) setPicked(readSelection(input));
      } catch { setError('Выберите файл подборки в этой вкладке.'); }
      requestAnimationFrame(() => document.getElementById('review-preview')?.scrollIntoView());
    }
    activate();
    window.addEventListener('hashchange', activate);
    return () => window.removeEventListener('hashchange', activate);
  }, [id]);

  if (!active) return children;
  const index = picked.findIndex(group => group.id === id);
  const items = picked[index]?.items;
  return <div id="review-preview" className={styles.preview}>
    <details className={'container-feya ' + styles.tools} open={!items || !!error}>
      <summary>Примерка отзывов · {items ? (index + 1) + ' / ' + picked.length : 'Выберите подборку JSON'}</summary>
      <label>Подборка в этой вкладке <input type="file" accept=".json" onChange={async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
          if (file.size > 2000000) throw new Error();
          const raw = await file.text();
          const selection = readSelection(raw);
          setPicked(selection);
          setError('');
          try { sessionStorage.setItem(cacheKey, raw); } catch { setError('Сохранение отключено. Файл открыт до перехода.'); }
        } catch { setError('Проверьте файл TheFEYA_review_selection.json'); }
      }} /></label>
      {error && <span role="alert">{error}</span>}
      {picked.length > 0 && <button type="button" onClick={() => {
        setPicked([]); setError('');
        try { sessionStorage.removeItem(cacheKey); } catch { setError('Хранилище вкладки недоступно.'); }
      }}>Очистить</button>}
    </details>
    {items && <AtelierNotes key={id} items={items} hasReviews={hasReviews} />}
    {(!items || hasReviews) && children}
    {picked.length > 1 && <nav aria-label="Проверка подборки" className={'container-feya ' + styles.pager}>
      <a href={'/shop/' + picked[(index + picked.length - 1) % picked.length].slug + '#review-preview'}>← Назад</a>
      <a href={'/shop/' + picked[(index + 1) % picked.length].slug + '#review-preview'}>Следующая карточка →</a>
    </nav>}
  </div>;
}
