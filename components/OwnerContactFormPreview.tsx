'use client';
import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {Check,ChevronDown,Mail} from 'lucide-react';
import {ORDER_HELP_HASH,ORDER_QUESTION,STUDIO_EMAIL,STUDIO_TOPICS,studioEnquiryMailto,takeSupportOrderNumber,type StudioTopic} from '@/lib/studioEnquiry';
import s from './ContactCompact.module.css';

const TOPIC_CHOICES: readonly (StudioTopic | null)[] = [null,...STUDIO_TOPICS];
const topicLabel=(topic:StudioTopic | null)=>topic?.label ?? 'No topic';

function TopicPicker({topic,onChange}:{topic:StudioTopic | null;onChange:(topic:StudioTopic | null)=>void}){
  const id=useId();
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(0);
  const selected=TOPIC_CHOICES.findIndex(item=>item?.label===topic?.label);

  useEffect(()=>{
    if(!open)return;
    const dismiss=(event:PointerEvent)=>{
      if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);
    };
    document.addEventListener('pointerdown',dismiss);
    const node=list.current;
    const card=root.current?.closest('#order-help');
    const measure=()=>{
      if(!node||!card||!trigger.current)return;
      const available=card.getBoundingClientRect().bottom-trigger.current.getBoundingClientRect().bottom-13;
      node.style.maxHeight=Math.max(80,Math.min(260,Math.floor(available)))+'px';
    };
    measure();
    const observer=new ResizeObserver(measure);
    if(card)observer.observe(card);
    if(trigger.current)observer.observe(trigger.current);
    window.addEventListener('resize',measure);
    node?.focus({preventScroll:true});
    const selectedOption=node?.querySelector<HTMLElement>('[aria-selected="true"]');
    if(node&&selectedOption&&selectedOption.getBoundingClientRect().bottom>node.getBoundingClientRect().bottom)
      node.scrollTop+=selectedOption.getBoundingClientRect().bottom-node.getBoundingClientRect().bottom+6;
    return()=>{
      observer.disconnect();
      window.removeEventListener('resize',measure);
      document.removeEventListener('pointerdown',dismiss);
    };
  },[open]);
  function show(index=selected){setActive(index<0?0:index);setOpen(true);}
  function choose(index:number){
    const value=TOPIC_CHOICES[index];
    if(value===undefined)return;
    onChange(value);setOpen(false);trigger.current?.focus({preventScroll:true});
  }
  function move(index:number){
    const next=(index+TOPIC_CHOICES.length)%TOPIC_CHOICES.length;
    setActive(next);
    const node=list.current;
    const option=node?.querySelector<HTMLElement>('[data-topic-index="'+next+'"]');
    if(node&&option){
      const bounds=node.getBoundingClientRect(), item=option.getBoundingClientRect();
      if(item.top<bounds.top)node.scrollTop+=item.top-bounds.top-6;
      else if(item.bottom>bounds.bottom)node.scrollTop+=item.bottom-bounds.bottom+6;
    }
  }
  function key(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Tab'){trigger.current?.focus({preventScroll:true});setOpen(false);return;}
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);trigger.current?.focus();return;}
    if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(active);return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'||event.key==='Home'||event.key==='End'){
      event.preventDefault();
      move(event.key==='Home'?0:event.key==='End'?TOPIC_CHOICES.length-1:active+(event.key==='ArrowDown'?1:-1));return;
    }
    if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
      const offset=TOPIC_CHOICES.findIndex((_,i)=>topicLabel(TOPIC_CHOICES[(active+1+i)%TOPIC_CHOICES.length]).toLowerCase().startsWith(event.key.toLowerCase()));
      if(offset!==-1){event.preventDefault();move(active+1+offset);}
    }
  }
  return <div ref={root} className={s.topicRoot} onBlur={event=>{
    if(event.relatedTarget instanceof Node&&!event.currentTarget.contains(event.relatedTarget))setOpen(false);
  }}>
    <div id={id+'-label'} className={s.label}>What can we help with?</div>
    <button ref={trigger} id={id+'-trigger'} type="button" className={'feya-config-trigger '+s.topicTrigger}
      style={{marginTop:5}} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id+'-list':undefined}
      aria-labelledby={id+'-label '+id+'-value'} onClick={()=>open?setOpen(false):show()}
      onKeyDown={event=>{
        if(event.key==='ArrowDown'||event.key==='ArrowUp'||event.key==='Home'||event.key==='End'){
          event.preventDefault();show(event.key==='Home'?0:event.key==='End'?TOPIC_CHOICES.length-1:selected);
        }
      }}>
      <span id={id+'-value'}>{topic?.label ?? 'Select a topic (optional)'}</span><ChevronDown size={16} aria-hidden="true" style={{transform:open?'rotate(180deg)':undefined}}/>
    </button>
    {open&&<div ref={list} id={id+'-list'} role="listbox" aria-labelledby={id+'-label'} aria-activedescendant={id+'-option-'+active} tabIndex={-1}
      className={'feya-config-menu '+s.topicList} onKeyDown={key}>
      {[false,true].map(isOrder=><div key={String(isOrder)} role="group" aria-label={isOrder?'An existing order':'General enquiries'} className={s.topicGroup}>
        <p aria-hidden="true" className={s.topicGroupLabel}>{isOrder?'An existing order':'General enquiries'}</p>
        {TOPIC_CHOICES.map((item,index)=>Boolean(item?.order)===isOrder?<div key={topicLabel(item)}
          id={id+'-option-'+index} role="option" aria-selected={topic?.label===item?.label} data-topic-index={index} data-active={active===index}
          className={'feya-config-option '+(topic?.label===item?.label?'feya-config-option-active ':'')+s.topicOption}
          onClick={()=>choose(index)}>
          <span>{topicLabel(item)}</span>{topic?.label===item?.label&&<Check size={15} aria-hidden="true"/>}
        </div>:null)}
      </div>)}
    </div>}
  </div>;
}

export function OwnerContactFormPreview(){
  const [topic,setTopic]=useState<StudioTopic | null>(null);
  const [orderNumber,setOrderNumber]=useState('');
  const [message,setMessage]=useState('');
  const [attempted,setAttempted]=useState(false);

  useEffect(()=>{
    function enter(){
      const number=takeSupportOrderNumber();
      if(window.location.hash!==ORDER_HELP_HASH)return;
      setTopic(ORDER_QUESTION);
      if(number)setOrderNumber(number);
    }
    enter();
    window.addEventListener('hashchange',enter);
    return()=>window.removeEventListener('hashchange',enter);
  },[]);

  return <>
    <div id="studio-enquiry-fields" className={s.form} role="group" aria-label="Prepare email to TheFEYA">
      <TopicPicker topic={topic} onChange={value=>{setTopic(value);setAttempted(false);}}/>
      {topic?.order&&<label className={s.label}>Order number (optional)
        <input className={s.field} maxLength={14} autoComplete="off" value={orderNumber}
          onChange={event=>{setOrderNumber(event.target.value);setAttempted(false);}} placeholder="FEYA-123456" autoCapitalize="characters" spellCheck={false}/>
      </label>}
      <label className={s.label}>Your message
        <textarea className={s.field} rows={3} maxLength={1800} aria-describedby="contact-topic-hint"
          value={message} onChange={event=>{setMessage(event.target.value);setAttempted(false);}}/>
      </label>
      <p id="contact-topic-hint" className={s.hint} aria-live="polite">{topic?.hint ?? 'Tell us how we can help.'}</p>
      <div className={s.formActions}>
        <button type="button" onClick={()=>{setAttempted(true);window.location.assign(studioEnquiryMailto(topic,orderNumber,message));}}
          data-testid="contact-email-prepare" className={s.outlineButton}>
          <Mail size={15} aria-hidden="true"/> Send
        </button>
        <p className={s.formStatus} role="status">{attempted?<>Send the message from your email app. If it didn’t open, write to <a href={'mailto:'+STUDIO_EMAIL}>{STUDIO_EMAIL}</a>.</>:'You can review and send the message in your email app.'}</p>
      </div>
    </div>
    <noscript><style>{'#studio-enquiry-fields{display:none}'}</style>
      <p className={s.muted}>Email the studio at <a href={'mailto:'+STUDIO_EMAIL}>{STUDIO_EMAIL}</a>. Include your order number if you have it.</p>
    </noscript>
    <p className={s.withdrawal}><a href="/returns#withdrawal-notice">Give notice of withdrawal to the seller</a></p>
  </>;
}
