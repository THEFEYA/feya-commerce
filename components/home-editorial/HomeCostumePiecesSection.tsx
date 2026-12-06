'use client';

import {useEffect, useRef, type ComponentPropsWithoutRef} from 'react';

export function HomeCostumePiecesSection({id, ...props}: ComponentPropsWithoutRef<'section'> & {id: string}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (location.hash !== `#${id}`) return;
    // The browser can resolve the fragment while this streamed section is still hidden.
    const frame = requestAnimationFrame(() => {
      const section = ref.current;
      if (section && window.scrollY === 0 && section.getBoundingClientRect().top >= window.innerHeight) {
        section.scrollIntoView({block: 'start', behavior: 'instant'});
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);

  return <section ref={ref} id={id} {...props}/>;
}
