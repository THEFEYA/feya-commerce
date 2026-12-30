'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, PencilLine, Star, X, ZoomIn } from 'lucide-react';
import { excerpt, openNotes, previewLink, reviewMessage, storageKey, type AtelierNote } from '@/lib/atelierNotes';
import { STUDIO_EMAIL } from '@/lib/studioEnquiry';
import s from './AtelierNotes.module.css';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const numbers = [1, 2, 3, 4, 5];

function CustomerPhoto({ item }: { item: AtelierNote }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (unavailable || !item.photo) return null;
  return <>
    <button className={s.thumb} data-narrow={item.narrow} data-turn={item.rotate90} type="button" aria-label="Enlarge customer photo"
      onClick={() => { setLoaded(true); dialog.current?.showModal(); }}>
      <Image unoptimized src={item.photo} width={225} height={300} alt="" referrerPolicy="no-referrer"
        onError={() => setUnavailable(true)} />
      <span><ZoomIn size={18} aria-hidden="true" /></span>
    </button>
    <dialog className={s.photo} data-turn={item.rotate90} ref={dialog} aria-label="Customer photo"
      onClick={() => dialog.current?.close()}>
      <button type="button" className={s.close} aria-label="Close photo"><X size={20} /></button>
      {loaded && <Image unoptimized src={item.photo} width={1000} height={1200} alt="Customer photo" referrerPolicy="no-referrer" />}
    </dialog>
  </>;
}

function WriteReview({ title, id }: { title: string; id: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [copy, setCopy] = useState('');
  const body = reviewMessage(title, id, name, rating, message);
  const valid = rating > 0 && !!message.trim();
  return <>
    <button type="button" className={'catalog-collections-link ' + s.action} onClick={() => { setCopy(''); modal.current?.showModal(); }}>
      Write a review <PencilLine size={13} aria-hidden="true" />
    </button>
    <dialog ref={modal} className={s.write} aria-labelledby="write-title"
      onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
      <form onChange={() => setCopy('')} onSubmit={e => {
        e.preventDefault();
        if (!valid) return;
        window.location.href = 'mailto:' + STUDIO_EMAIL + '?subject=' + encodeURIComponent('TheFEYA · Review · ' + title)
          + '&body=' + encodeURIComponent(body);
      }}>
        <button type="button" className={s.close} aria-label="Close review form" onClick={() => modal.current?.close()}><X size={19} /></button>
        <h2 id="write-title">Write a review</h2>
        <div className={s.sub}>{title}</div>
        <fieldset><legend>Your rating</legend>
          <div className={s.rating}>{numbers.map(n => <label key={n}>
            <input type="radio" name="stars" aria-label={n + ' out of 5'} required checked={rating === n} onChange={() => setRating(n)} />
            <Star size={24} strokeWidth={1.35} fill={rating >= n ? 'currentColor' : 'none'} aria-hidden="true" />
          </label>)}</div>
        </fieldset>
        <label>First name or nickname (optional)
          <input type="text" maxLength={40} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label>Your review
          <textarea maxLength={500} required rows={4} value={message} onChange={e => setMessage(e.target.value)}
            placeholder="How did it fit and feel?" />
        </label>
        <p className={s.sub}>Send your review to the studio from your email app. You can attach a photo there. We check reviews before publishing.</p>
        <div className={s.controls}>
          <button type="submit" className={s.pill} disabled={!valid}>Continue to email <ArrowRight size={13} /></button>
          <button type="button" className={s.pill} disabled={!valid} onClick={async () => {
            try { await navigator.clipboard.writeText(body); setCopy('Copied'); }
            catch { setCopy('Select and copy your review below'); }
          }}>Copy review</button>
        </div>
        <div className={s.sub} role="status">{copy && copy + ' · '}{STUDIO_EMAIL}</div>
        {copy && copy !== 'Copied' && <textarea readOnly aria-label="Review to copy" value={body} onFocus={e => e.target.select()} />}
      </form>
    </dialog>
  </>;
}

function ReviewTile({ item }: { item: AtelierNote }) {
  const [full, setFull] = useState(false);
  const short = excerpt(item.text);
  const long = short !== item.text;
  return <article className={s.tile}>
    {item.photo && <CustomerPhoto item={item} />}
    <div className={s.copy}>
      <div className={s.meta}>
        <span className={s.stars} role="img" aria-label={item.rating + ' out of 5 stars'}>
          {numbers.map(n => <Star key={n} size={16} strokeWidth={1.3} fill={item.rating >= n ? 'currentColor' : 'none'} aria-hidden="true" />)}
        </span>
        <strong>{item.author?.trim() || 'Customer'}</strong>
        <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time>
      </div>
      <blockquote dir="auto">{full ? item.text : short}</blockquote>
      {long && <button className={'catalog-collections-link ' + s.expand} type="button" aria-expanded={full} onClick={() => setFull(!full)}>
        {full ? <>Show less <ChevronUp size={13} /></> : <>Read full review <ChevronDown size={13} /></>}
      </button>}
    </div>
  </article>;
}

function Carousel({ items, title, id, hasReviews }: {
  items: AtelierNote[]; title: string; id: string; hasReviews: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [all, setAll] = useState(false);
  const [single, setSingle] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 860px)');
    const update = () => setSingle(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const touch = useRef<[number,number] | null>(null);
  const width = single ? 1 : 2;
  const canPage = items.length > width;
  const visible = all || !canPage ? items : Array.from({ length: width }, (_, offset) => items[(index + offset) % items.length]);
  const move = (delta: number) => {
    setIndex(i => (i + delta + items.length) % items.length);
  };
  return <section id={hasReviews ? 'atelier-notes' : 'reviews'} className={'container-feya ' + s.section}
    aria-labelledby="atelier-heading" aria-roledescription="carousel">
    <div className={s.wrap}>
      <div className={s.bar}>
        <h2 className={s.label} id="atelier-heading">{items[0]?.studio ? 'TheFEYA · Selected reviews from other orders' : 'Selected customer reviews'}</h2>
        <div className={s.controls}>
          {canPage && <button className={'catalog-collections-link ' + s.action} type="button" aria-expanded={all}
            aria-controls="atelier-stories" onClick={() => { setIndex(0); setAll(!all); }}>
            {all ? <>Show less <ChevronUp size={13} /></> : <>View all {items.length} <ChevronDown size={13} /></>}
          </button>}
          {canPage && !all && <div className={s.nav} onKeyDown={e => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1); }
          }}>
            <button className="catalog-collections-link" type="button" aria-label="Previous review" onClick={() => move(-1)}><ArrowLeft size={14} /></button>
            <button className="catalog-collections-link" type="button" aria-label="Next review" onClick={() => move(1)}><ArrowRight size={14} /></button>
          </div>}
        </div>
      </div>
      <div className={s.stage} id="atelier-stories" aria-live="polite" aria-atomic="true"
        onTouchStart={e => {
          const t = e.touches[0];
          touch.current = e.touches.length === 1 && !(e.target as Element).closest('dialog') ? [t.clientX, t.clientY] : null;
        }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={e => {
          const start = touch.current;
          touch.current = null;
          if (!start || !canPage || all) return;
          const dx = e.changedTouches[0].clientX - start[0];
          const dy = e.changedTouches[0].clientY - start[1];
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
        }}>
        {visible.map(item => <ReviewTile key={item.date + item.text} item={item} />)}
      </div>
      <div className={s.after}>
        <WriteReview title={title} id={id} />
      </div>
    </div>
  </section>;
}

// Only mounted on this branch. Other deployments retain the storefront's original reviews.
export function AtelierPreview({ id, title, hasReviews, children }: {
  id: string; title: string; hasReviews: boolean; children: ReactNode;
}) {
  const [items, setItems] = useState<AtelierNote[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const token = previewLink(location.hash);
      let value = token;
      try { value ||= sessionStorage.getItem(storageKey) || undefined; } catch { /* Direct links still work. */ }
      if (!value) return;
      try {
        const { default: data } = await import('@/lib/atelierPreview.json');
        const sealed = (data as Record<string, string>)[id];
        if (!sealed) return;
        const reviews = await openNotes(id, value, sealed);
        if (cancelled) return;
        const withGuide = location.hash === '#review-tour' || location.hash.startsWith('#tour-');
        setItems(reviews);
        setError(false);
        try {
          sessionStorage.setItem(storageKey, value);
          if (token) history.replaceState(history.state, '', location.pathname + location.search + (withGuide ? '#review-tour' : '#reviews'));
        } catch { /* The fragment works without session storage. */ }
        if (token || withGuide || location.hash === '#reviews') requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!cancelled) document.getElementById('atelier-heading')?.closest('section')?.scrollIntoView({ block: 'center', behavior: 'instant' });
        }));
      } catch { if (!cancelled && token) setError(true); }
    }
    void load();
    window.addEventListener('hashchange', load);
    return () => { cancelled = true; window.removeEventListener('hashchange', load); };
  }, [id]);

  if (error) return <p id="reviews" className="container-feya" role="alert">This preview could not load. Reopen the original review link.</p>;
  if (!items.length) return <>
    {hasReviews && children}
    <section id={hasReviews ? undefined : 'reviews'} className={'container-feya ' + s.empty}>
      {!hasReviews && <h2 className={s.label}>Customer reviews</h2>}
      <WriteReview title={title} id={id} />
    </section>
  </>;
  return <>
    <Carousel items={items} id={id} title={title} hasReviews={hasReviews} />
    {hasReviews && children}
  </>;
}
