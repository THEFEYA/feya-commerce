'use client';

import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {ChevronDown} from 'lucide-react';

const MobileInfoEnabled=createContext(false);

export function OwnerPdpMobileInfoScope({children}:{children:ReactNode}){
  return <MobileInfoEnabled.Provider value={true}>{children}</MobileInfoEnabled.Provider>;
}

export function OwnerPdpMobileInfoToggle(){
  const enabled=useContext(MobileInfoEnabled);
  const pathname=usePathname();
  const button=useRef<HTMLButtonElement>(null);
  // The server-rendered information stays readable until its own panel hydrates.
  const [expanded,setExpanded]=useState<boolean|null>(null);
  const interactive=enabled&&expanded!==null;

  useEffect(()=>{
    if(enabled)setExpanded(false);
  },[enabled,pathname]);

  useEffect(()=>{
    const host=button.current?.parentElement;
    if(!interactive||!host)return;
    const openForFragment=()=>{
      const fragment=window.location.hash.slice(1);
      if(fragment && host.querySelector('#'+CSS.escape(fragment)))setExpanded(true);
    };
    openForFragment();
    window.addEventListener('hashchange',openForFragment);
    return ()=>window.removeEventListener('hashchange',openForFragment);
  },[interactive,pathname]);

  if(!interactive)return null;
  return <button ref={button} type="button"
    className="owner-mobile-pdp-info-trigger"
    aria-expanded={expanded===true}
    onClick={()=>setExpanded(value=>!value)}>
    <span>Additional information</span>
    <ChevronDown size={19} strokeWidth={1.6} aria-hidden="true"/>
  </button>;
}
