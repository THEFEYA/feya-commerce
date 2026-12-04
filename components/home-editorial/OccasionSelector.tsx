'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { HomeEditorialEvent } from '@/lib/homeEditorialCatalog';
import { CollectionButton, EditorialPiece } from './EditorialPieces';
import s from './homeEditorial.module.css';

const wings = '/assets/home-editorial/events-wings.webp';
const occasionArt = {
  showgirl: { heading: 'Made for the spotlight', thumb: wings },
  pole: { heading: 'Dressed for the spin', thumb: '/editorial/home-couture/go-go-dancer-card-cutout-v1.webp' },
  carnival: { heading: 'Made for the parade', thumb: '/editorial/home-couture/carnival-card-cutout-v1.webp' },
  halloween: { heading: 'After dark', thumb: '/editorial/cosplay-looks/gold-horned-corset-coral.webp' },
} as const;

export function OccasionSelector({ events }: { events: HomeEditorialEvent[] }) {
  const [selected, setSelected] = useState<HomeEditorialEvent['key']>('showgirl');
  const active = events.find(event => event.key === selected) ?? events[0];
  if (!active) return null;

  return (
    <div className={s.occasions} data-home-block="occasions">
      <div className={s.choices}>
        {(['Performance', 'Events'] as const).map(group => (
          <div className={s.choiceGroup} role="group" aria-label={group} key={group}>
            <span className={s.groupName} aria-hidden="true">{group}</span>
            {events.filter(event => event.group === group).map(event => (
              <button type="button" className={s.choice} key={event.key} aria-pressed={event.key === active.key}
                aria-controls="home-occasion-selection" onClick={() => setSelected(event.key)}>
                <span className={s.avatar}>
                  <Image src={event.key === 'showgirl' || event.key === 'carnival' ? occasionArt[event.key].thumb : event.pieces[0]?.image || occasionArt[event.key].thumb}
                    alt="" fill sizes="44px" />
                </span>
                {event.label}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div id="home-occasion-selection" className={s.occasionSelection}>
        <div className={s.spotlight}>
          <Image className={s.wings} src={wings} alt="Performer in a red and gold sculptural costume with white wings" fill sizes="(max-width: 650px) 92vw, (max-width: 1050px) 62vw, 44vw" />
          <div className={s.spotlightCopy}>
            <h3 aria-live="polite">{occasionArt[active.key].heading}</h3>
            <CollectionButton href={active.href} label={`Explore the ${active.label} collection`}>Explore collection</CollectionButton>
          </div>
        </div>
        {active.pieces.length > 0 && <div className={s.eventPieces} aria-label={`${active.label} looks`}>
          {active.pieces.map(piece => <EditorialPiece key={piece.id} piece={piece} />)}
        </div>}
      </div>
    </div>
  );
}
