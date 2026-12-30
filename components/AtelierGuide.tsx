'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Check, List } from 'lucide-react';
import { openGuide, previewLink, storageKey, type ReviewProduct } from '@/lib/atelierNotes';
import s from './AtelierGuide.module.css';

function useGuide(input?: string) {
  const [rows, setRows] = useState<ReviewProduct[]>([]);
  const [key, setKey] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    let closed = false;
    async function read() {
      let token = input || previewLink(location.hash);
      try { token ||= sessionStorage.getItem(storageKey) || undefined; } catch { /* use the direct link */ }
      if (!token) { setError(true); return; }
      try {
        const { default: data } = await import('@/lib/atelierGuide.json');
        const entries = await openGuide(token, data.sealed);
        if (closed) return;
        try {
          sessionStorage.setItem(storageKey, token);
          if (!input && previewLink(location.hash)) history.replaceState(history.state, '', location.pathname + location.search);
        } catch { /* links also work without storage */ }
        setKey(token);
        setError(false);
        setRows(entries);
      } catch { if (!closed) setError(true); }
    }
    void read();
    return () => { closed = true; };
  }, [input]);
  return { rows, key, error };
}

function href(p: ReviewProduct, key: string) {
  return '/shop/' + p.slug + '#tour-' + key;
}

const markKey = 'thefeya.checked-reviews.v1';
function useMarks() {
  const [checked, setChecked] = useState<string[]>([]);
  const [local, setLocal] = useState(true);
  useEffect(() => {
    function restore() {
      try {
        const ids = JSON.parse(localStorage.getItem(markKey) || '[]');
        if (Array.isArray(ids)) setChecked(ids.filter(item => typeof item === 'string'));
      } catch { setLocal(false); }
    }
    restore();
    window.addEventListener('pageshow', restore);
    window.addEventListener('storage', restore);
    return () => { window.removeEventListener('pageshow', restore); window.removeEventListener('storage', restore); };
  }, []);
  function toggle(id: string) {
    const next = checked.includes(id) ? checked.filter(item => item !== id) : [...checked, id];
    setChecked(next);
    try { localStorage.setItem(markKey, JSON.stringify(next)); } catch { setLocal(false); }
  }
  return { checked, toggle, local };
}

export function ReviewPager({ id, token }: { id: string; token: string }) {
  const { rows, key } = useGuide(token);
  const { checked, toggle, local } = useMarks();
  const i = rows.findIndex(row => row.id === id);
  if (i < 0) return null;
  const on = checked.includes(id);
  return <nav className={s.pager} lang="ru" aria-label="Проверка товаров в предпросмотре">
    <a href={'/review-guide?at=' + (i + 1) + '#tour-' + key}><List size={15}/> Список · {i + 1}/{rows.length}</a>
    {local && <button type="button" aria-pressed={on} onClick={() => toggle(id)}><Check size={14}/>{on ? 'Проверено' : 'Отметить'}</button>}
    {i > 0 && <a href={href(rows[i - 1], key)}><ArrowLeft size={14}/> Назад</a>}
    {i + 1 < rows.length && <a href={href(rows[i + 1], key)}>Дальше <ArrowRight size={14}/></a>}
  </nav>;
}

export function AtelierGuide() {
  const { rows, key, error } = useGuide();
  const { checked, toggle, local } = useMarks();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('Все');
  useEffect(() => {
    const n = Number(new URLSearchParams(location.search).get('at'));
    if (rows.length && n > 0) document.getElementById('row-' + n)?.scrollIntoView({ block: 'center' });
  }, [rows]);
  if (!rows.length) return <main className={s.guide} lang="ru" role="status">{error ? 'Откройте полную ссылку на список из чата.' : 'Открываем подборку…'}</main>;
  const done = rows.filter(p => checked.includes(p.id)).length;
  const needle = query.trim().toLowerCase();
  const visible = rows.map((row, i) => ({...row, n: i + 1})).filter(p =>
    (!needle || p.title.toLowerCase().includes(needle) || String(p.n) === needle || p.slug.endsWith('-' + needle)) &&
    (mode === 'Все' || (mode === 'С фото' && p.photos.length) || (mode === 'Без фото' && !p.photos.length) ||
      (mode === 'Осталось' && !checked.includes(p.id))));
  return <main lang="ru" className={s.guide}>
    <div className={s.kicker}>TheFEYA · Предпросмотр</div>
    <h1>Отзывы по товарам</h1>
    <p>{rows.length} товаров · {rows.reduce((n,r) => n + r.total, 0)} отзывов · {rows.reduce((n,r) => n + r.photos.length, 0)} фото</p>
    <p>Нажмите на название, чтобы открыть отзывы. В колонке «Фото» указаны номера отзывов со снимками.</p>
    <div className={s.filters}>
      {['Все','С фото','Без фото','Осталось'].map(label =>
        <button key={label} type="button" aria-pressed={mode === label} onClick={() => setMode(label)}>{label}</button>)}
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="Поиск товара" placeholder="Название, номер или ID"/>
    </div>
    <p>Показано {visible.length} · Проверено {done} из {rows.length} · {local ? 'Отметки сохраняются в этом браузере' : 'Отметки действуют до перезагрузки'}</p>
    <div className={s.legend}><span>№</span><span>Товар</span><span>Отзывы</span><span>Фото</span><span>Готово</span></div>
    {visible.map(p => <div key={p.id} className={s.row} id={'row-' + p.n}>
      <span>{String(p.n).padStart(2,'0')}</span>
      <a href={href(p,key)}>{p.title}<small>{p.slug.split('-').pop()}</small></a>
      <span>{p.total}</span>
      <span>{p.photos.length ? <><Camera size={13}/> {p.photos.join(', ')}</> : '—'}</span>
      <input type="checkbox" aria-label={'Проверено · ' + p.title} checked={checked.includes(p.id)} onChange={() => toggle(p.id)}/>
    </div>)}
    {!visible.length && <p>Нет товаров по выбранным условиям.</p>}
  </main>;
}
