'use client';

import {useRef, type MouseEvent} from 'react';
import {ArrowUpRight, X} from 'lucide-react';
import Image from 'next/image';
import styles from './studio.module.css';

const sheet = '/editorial/about/bonded-leather-guide.webp';

export function MaterialGuide() {
  const dialog = useRef<HTMLDialogElement>(null);

  function openGuide(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return;
    event.preventDefault();
    dialog.current.showModal();
  }

  return <>
    <a className={styles.inlineLink} href={sheet} onClick={openGuide} aria-haspopup="dialog">
      Explore the bonded edge <ArrowUpRight size={14} aria-hidden="true"/>
    </a>
    <dialog
      ref={dialog} className={styles.guide} aria-labelledby="material-guide-heading"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    >
      <div className={styles.guideContent}>
        <div className={styles.guideHeader}>
          <h2 id="material-guide-heading">The FEYA material guide</h2>
          <button type="button" aria-label="Close material guide" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </div>
        <Image src={sheet} width={1122} height={1402} unoptimized
          alt="Gold and silver mirror vegan leather have a smooth face and a soft, grained reverse. Two bonded layers help the gold rabbit mask keep its shape. The sample is about 2 mm thick. Wipe with a damp cloth. Do not wash."/>
      </div>
    </dialog>
  </>;
}
