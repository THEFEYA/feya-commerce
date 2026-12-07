'use client';
import {useState} from 'react';
import {ExternalLink,MapPin,MousePointerClick} from 'lucide-react';
import s from './ContactCompact.module.css';

/** Owner-approved Google Business Place IDs (11 October 2026).
 * The official query_place_id anchors the business profile link unambiguously.
 */
const LOCATIONS={
  kyiv:{query:'Фея-Портупея, Харківське шосе, 19, Київ, Україна',placeId:'ChIJBWr-l83F1EARiaqJ10nf3mA',label:'Feya Portupeya · Kyiv showroom'},
  'us-warehouse':{query:'Ship2C Seller Online LLC, 635 Somers Ave, Trevose, PA 19053, USA',placeId:'ChIJQZawTZytxokRn5f9xm8D7xg',label:'Ship2C / Seller Online LLC · Pennsylvania fulfillment facility'},
} as const;

export function OwnerLocationMapPreview({location,compact=false}:{location:keyof typeof LOCATIONS;compact?:boolean}){
  // The public route retains click-to-consent behavior for GDPR.
  const [loaded,setLoaded]=useState(process.env.NEXT_PUBLIC_FEYA_OWNER_V2_COPY_REVIEW==='1');
  const data=LOCATIONS[location];
  const external='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(data.query)+'&query_place_id='+encodeURIComponent(data.placeId);
  const embed='https://maps.google.com/maps?q='+encodeURIComponent(data.query)+'&z=16&hl=en&output=embed';
  return <div className={compact?s.mapWrap:'mt-4 min-w-0 max-w-full'} aria-label={data.label}>
    <div className={compact?s.mapFrame:'relative aspect-[16/9] min-h-[205px] min-w-0 max-w-full overflow-hidden rounded-xl border border-white/[.16] bg-[radial-gradient(ellipse_at_center,rgba(70,70,80,.27),rgba(16,16,20,.98))]'}>
      {loaded?<iframe title={data.label+' — interactive Google Maps'} src={embed} loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="absolute inset-0 block h-full w-full max-w-full border-0"/>
        :<div className={compact?s.mapPlaceholder:'flex h-full flex-col items-center justify-center gap-4 p-6 text-center'}>
          <MapPin size={compact?30:28} className="text-[#d4b26a]" aria-hidden="true"/>
          <p className={compact?undefined:'max-w-xs text-[13px] leading-6 text-[var(--bone-dim)]'}>{!compact&&'Interactive map with zoom and pan. '}Google Maps loads only after you choose to show it.</p>
          <button type="button" onClick={()=>setLoaded(true)}
            className={compact?s.outlineButton+' '+s.mapButton:'inline-flex min-h-11 items-center gap-2 rounded-lg border border-[rgba(212,178,106,.48)] px-4 text-[13px] text-[#f7f3ec] hover:bg-white/[.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4b26a]'}>
            <MousePointerClick size={16} aria-hidden="true"/> Load interactive map
          </button>
        </div>}
    </div>
    <a className={compact?s.mapLink:'mt-3 inline-flex items-center gap-2 text-[12px] text-[#e1c681] underline underline-offset-4 hover:text-[#f7f3ec]'}
      href={external} target="_blank" rel="noopener noreferrer">
      Open location in Google Maps <ExternalLink size={12} aria-hidden="true"/>
    </a>
    {loaded?<p className={compact?s.muted:'mt-2 text-[11px] leading-5 text-[#918b84]'}>Interactive Google Maps · scroll or pinch to zoom. Google may process map usage data.</p>:null}
  </div>;
}
