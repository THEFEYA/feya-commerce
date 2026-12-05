'use client';

import {useState} from 'react';
import {ArrowUpRight, Search} from 'lucide-react';
import styles from './shipping.module.css';

const tracker = 'https://t.17track.net/en';

export function TrackingLookup() {
  const [number, setNumber] = useState('');
  const trimmed = number.trim();
  const url = trimmed ? tracker + '#nums=' + encodeURIComponent(trimmed) : tracker;
  return <form className={styles.lookup} action={url} target="_blank" rel="noopener noreferrer" method="get" aria-label="Track a parcel">
    <label className="sr-only" htmlFor="parcel-number">Tracking number from your dispatch email</label>
    <input id="parcel-number" type="text" placeholder="Tracking number" autoComplete="off" autoCapitalize="none"
      spellCheck={false} maxLength={50} value={number} onChange={event => setNumber(event.target.value)} />
    <button className={styles.pill} type="submit"><Search size={16} aria-hidden="true"/>Track with 17TRACK<ArrowUpRight size={14} aria-hidden="true"/></button>
  </form>;
}
