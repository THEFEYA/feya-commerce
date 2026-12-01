'use client';

import {useState} from 'react';

// The whole intro is always in the server HTML (search engines read all of it).
// On phones it is clamped to three lines so the edits and the catalog stay near the top.
export function CollectionIntroText({text}:{text:string}){
  const [open,setOpen]=useState(false);
  return <div className="mt-5 lg:mt-6">
    <p
      data-testid="collection-intro"
      className={`max-w-3xl text-[15px] leading-[1.6] text-[#aaa2a0] lg:text-[16px] lg:leading-7 ${open?'':'line-clamp-3 sm:line-clamp-none'}`}
    >{text}</p>
    {open?null:<button
      type="button"
      onClick={()=>setOpen(true)}
      className="mt-2 min-h-[44px] text-[11px] uppercase tracking-[0.16em] text-[var(--gold)] sm:hidden"
      aria-label="Read the full collection introduction"
    >Read more</button>}
  </div>;
}
