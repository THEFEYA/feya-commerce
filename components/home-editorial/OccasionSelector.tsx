'use client';

import Image, { getImageProps } from 'next/image';
import { useRef, useState } from 'react';
import type { HomeEditorialEvent } from '@/lib/homeEditorialCatalog';
import { CollectionButton, EditorialPiece, editorialPieceSizes } from './EditorialPieces';
import s from './homeEditorial.module.css';

const heroSizes = '(max-width: 650px) 94vw, (max-width: 740px) 52vw, (min-width: 1760px) 680px, 40vw';
const portraitSizes = '(max-width: 650px) 72vw, (max-width: 1050px) 34vw, 430px';
const imageSizes = (key: HomeEditorialEvent['key']) => key === 'showgirl' ? heroSizes : portraitSizes;
const occasionArt = {
  showgirl: { heading: 'Made for the spotlight', image: '/assets/home-editorial/events-showgirl.webp', position: '52% 2%', alt: 'Performer in a red and gold sculptural costume with white wings' },
  pole: { heading: 'Dressed for the spin', image: '/assets/home-editorial/events-pole.webp', position: '50% 5%', alt: 'Pole dancer wearing a sculpted silver top and skirt at a brass pole' },
  carnival: { heading: 'Made for the parade', image: '/assets/home-editorial/events-carnival.webp', position: '50% 4%', alt: 'Carnival performer in gold shoulder armor and a white cape at a street parade' },
  halloween: { heading: 'After dark', image: '/assets/home-editorial/events-halloween.webp', position: '50% 1%', alt: 'Performer with crossed arms, skull makeup and a gold halo wearing the Black Goth costume' },
} as const;

export function OccasionSelector({ events }: { events: HomeEditorialEvent[] }) {
  const [selected, setSelected] = useState<HomeEditorialEvent['key']>('showgirl');
  const warmed = useRef(new Set<HomeEditorialEvent['key']>());
  const active = events.find(event => event.key === selected) ?? events[0];
  if (!active) return null;
  const art = occasionArt[active.key];

  function warmSelection(event: HomeEditorialEvent) {
    if (event.key === selected || warmed.current.has(event.key)) return;
    warmed.current.add(event.key);
    const photos = [{src: occasionArt[event.key].image, sizes: imageSizes(event.key)},
      ...event.pieces.map(piece => ({src: piece.image, sizes: editorialPieceSizes}))];
    for (const {src, sizes} of photos) {
      const {props} = getImageProps({src, sizes, alt: '', fill: true});
      const image = new window.Image();
      image.sizes = sizes;
      if (props.srcSet) image.srcset = props.srcSet;
      image.src = props.src;
    }
  }

  return (
    <div className={s.occasions} data-home-block="occasions">
      <div className={s.choices}>
        {(['Performance', 'Events'] as const).map(group => (
          <div className={s.choiceGroup} role="group" aria-label={group} key={group}>
            <span className={s.groupName} aria-hidden="true">{group}</span>
            {events.filter(event => event.group === group).map(event => (
              <button type="button" className={s.choice} key={event.key} aria-pressed={event.key === active.key}
                aria-controls="home-occasion-selection" onPointerEnter={() => warmSelection(event)}
                onFocus={() => warmSelection(event)} onClick={() => setSelected(event.key)}>
                <span className={s.avatar}>
                  <Image src={occasionArt[event.key].image} alt="" fill sizes="44px" />
                </span>
                {event.label}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div id="home-occasion-selection" className={s.occasionSelection}>
        <div className={s.spotlight} data-occasion={active.key}>
          <div className={s.spotlightArt}>
            <Image key={art.image} src={art.image} alt={art.alt} fill sizes={imageSizes(active.key)} style={{objectFit: 'cover', objectPosition: art.position}} />
          </div>
          <div className={s.spotlightCopy}>
            <h3 aria-live="polite">{art.heading}</h3>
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
