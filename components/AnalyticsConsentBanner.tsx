'use client';

import {useEffect,useState} from 'react';
import {getAnalyticsConsent,setAnalyticsConsent} from '@/lib/measurementClient';
import type {FeyaAnalyticsConsent} from '@/lib/measurementContract';

export function AnalyticsConsentPreferences({enabled}:{enabled:boolean}){
  const [consent,setConsent]=useState<FeyaAnalyticsConsent>('unset');

  useEffect(()=>{
    setConsent(getAnalyticsConsent());
  },[]);

  if(!enabled)return <p className="text-[14px] leading-6 text-[var(--bone-dim)]">Optional analytics are not active in the current storefront configuration.</p>;

  const choose=(value:'granted'|'denied')=>{
    setAnalyticsConsent(value);
    setConsent(value);
  };

  return <div>
    <p className="text-[14px] leading-6 text-[var(--bone-dim)]">
      Current analytics choice: <span className="text-bone">{consent==='granted'?'Allowed':consent==='denied'?'Declined':'Not chosen'}</span>.
    </p>
    <div className="mt-4 flex flex-wrap gap-3">
      <button type="button" className="btn-chrome" onClick={()=>choose('granted')}>Allow analytics</button>
      <button type="button" className="btn-ghost" onClick={()=>choose('denied')}>Decline analytics</button>
    </div>
  </div>;
}
