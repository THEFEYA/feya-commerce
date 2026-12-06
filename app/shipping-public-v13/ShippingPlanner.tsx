'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import {Check, ChevronDown, ChevronUp, Truck} from 'lucide-react';
import {StorefrontSelect} from '@/components/StorefrontSelect';
import {OrderDatePicker} from './OrderDatePicker';
import {EditorialPicture} from '@/components/EditorialPicture';
import {calculateCommerceDeliveryEstimate, type DeliveryDateWindow} from '@/lib/commerceDeliveryEstimate';
import {CHECKOUT_PRICING_V1 as rates, checkoutDeliveryCharges, type InternationalDeliveryMethod} from '@/lib/payments/pricing';
import {SHIPPING_TRANSIT_BUSINESS_DAYS} from '@/lib/payments/checkoutPolicyEvidence';
import styles from './shipping.module.css';

export type MakingOption = {name: string; min: number; max: number};
const calendar = {version_id: 'estimated-weekdays', working_weekdays: [1, 2, 3, 4, 5], holidays: []};
const kyivClock = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit'});
const displayDate = new Intl.DateTimeFormat('en-GB', {timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'});
const regionNames = new Intl.DisplayNames('en', {type: 'region'});
const money = (minor: number) => '€' + minor / 100;

function kyivToday() {
  const parts = Object.fromEntries(kyivClock.formatToParts(new Date()).map(part => [part.type, part.value]));
  return [parts.year, parts.month, parts.day].join('-');
}

function estimate(date: string, making: MakingOption, method: InternationalDeliveryMethod) {
  // A shopper chooses a civil date, rather than a checkout timestamp. Noon UTC
  // is the same civil day in Kyiv throughout the year and precedes this planner's cutoff.
  const [min, max] = SHIPPING_TRANSIT_BUSINESS_DAYS[method].split('–').map(Number);
  return calculateCommerceDeliveryEstimate({
    ready_at: date + 'T12:00:00Z', start_basis: 'preview_ready_now', specifications_ready: true,
    scheduling_time_zone: 'Europe/Kyiv', cutoff_local: '23:59',
    production_lines: [{line_id: 'piece', profile_version_id: 'product-page', duration: {...making, unit: 'business_days'}, calendar}],
    dispatch_calendar: calendar, transit: {profile_version_id: method, duration: {min, max, unit: 'business_days'}, calendar},
  });
}

function formatRange(window?: DeliveryDateWindow) {
  if (!window) return '—';
  const first = new Date(window.from + 'T12:00:00Z');
  const last = new Date(window.to + 'T12:00:00Z');
  return typeof displayDate.formatRange === 'function'
    ? displayDate.formatRange(first, last)
    : displayDate.format(first) + ' – ' + displayDate.format(last);
}

export function ShippingPlanner({makingOptions, costsCopy, payment}: {
  makingOptions: MakingOption[]; costsCopy: ReactNode; payment: ReactNode;
}) {
  const [today, setToday] = useState('');
  // null means follow today's date, including when a tab stays open overnight.
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [method, setMethod] = useState<InternationalDeliveryMethod>('express');
  const [makingIndex, setMakingIndex] = useState(1);
  const [designs, setDesigns] = useState('1');
  const [country, setCountry] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const sync = () => setToday(kyivToday());
    sync();
    const timer = window.setInterval(sync, 60000);
    window.addEventListener('focus', sync);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', sync); };
  }, []);
  const date = customDate ?? today;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today && date <= '9998-12-31';
  const domestic = country === 'UA';
  const timing = validDate ? estimate(date, makingOptions[makingIndex], domestic ? 'standard' : method) : null;
  const count = Number(designs);
  const validCount = designs.trim() !== '' && Number.isInteger(count) && count >= 1 && count <= rates.maxLines;
  const {shipping, handling, remote} = checkoutDeliveryCharges(domestic ? 'nova_poshta' : method, country, validCount ? count : 0);
  const serviceName = method === 'express' ? 'Express' : 'Standard';

  return <>
    <section className={styles.hero} aria-labelledby="shipping-title">
      <div className={styles.wrap}><div className={styles.heroCopy}>
        <h1 id="shipping-title">Shipping <em>&amp; Payment</em></h1>
        <p>Most pieces take 3–5 business days to make.</p>
        <a className={styles.pill} href="#delivery" onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          setToday(kyivToday()); setCustomDate(null); heading.current?.focus({preventScroll: true});
        }}>Check dates if I order today</a>
      </div></div>
      <div className={styles.heroImage}>
        <EditorialPicture src="/editorial/shipping/gold-rabbit-packing-closeup.webp" width={1800} height={600}
          mobileMaxWidth={700} mobileSizes="(max-width: 470px) 100vw, 470px" preload
          alt="A maker tucks tissue around a gold rabbit mask in an open kraft box."/>
      </div>
    </section>
    <div className={styles.wrap}>
      <div className={styles.grid}>
        <section className={styles.planner} aria-labelledby="delivery">
          <h2 id="delivery" ref={heading} tabIndex={-1}>Delivery dates</h2>
          {domestic ? <p className={styles.localService}><Truck size={20}/> Nova Poshta · Free</p> : <fieldset className={styles.switch}>
            <legend className="sr-only">Delivery service</legend>
            {(['standard', 'express'] as const).map(key =>
              <label key={key} className={styles.service}>
                <input type="radio" name="delivery-service" value={key} checked={method === key} onChange={() => setMethod(key)}/>
                <span>{method === key && <Check size={16} strokeWidth={2.2} aria-hidden="true"/>}
                  {key === 'standard' ? 'Standard' : 'Express'} <small>{money(rates.shippingMinor[key])}</small>
                </span>
              </label>
            )}
          </fieldset>}
          <div className={styles.fields}>
            <div className={styles.control}><span>Order date</span><OrderDatePicker value={date} min={today} onChange={setCustomDate}/></div>
            <div className={styles.control}><span>Making time <small>(business days)</small></span>
              <StorefrontSelect label="Making time" value={String(makingIndex)} onChange={value=>setMakingIndex(Number(value))}
                options={makingOptions.map((option,i)=>({value:String(i),label:option.min+'–'+option.max+' · '+option.name}))}/>
            </div>
          </div>
          {today && !validDate && <p className={styles.feedback}>Choose today or a later date to see an estimate.</p>}
          <dl className={styles.dates} aria-live="polite" aria-atomic="true">
            <div><dt>Estimated dispatch</dt><dd>{formatRange(timing?.dispatch)}</dd></div>
            {!domestic && <div><dt>Estimated arrival</dt><dd>{formatRange(timing?.estimated_arrival)}</dd></div>}
          </dl>
          {domestic ? <p className={styles.note}>Nova Poshta delivers within Ukraine after dispatch.</p> : <p className={styles.note}>{serviceName} takes {SHIPPING_TRANSIT_BUSINESS_DAYS[method]} business days after dispatch.{method === 'express' && ' Includes priority preparation.'}</p>}
          <details className={styles.estimateHelp}><summary>How dates are estimated</summary>
            <p>Use the making time on the product page. For pieces shipped together, choose the longest making time. For custom designs, count from approval of the final details. We count working days in Kyiv from the next weekday for weekend orders. Holidays and customs can extend delivery.</p>
          </details>
        </section>
        <div className={styles.commerce}>
          <section aria-labelledby="shipping-costs">
            <h2 id="shipping-costs">Shipping costs</h2>
            <div className={styles.costControls}>
              <div className={styles.control}><label htmlFor="design-count">Different designs</label>
                <div className={styles.stepper}>
                  <input id="design-count" type="number" inputMode="numeric" min={1} max={rates.maxLines} step={1} value={designs}
                    aria-invalid={!validCount} onFocus={event=>event.target.select()} onChange={event=>setDesigns(event.target.value)}/>
                  <button type="button" aria-label="Increase designs" disabled={validCount && count>=rates.maxLines}
                    onClick={()=>setDesigns(String(Math.min(rates.maxLines,validCount?count+1:1)))}><ChevronUp size={16}/></button>
                  <button type="button" aria-label="Decrease designs" disabled={validCount && count<=1}
                    onClick={()=>setDesigns(String(Math.max(1,validCount?count-1:1)))}><ChevronDown size={16}/></button>
                </div>
              </div>
              <div className={styles.control}><span>Destination</span>
                <StorefrontSelect label="Destination" value={country} onChange={setCountry}
                  options={[{value:'',label:'Other countries'},...rates.remoteCountries.map(code=>({value:code,label:regionNames.of(code)||code})),{value:'UA',label:'Ukraine'}]}/>
              </div>
            </div>
            {domestic ? <p className={styles.note}>Shipping and handling within Ukraine are free for every order.</p> : costsCopy}
            <p className={styles.total} aria-live="polite">Shipping &amp; handling <strong>{validCount ? money(shipping + handling + remote) : '—'}</strong></p>
            {!validCount && <p className={styles.feedback}>Enter 1–{rates.maxLines} different designs.</p>}
          </section>
          {payment}
        </div>
      </div>
    </div>
  </>;
}
