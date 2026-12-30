'use client';

import {publicProductPath} from '@/lib/productPublicPath';
import {ROMANIAN_TERMS_URL, romanianProductUrl} from '@/lib/romanianMarketInfo';
import Link from 'next/link';
import Image from 'next/image';
import {CartSavedColourPicker} from './CartSavedColourPicker';
import {CartFitChoice} from './CartFitChoice';
import {replaceSavedCartColour, replaceSavedCartSize} from '@/lib/cartColourSelection';
import type {CartColourChoice, CartColourRecovery} from '@/lib/payments/cartColourRecovery';
import {colorChoiceLabel} from '@/lib/bonanzaColorChoices';
import {useEffect,useMemo,useRef,useState} from 'react';
import {
  ArrowRight,Check,Clock3,LockKeyhole,Minus,Package,Plus,ShieldCheck,
  ShoppingBag,Trash2,Truck,
} from 'lucide-react';
import {
  OWNER_CART_STORAGE_KEY,OWNER_BAG_COUNT_STORAGE_KEY,
  OWNER_CART_COUNTRIES,ownerCartAddressRegions,
  ownerCartVisualTotals,ownerCartPreviewExtraEstimate,parseOwnerCartStorage,
  requiresPaidCustomMeasurements,selectedPaidCustomMeasurementIds,toggleOptionalCustomMeasurement,
  type OwnerCartPreviewItem,
} from '@/lib/commerceOwnerCartReview';
import {
  checkoutApi,newIdempotencyKey,redirectToProvider,rememberPendingCheckout,submitProviderForm,
  type QuoteResult,
} from '@/lib/payments/checkoutBrowser';
import {trackCartStageOnce,trackMeasurementEvent} from '@/lib/measurementClient';
import {checkoutUsesPostalCode, checkoutPostalCodeValid, saudiShortAddressValid} from '@/lib/payments/checkoutAddress';
import {formatMinor, fromEurMinor, isPaymentCurrency, paymentCurrenciesFor, type PaymentCurrency} from '@/lib/payments/marketMoney';
import {CHECKOUT_PRICING_V1, type InternationalDeliveryMethod} from '@/lib/payments/pricing';
import {StorefrontSelect} from './StorefrontSelect';
import {PayPalBuyerMethods} from './checkout/PayPalBuyerMethods';
import type {HostedOrder} from '@/lib/payments/paypalWebSdk';
import type {CheckoutWallet} from '@/lib/payments/checkoutRequest';
import styles from './PurchaseBag.module.css';
import {SHIPPING_TRANSIT_BUSINESS_DAYS} from '@/lib/payments/checkoutPolicyEvidence';
import {buildBeginCheckoutMeasurement,cartQuoteEvent,type CartFunnelEvent} from '@/lib/measurementContract';

type ContactForm={
  first_name:string;last_name:string;email:string;phone:string;
  country:string;region:string;city:string;postal_code:string;short_address:string;
  address_line1:string;address_line2:string;order_comment:string;
};
const blank:ContactForm={
  first_name:'',last_name:'',email:'',phone:'',country:'',region:'',
  city:'',postal_code:'',short_address:'',address_line1:'',address_line2:'',order_comment:'',
};
const labels=new Intl.DisplayNames(['en'],{type:'region'});
const euGuaranteeCountries=new Set('AT BE BG HR CY CZ DE DK EE ES FI FR GR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' '));
const euGuaranteeLanguages:Readonly<Record<string,string>>={AT:'de',DE:'de',NL:'nl'};
const guaranteeLinkStyle='inline-flex min-h-6 items-center text-bone underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4b26a]';
const countryOptions=OWNER_CART_COUNTRIES.map(code=>({
  value:code, label:labels.of(code)||code, searchTerms:code==='UA'?['Україна','Украина']:undefined,
})).sort((a,b)=>a.label.localeCompare(b.label,'en'));

const fieldStyle=styles.field+' min-h-11 w-full rounded-lg border border-[rgba(216,214,211,.20)] bg-[#141418] px-3.5 py-3 text-[14px] text-[#f7f3ec] outline-none placeholder:text-[#7d7572] focus:border-[#d4b26a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d4b26a]';
const cardStyle='rounded-[16px] border border-[rgba(216,214,211,.15)] bg-[rgba(255,255,255,.025)] p-5 sm:p-7';
const labelStyle='flex flex-col gap-1.5 text-[12px] font-medium text-[#d8d1c5]';

function RequiredMark(){
  return <><span aria-hidden="true" className="mr-1 inline-block font-semibold text-[#d4b26a] drop-shadow-[0_0_5px_rgba(212,178,106,.38)]">*</span><span className="sr-only">Required: </span></>;
}

function safeStorageRead():{items:OwnerCartPreviewItem[];invalid_count:number}{
  try{
    const stored=window.localStorage.getItem(OWNER_CART_STORAGE_KEY);
    return parseOwnerCartStorage(stored?JSON.parse(stored):[]);
  }catch{return{items:[],invalid_count:1};}
}

export function CartOwnerLiveReviewClient(){
  const [hydrated,setHydrated]=useState(false);
  const [items,setItems]=useState<OwnerCartPreviewItem[]>([]);
  const [invalidCount,setInvalidCount]=useState(0);
  const [editingFits, setEditingFits] = useState<string[]>([]);
  const [storageIssue,setStorageIssue]=useState('');
  const [internationalMethod,setMethod]=useState<InternationalDeliveryMethod>('standard');
  const [form,setForm]=useState<ContactForm>(blank);
  const [currencyChoices, setCurrencyChoices] = useState<Partial<Record<string, PaymentCurrency>>>({});
  const availableCurrencies = paymentCurrenciesFor(form.country);
  const preferenceKey = ['SE','CA','HU','MX','NZ'].includes(form.country) ? form.country : 'default';
  const preferred = currencyChoices[preferenceKey] ?? (form.country === 'CA' ? currencyChoices.default : undefined);
  const paymentCurrency = preferred && availableCurrencies.includes(preferred) ? preferred : availableCurrencies[0];
  const currency = (minor:number) => formatMinor(minor, paymentCurrency);
  const fromCatalog = (minor:number) => fromEurMinor(minor, paymentCurrency);
  const domestic=form.country==='UA';
  const method=domestic?'nova_poshta':internationalMethod;
  const deliveryLabel=domestic?'Nova Poshta':method==='express'?'Express Shipping':'Standard Shipping';
  const [acceptedTerms,setAcceptedTerms]=useState(false);
  const [marketingConsent,setMarketingConsent]=useState(false);
  // Owner visual-only selectable EUR proposals, never authorized payable prices.
  const [extras,setExtras]=useState<string[]>([]);
  const [extrasOpen,setExtrasOpen]=useState(false);
  const [giftMessage,setGiftMessage]=useState('');
  const [wearerByItem,setWearerByItem]=useState<Record<string,'men'|'women'>>({});
  const [coupon,setCoupon]=useState('');
  const [couponNotice,setCouponNotice]=useState(false);
  const toggleExtra=(id:string)=>setExtras(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  // Live checkout: availability and totals are decided by the server, never by this page.
  const [availability,setAvailability]=useState<'loading'|'active'|'inactive'|'unavailable'>('loading');
  const [statusAttempt,setStatusAttempt]=useState(0);
  const [paypalOrdersActive,setPayPalOrdersActive]=useState(false);
  const checkoutActive=availability==='active';
  const checkoutInactive=availability==='inactive';
  const [quoteLoading,setQuoteLoading]=useState(false);
  const [paying,setPaying]=useState(false);
  const [payError,setPayError]=useState('');
  const [alternateOrder,setAlternateOrder]=useState<HostedOrder | null>(null);
  const quoteSeq=useRef(0);
  const [quoteRefresh,setQuoteRefresh]=useState(0);
  const beginCheckoutTracked=useRef(false);
  const reportedCartStages=useRef(new Set<CartFunnelEvent>());

  useEffect(()=>{
    let alive=true;
    const timeout=window.setTimeout(()=>{if(alive)setAvailability('unavailable');},10000);
    checkoutApi.status().then(state=>{
      if(!alive)return;
      setPayPalOrdersActive(state.ok && state.checkout_active && state.engine==='paypal_checkout');
      if(state.ok===false||state.storage_ready===false||typeof state.checkout_active!=='boolean')setAvailability('unavailable');
      else setAvailability(state.checkout_active?'active':'inactive');
    }).catch(()=>{if(alive)setAvailability('unavailable');})
      .finally(()=>window.clearTimeout(timeout));
    return()=>{alive=false;window.clearTimeout(timeout);};
  },[statusAttempt]);

  useEffect(()=>{
    const sync=()=>{
      const parsed=safeStorageRead();
      setItems(parsed.items);setInvalidCount(parsed.invalid_count);
      setHydrated(true);
      return parsed.items;
    };
    const initialItems = sync();
    const market = new URLSearchParams(window.location.search).get('ship_to');
    const offerCountry = market && ['GB','CH','SE','RO','HU','MX','NZ','IE'].includes(market) ? market :
      initialItems.findLast(item => item.delivery_market)?.delivery_market ?? (
      initialItems.some(item => item.ch_delivery_offer) ? 'CH' :
      initialItems.length && initialItems.every(item => item.gb_delivery_offer) ? 'GB' : '');
    if (offerCountry) setForm(current => current.country ? current : {...current, country:offerCountry});
    try {
      const saved: Partial<Record<string, PaymentCurrency>> = {};
      for (const key of ['default','CA','SE','HU','MX','NZ']) {
        const value = window.localStorage.getItem(key === 'default' ? 'feya_checkout_currency' : 'feya_checkout_currency_' + key);
        if (isPaymentCurrency(value) && paymentCurrenciesFor(key).includes(value)) saved[key] = value;
      }
      setCurrencyChoices(saved);
    } catch { /* optional preference */ }
    window.addEventListener('storage',sync);
    return()=>window.removeEventListener('storage',sync);
  },[]);

  const customFitIds=useMemo(()=>selectedPaidCustomMeasurementIds(items),[items]);
  const totals=useMemo(()=>ownerCartVisualTotals(items,method,form.country),[items,method,form.country]);
  const visualExtras=useMemo(()=>ownerCartPreviewExtraEstimate(items,{
    madeToMeasureItemIds:customFitIds.filter(id=>items.some(x=>x.id===id)),
    giftCard:extras.includes('card'),giftBox:extras.includes('box'),destination:form.country,
  }),[items,customFitIds,extras,form.country]);
  // Do not guess remote-zone charges from a country name alone.
  const illustrativeTotal=totals.illustrative_before_tax_minor
    +visualExtras.made_to_measure_minor+visualExtras.gift_card_minor+visualExtras.gift_box_minor;
  const addressRegions=ownerCartAddressRegions(form.country);
  const regionLabel=({US:'State',CA:'Province / territory',JP:'Prefecture',AE:'Emirate'} as Record<string,string>)[form.country] || 'State / territory';
  const guaranteeLanguage=euGuaranteeLanguages[form.country] || 'en';
  const usesPostalCode=checkoutUsesPostalCode(form.country);
  const isHongKong=form.country==='HK';
  const fulfilled=Boolean(
    form.first_name.trim()&&form.last_name.trim()&&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    &&form.phone.trim()&&form.country
    &&(!addressRegions.length||form.region)
    &&form.city.trim()&&checkoutPostalCodeValid(form.country,form.postal_code)&&form.address_line1.trim()
    &&(form.country!=='SA'||saudiShortAddressValid(form.short_address))
  );

  const checkoutLines=useMemo(()=>items.map(item=>({
    id:item.id,slug:item.slug,configuration_id:item.configuration_id,
    size:item.paired_selection?.women.size??item.size,
    color:item.paired_selection?colorChoiceLabel(item.paired_selection.women.color):item.color,
    color_code:item.paired_selection?.women.color??item.color_code??null,
    paired_selection:item.paired_selection??null,
    quantity:item.qty,wearer:item.paired_selection?null:(wearerByItem[item.id]??null),
    made_to_measure:customFitIds.includes(item.id),
    client_unit_minor:Math.round(item.price*100),
  })),[items,wearerByItem,customFitIds]);
  const linesOrderable=items.length>0&&items.every(item=>Boolean(item.configuration_id));
  const quoteRequest=useMemo(()=>({
    lines:checkoutLines,method,gift_card:extras.includes('card'),gift_box:extras.includes('box'),
    country:form.country||'', currency:paymentCurrency,
  }),[checkoutLines,method,extras,form.country,paymentCurrency]);
  const [settledQuote,setQuote]=useState<{request:typeof quoteRequest;result:QuoteResult}|null>(null);
  // A render can precede cleanup of the previous quote on a country or bag change.
  const quote=settledQuote?.request===quoteRequest?settledQuote.result:null;

  useEffect(()=>{
    const seq=++quoteSeq.current;
    setQuote(null);
    if(!checkoutActive||!hydrated||!linesOrderable){setQuoteLoading(false);return;}
    setQuoteLoading(true);
    const timer=window.setTimeout(()=>{
      checkoutApi.quote(quoteRequest)
        .then(result=>{if(seq===quoteSeq.current)setQuote({request:quoteRequest,result});})
        .catch(()=>{if(seq===quoteSeq.current)setQuote({request:quoteRequest,
          result:{ok:false,message:'We could not confirm the total right now. Please try again.'}});})
        .finally(()=>{if(seq===quoteSeq.current)setQuoteLoading(false);});
    },250);
    return()=>{window.clearTimeout(timer);quoteSeq.current++;};
  },[checkoutActive,hydrated,linesOrderable,quoteRequest,quoteRefresh]);

  const colourRecovery=checkoutActive && !quoteLoading ? quote?.colour_recovery : undefined;
  const serverAmounts=checkoutActive&&quote?.ok&&(quote.amounts?.currency??'EUR')===paymentCurrency?quote.amounts??null:null;
  const quotedLines=new Map(quote?.ok ? quote.lines?.map(line=>[line.line_id,line] as const) : []);
  const regularBeforeSale=items.reduce((sum,item)=>{
    const line=quotedLines.get(item.id);
    const prior=line ? line.compare_at_unit_minor ?? line.unit_minor : fromCatalog(Math.round((item.compare_at_unit_price_amount ?? item.price)*100));
    return sum+prior*item.qty;
  },0);
  const saleSavings=Math.max(0,regularBeforeSale-(serverAmounts?.merchandise_minor ?? fromCatalog(totals.merchandise_subtotal_minor)));
  const editingFit = items.some(item => editingFits.includes(item.id));
  const canPay=checkoutActive&&linesOrderable&&Boolean(serverAmounts)&&fulfilled&&acceptedTerms&&!paying&&!quoteLoading&&!editingFit;
  useEffect(()=>{setAlternateOrder(null);},[quoteRequest,form,acceptedTerms,marketingConsent,giftMessage]);

  useEffect(()=>{
    function reportVisibleStages(){
      if(!checkoutActive||!hydrated||!linesOrderable||quoteLoading)return;
      const stage=cartQuoteEvent(quote);
      if(stage)trackCartStageOnce(stage,reportedCartStages.current);
      if(canPay&&stage==='cart_quote_ready')trackCartStageOnce('cart_payment_ready',reportedCartStages.current);
    }
    reportVisibleStages();
    // Consent or SPA navigation can supply the correct cart context after its quote.
    // Recheck only what is still on screen. Never replay earlier clicks or failures.
    window.addEventListener('feya:measurement-ready',reportVisibleStages);
    return ()=>window.removeEventListener('feya:measurement-ready',reportVisibleStages);
  },[checkoutActive,hydrated,linesOrderable,quoteLoading,quote,canPay]);

  async function pay(wallet?:CheckoutWallet){
    if(!canPay)return;
    setPaying(true);setPayError('');setAlternateOrder(null);
    // GA4 begin_checkout: once per bag visit, server-confirmed EUR merchandise
    // value. Consent/production gates live in trackMeasurementEvent; analytics
    // must never block or delay the PayPal hand-off.
    if(!beginCheckoutTracked.current&&serverAmounts){
      try{
        const measurement=buildBeginCheckoutMeasurement(items,quote);
        if(measurement){
          beginCheckoutTracked.current=trackMeasurementEvent('begin_checkout',measurement).sent;
        }
      }catch{/* measurement is optional */}
    }
    const request={
      idempotency_key:newIdempotencyKey(),
      ...(wallet?{wallet}:{}),
      currency:paymentCurrency,
      confirmed_quote:{version:quote?.price_book, total_minor:serverAmounts?.total_minor},
      lines:checkoutLines.map(line=>({...line,client_unit_minor:quotedLines.get(line.id)?.catalog_unit_minor??line.client_unit_minor})),method,
      gift_card:extras.includes('card'),gift_message:extras.includes('card')?giftMessage:'',
      gift_box:extras.includes('box'),
      buyer:{first_name:form.first_name,last_name:form.last_name,email:form.email,phone:form.phone},
      address:{country:form.country,region:form.region,city:form.city,
        ...(usesPostalCode?{postal_code:form.postal_code}:{}),
        ...(form.country==='SA'?{short_address:form.short_address}:{}),
        line1:form.address_line1,line2:form.address_line2},
      note:form.order_comment,accepted_terms:acceptedTerms,marketing_opt_in:marketingConsent,
    };
    try{
      let result=await checkoutApi.start(request);
      // One automatic retry with the SAME key: the server replays instead of duplicating.
      if(!result.ok&&(result.code==='checkout_unavailable'||result.code==='provider_unavailable'))
        result=await checkoutApi.start(request);
      if(!result.ok||!result.session||!result.order_number){
        trackCartStageOnce('cart_start_failed',reportedCartStages.current);
        if(result.code==='checkout_quote_changed') setQuoteRefresh(n=>n+1);
        setPayError(result.message||'Checkout is temporarily unavailable. Please try again shortly.');
        setPaying(false);return;
      }
      if(result.total_minor!==serverAmounts?.total_minor || (result.currency??'EUR')!==paymentCurrency){
        trackCartStageOnce('cart_total_changed',reportedCartStages.current);
        setQuote(null);setQuoteLoading(true);setQuoteRefresh(value=>value+1);
        setPayError('The order total changed. Please review the updated total before continuing to PayPal.');
        setPaying(false);return;
      }
      rememberPendingCheckout({order_number:result.order_number,access_token:result.access_token??null});
      return result.session;
    }catch{
      trackCartStageOnce('cart_start_failed',reportedCartStages.current);
      setPayError('We could not reach PayPal. Your card has not been charged. Please try again.');
      setPaying(false);
    }
  }

  async function payHosted(){
    if(!canPay)return;
    if(alternateOrder){redirectToProvider(alternateOrder.url);return;}
    const session=await pay();
    if(!session)return;
    try {
      if(session.kind==='redirect')redirectToProvider(session.url);
      else if(session.kind==='form')submitProviderForm(session.form);
      trackCartStageOnce('cart_provider_handoff',reportedCartStages.current);
    } catch {
      setPayError('The payment page could not open. Please try again.');
      setPaying(false);
    }
  }

  async function createSdkOrder(){
    const session=await pay();
    if(!session)return;
    if(session.kind==='form'){submitProviderForm(session.form);return;}
    if(session.kind!=='redirect')return;
    trackCartStageOnce('cart_provider_handoff',reportedCartStages.current);
    return session;
  }

  const change=(name:keyof ContactForm,value:string)=>{
    setForm(current=>({
      ...current,[name]:value,
      ...(name==='country'?{region:'',short_address:''}:{}),
      ...(name==='country'&&!checkoutUsesPostalCode(value)?{postal_code:''}:{}),
    }));
  };

  function persist(next:OwnerCartPreviewItem[]){
    // This writes ONLY catalog/selection fields for the owner preview.
    // Never persist or transmit buyer address, marketing consent or terms.
    setItems(next);
    setStorageIssue('');
    try{
      window.localStorage.setItem(OWNER_CART_STORAGE_KEY,JSON.stringify(next.map(item=>({...item,
        compare_at_price_amount:item.compare_at_unit_price_amount}))));
      window.localStorage.setItem(OWNER_BAG_COUNT_STORAGE_KEY,
        String(next.reduce((n,x)=>n+x.qty,0)));
      window.dispatchEvent(new Event('storage'));
    }catch{
      setStorageIssue('Your browser could not save this bag update. No server order was created.');
    }
  }
  function chooseColour(item:OwnerCartPreviewItem,recovery:CartColourRecovery,choice:CartColourChoice,menChoice?:CartColourChoice){
    try{
      const raw=JSON.parse(window.localStorage.getItem(OWNER_CART_STORAGE_KEY)||'[]');
      const update=replaceSavedCartColour(raw,item,choice,recovery.title,wearerByItem,menChoice);
      commitSelection(item, update);
    }catch{setStorageIssue('Your browser could not save the colour. Please check your bag before continuing.');}
  }
  function commitSelection(item: OwnerCartPreviewItem, update: ReturnType<typeof replaceSavedCartColour>) {
      if(!update){
        window.dispatchEvent(new Event('storage'));
        setStorageIssue('Your bag has changed. Please review the current selection.');
        return false;
      }
      window.localStorage.setItem(OWNER_CART_STORAGE_KEY,JSON.stringify(update.raw));
      setQuote(null);setQuoteLoading(true);setPayError('');setStorageIssue('');
      if(update.id!==item.id && wearerByItem[item.id]){
        setWearerByItem(current=>{
          const next={...current,[update.id]:current[item.id]};
          delete next[item.id];
          return next;
        });
      }
      window.dispatchEvent(new Event('storage'));
      window.localStorage.setItem(OWNER_BAG_COUNT_STORAGE_KEY,String(update.count));
      return true;
  }
  async function chooseSize(item: OwnerCartPreviewItem, size: string, menSize: string | null) {
    const current = checkoutLines.find(line => line.id === item.id);
    if (!current) return false;
    const pair = item.paired_selection && menSize ? {
      women: {...item.paired_selection.women, size}, men: {...item.paired_selection.men, size: menSize},
    } : null;
    const updatedLine = {...current, size, paired_selection:pair, made_to_measure:size === 'Custom' || menSize === 'Custom'};
    const result = await checkoutApi.quote({...quoteRequest, lines:[updatedLine]});
    const price = result.ok && result.lines?.find(line => line.line_id === item.id);
    if (!price) return false;
    const raw = JSON.parse(window.localStorage.getItem(OWNER_CART_STORAGE_KEY) || '[]');
    const saved = commitSelection(item, replaceSavedCartSize(raw, item, size, menSize, price.catalog_unit_minor ?? price.unit_minor,
      price.catalog_compare_at_unit_minor ?? null, wearerByItem));
    if (saved) setExtrasOpen(true);
    return saved;
  }
  function changeQty(id:string,delta:number){
    persist(items.map(x=>x.id!==id?x:{
      ...x,qty:Math.max(1,Math.min(100,x.qty+delta)),
    }));
  }
  function remove(id:string){
    setWearerByItem(cur=>{const next={...cur};delete next[id];return next;});
    persist(items.filter(x=>x.id!==id));
  }
  function toggleCustomFit(id:string){persist(toggleOptionalCustomMeasurement(items,id));}

  return <div data-testid="owner-cart-review" className={styles.bag+' container-feya pt-20 pb-16 sm:pt-24 lg:pt-24 lg:pb-20'}>
    <header className="max-w-4xl">
      <p className="eyebrow-gold">TheFEYA · Your order</p>
      <h1 className="visual-display mt-1.5 text-[clamp(30px,3.7vw,46px)] font-medium leading-[1.03] tracking-[-.035em] text-[#f7f3ec]">
        Your bag
      </h1>
      <p className="mt-2 max-w-3xl text-[14px] leading-5 text-[var(--bone-dim)]">
        Review your pieces, choose delivery and add the finishing touches you would like.
      </p>
    </header>

    {checkoutInactive&&<p className="sr-only">
      No payments or orders are accepted here; customer contact fields are never saved,
      transmitted or shared with a carrier by this private design preview.
    </p>}
    {invalidCount>0&&<p className="mt-5 rounded-lg border border-amber-500/25 bg-amber-500/5 p-4 text-[12px] leading-6 text-amber-100" role="alert">
      {invalidCount} saved item(s) could not be restored. Revisit the product page to choose a current option.
    </p>}
    {storageIssue&&<p className="mt-3 text-[12px] text-amber-100" role="alert">{storageIssue}</p>}

    <div className="mt-3 sm:mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.24fr)_minmax(340px,.76fr)] xl:gap-7">
      <div className="min-w-0 space-y-3 sm:space-y-5">
        <section className={cardStyle} aria-labelledby="owner-cart-lines-title">
          <div className={styles.linesHeading}>
            <h2 id="owner-cart-lines-title" className="text-[22px] font-medium text-[#f7f3ec]">Your selected pieces</h2>
            <Link href="/shop" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-[#d4b26a] underline underline-offset-4 hover:text-white">
              Continue shopping <ArrowRight size={15}/>
            </Link>
          </div>
          {!hydrated?<p className="mt-7 text-[13px] text-[var(--bone-dim)]" role="status">Reading your browser bag…</p>
          :items.length===0?<div className="mt-2 rounded-xl border border-dashed border-[rgba(216,214,211,.20)] px-4 py-4 text-center sm:py-6">
            <ShoppingBag className="mx-auto text-[#d4b26a]" size={28} strokeWidth={1.4}/>
            <p className="mt-4 text-[14px] text-[var(--bone-dim)]">Your bag is empty. Choose an actual product and use “Add to bag”.</p>
            <Link href="/shop" className="bag-catalog-link mt-3">Explore the catalog</Link>
          </div>
          :<div className="mt-2 divide-y divide-[rgba(216,214,211,.12)]">
            {items.map((item,index)=><article key={item.id}
              className="py-2.5 first:pt-0" aria-label={item.title}>
              <div className={styles.item}>
              <Link href={publicProductPath(item.slug)} aria-label={`View ${item.title}`} className={styles.photo}>
                {item.image && <Image alt="" src={item.image} fill sizes="(max-width: 639px) 42vw, 136px"
                  unoptimized={!item.image.startsWith('https://i.etsystatic.com/')} loading={index===0?'eager':'lazy'}
                  className="object-cover"/>}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={publicProductPath(item.slug)}
                  className="block text-[16px] leading-6 text-[#f7f3ec] hover:text-[#e8ca87] sm:text-[18px]">
                  {item.title}
                </Link>
                <p className="mt-2 text-[12px] leading-5 text-[var(--bone-dim)]">
                  {item.config}{!item.paired_selection ? ` · ${item.color} · ${item.size}` : ''}
                </p>
                {item.paired_selection ? <div className="mt-1.5 text-[12px] leading-5 text-[var(--bone-dim)]">
                  <p>Women: {item.paired_selection.women.size} · {colorChoiceLabel(item.paired_selection.women.color)}</p>
                  <p>Men: {item.paired_selection.men.size} · {colorChoiceLabel(item.paired_selection.men.color)}</p>
                </div> : null}
                {!item.paired_selection ? <fieldset className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[var(--bone-dim)]">
                  <legend className="mb-1 text-[11px]">Intended wearer for this item (optional)</legend>
                  {(['men','women'] as const).map(choice=><label key={choice} className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="radio" name={'owner-wearer-'+item.id} value={choice}
                      checked={wearerByItem[item.id]===choice}
                      onChange={()=>setWearerByItem(cur=>({...cur,[item.id]:choice}))}
                      className="h-4 w-4 accent-[#d4b26a]"/>
                    {choice==='men'?'Men':'Women'}
                  </label>)}
                </fieldset> : null}
                <div className={styles.itemControls}>
                  <div className="flex h-10 items-center rounded-lg border border-[rgba(216,214,211,.23)]">
                    <button type="button" aria-label={`Decrease quantity of ${item.title}`}
                      className="flex h-10 w-9 items-center justify-center hover:text-[#d4b26a]"
                      disabled={item.qty<=1} onClick={()=>changeQty(item.id,-1)}>
                      <Minus size={15} aria-hidden="true"/>
                    </button>
                    <output aria-label="Quantity" className="min-w-8 text-center text-[13px]">{item.qty}</output>
                    <button type="button" aria-label={`Increase quantity of ${item.title}`}
                      className="flex h-10 w-9 items-center justify-center hover:text-[#d4b26a]"
                      disabled={item.qty>=100} onClick={()=>changeQty(item.id,+1)}>
                      <Plus size={15} aria-hidden="true"/>
                    </button>
                  </div>
                </div>
              </div>
              <div className={styles.itemFooter}>
                  <button type="button" onClick={()=>remove(item.id)}
                    className="inline-flex min-h-11 items-center gap-1.5 text-[12px] text-[var(--bone-dim)] hover:text-[#f7f3ec]">
                    <Trash2 size={14} aria-hidden="true"/> Remove
                  </button>
                  <Link className="text-[12px] text-[#d4b26a] underline underline-offset-4"
                    href={publicProductPath(item.slug)}>View product</Link>
                <p className="mt-1 text-right text-[17px] font-medium text-[#e6cd97]">
                  {currency(quotedLines.get(item.id)?.line_minor??fromCatalog(Math.round(item.price*100))*item.qty)}
                </p>
              </div>
              </div>
              {colourRecovery?.line_id===item.id && <CartSavedColourPicker currency={paymentCurrency} item={item} recovery={colourRecovery}
                onChoose={(choice,menChoice)=>chooseColour(item,colourRecovery,choice,menChoice)}/>}
            </article>)}
          </div>}

          {serverAmounts&&<a href="#order-summary" className="mt-1 flex min-h-10 items-center justify-between gap-3 border-t border-white/15 pt-1 text-[14px] text-[#e4c87d] xl:hidden">
            <span>Order summary</span><strong>{currency(serverAmounts.total_minor)}</strong>
          </a>}
        </section>

        <section className={cardStyle} aria-labelledby="owner-cart-shipping-title">
          <h2 id="owner-cart-shipping-title" className="text-[22px] font-medium text-[#f7f3ec]"><RequiredMark/>Delivery preference</h2>
          {domestic ? <div className={styles.domesticService}><Truck size={22} aria-hidden="true"/><strong>Nova Poshta</strong><span>Free</span></div> : <>
          <div className={styles.services}>
            {(['standard','express'] as const).map(choice=><label key={choice}
              className={`${styles.service} rounded-xl border ${method===choice?'border-[#d4b26a] bg-[rgba(212,178,106,.07)]':'border-[rgba(216,214,211,.19)] hover:border-[rgba(212,178,106,.40)]'}`}>
              <span className="flex items-center gap-2">
                <input type="radio" name="owner-cart-shipping" required value={choice} checked={method===choice}
                  onChange={()=>setMethod(choice)} className="h-[18px] w-[18px] accent-[#d4b26a]"/>
                {choice==='express'?<Clock3 size={21} className="text-[#d4b26a]"/>:<Truck size={21} className="text-[#d4b26a]"/>}
                <strong className="text-[15px] text-[#f7f3ec]">{choice==='express'?'Express Shipping':'Standard Shipping'}</strong>
              </span>
              <span className={styles.servicePrice}>{currency(fromCatalog(CHECKOUT_PRICING_V1.shippingMinor[choice]))}</span>
              <span className={styles.serviceDays}>
                {SHIPPING_TRANSIT_BUSINESS_DAYS[choice]} business days
              </span>
              <span className={styles.preparation}>{choice==='express'?'Priority order preparation':'Regular preparation'}</span>
            </label>)}
          </div>
          </>}
          <p className="mt-2 text-[12px] leading-5 text-[var(--bone-dim)]">
            Each product page lists its production estimate. Delivery times start after dispatch and vary by destination.
          </p>
        </section>

        <section className={cardStyle+' !p-4 sm:!p-5'} aria-labelledby="owner-cart-extras-title">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="owner-cart-extras-title" className="text-[21px] font-medium text-[#f7f3ec]">Make it yours</h2>
            <span className="hidden text-[12px] text-[var(--bone-dim)] sm:inline">Optional extras</span>
            {!items.some(requiresPaidCustomMeasurements)&&<button type="button" aria-expanded={extrasOpen} aria-controls="bag-extras"
              onClick={()=>setExtrasOpen(open=>!open)} className="inline-flex min-h-11 items-center gap-2 text-[13px] text-[#d4b26a] sm:hidden">
              {extrasOpen?'Hide extras':'Fit & gifts'} {extrasOpen?<Minus size={15}/>:<Plus size={15}/>}
            </button>}
          </div>
          <div id="bag-extras" className={'mt-3 space-y-2 '+(extrasOpen||items.some(requiresPaidCustomMeasurements)?'block':'hidden sm:block')}>
            {items.length>0&&<div className="rounded-lg border border-white/[.12] px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <strong className="text-[13px] font-medium text-[#f7f3ec]">Made to your measurements</strong>
                <span className="text-[13px] text-[#e4c87d]">+{currency(fromCatalog(1500))} per piece</span>
              </div>
              <p className="mt-1 text-[11px] leading-5 text-[var(--bone-dim)]">We’ll contact you to confirm measurements. To remove this service from a Custom item, choose a standard size here.</p>
              <div className="mt-2 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
                {items.map(item=><CartFitChoice feeLabel={currency(fromCatalog(1500))} key={item.id} item={item} selected={customFitIds.includes(item.id)}
                  editing={editingFits.includes(item.id)} setEditing={open=>setEditingFits(ids=>open ? [...ids.filter(id=>id!==item.id), item.id] : ids.filter(id=>id!==item.id))}
                  toggle={()=>toggleCustomFit(item.id)} apply={(size,men)=>chooseSize(item,size,men)}/>)}
              </div>
            </div>}
            <div className={styles.gifts}>
              {([
                {id:'card',label:'Gift message card',price:currency(fromCatalog(1000))},
                {id:'box',label:'Gift box',price:currency(fromCatalog(2500))},
              ] as const).map(extra=><label key={extra.id}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-white/[.12] px-3 py-2">
                <input type="checkbox" checked={extras.includes(extra.id)} onChange={()=>toggleExtra(extra.id)}
                  className="h-4 w-4 shrink-0 accent-[#d4b26a]"/>
                <span className="min-w-0 flex-1 text-[13px] text-[#f7f3ec]">{extra.label}</span>
                <span className="text-[13px] text-[#e4c87d]">{extra.price}</span>
              </label>)}
            </div>
            {extras.includes('card')&&<label className={labelStyle}>Your gift message
              <textarea className={fieldStyle+' min-h-[72px]'} rows={2} value={giftMessage}
                maxLength={250} onChange={e=>setGiftMessage(e.target.value)}
                placeholder="Write your personal note"/>
            </label>}
          </div>
        </section>

        <section className={cardStyle} aria-labelledby="owner-cart-address-title">
          <h2 id="owner-cart-address-title" className="text-[22px] font-medium text-[#f7f3ec]">Contact & delivery details</h2>

          <form className="mt-3 space-y-3" autoComplete={checkoutActive?'on':'off'} onSubmit={e=>e.preventDefault()}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelStyle}><span><RequiredMark/>First name</span>
                <input value={form.first_name} onChange={e=>change('first_name',e.target.value)}
                  autoComplete={checkoutActive?'given-name':'off'} required maxLength={100} className={fieldStyle} placeholder="First name"/>
              </label>
              <label className={labelStyle}><span><RequiredMark/>Last name</span>
                <input value={form.last_name} onChange={e=>change('last_name',e.target.value)}
                  autoComplete={checkoutActive?'family-name':'off'} required maxLength={100} className={fieldStyle} placeholder="Last name"/>
              </label>
              <label className={labelStyle}><span><RequiredMark/>Email</span>
                <input value={form.email} type="email" onChange={e=>change('email',e.target.value)}
                  autoComplete={checkoutActive?'email':'off'} required maxLength={320} className={fieldStyle} placeholder="you@example.com"/>
              </label>
              <label className={labelStyle}><span><RequiredMark/>Telephone</span>
                <input value={form.phone} type="tel" onChange={e=>change('phone',e.target.value)}
                  autoComplete={checkoutActive?'tel':'off'} required maxLength={40} className={fieldStyle} placeholder="Include country code, e.g. +380"/>
              </label>
            </div>
            <div className={labelStyle}><span><RequiredMark/>Destination country</span>
              <StorefrontSelect label="Destination country" required searchable autoComplete={checkoutActive?'shipping country':'off'}
                placeholder="Select your country" value={form.country} onChange={value=>change('country',value)}
                options={hydrated ? countryOptions : []}/>
            </div>
            {addressRegions.length>0&&<div className={labelStyle}>
              <span><RequiredMark/>{regionLabel}</span>
              <StorefrontSelect label={regionLabel}
                required searchable autoComplete={checkoutActive?'shipping address-level1':'off'} placeholder="Select region"
                value={form.region} onChange={value=>change('region',value)}
                options={addressRegions.map(([code,name])=>({value:code,label:name}))}/>
            </div>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelStyle}><span><RequiredMark/>{isHongKong?'District / locality':'City'}</span>
                <input className={fieldStyle} required autoComplete={checkoutActive?'shipping address-level2':'off'} maxLength={150}
                  value={form.city} onChange={e=>change('city',e.target.value)} placeholder={isHongKong?'e.g. Wan Chai':'City'}/>
              </label>
              {usesPostalCode&&<label className={labelStyle}><span><RequiredMark/>ZIP / postal code</span>
                <input className={fieldStyle} required autoComplete={checkoutActive?'shipping postal-code':'off'} maxLength={32}
                  value={form.postal_code} onChange={e=>change('postal_code',e.target.value)} placeholder={form.country==='JP'?'123-4567':form.country==='SA'?'12345':'Postal code'}/>
              </label>}
              {isHongKong&&<div className={labelStyle}><span>Area (optional)</span>
                <StorefrontSelect label="Area (optional)" autoComplete={checkoutActive?'shipping address-level1':'off'}
                  value={form.region} onChange={value=>change('region',value)}
                  options={[{value:'',label:'Select area'},{value:'Hong Kong',label:'Hong Kong Island'},{value:'Kowloon',label:'Kowloon'},{value:'New Territories',label:'New Territories'}]}/>
              </div>}
            </div>
            {form.country==='SA'&&<label className={labelStyle}><span><RequiredMark/>Saudi National Short Address</span>
              <input className={fieldStyle} required maxLength={8} autoCapitalize="characters" spellCheck={false}
                value={form.short_address} onChange={e=>change('short_address',e.target.value.toUpperCase())} placeholder="ABCD1234"/>
            </label>}
            <label className={labelStyle}><span><RequiredMark/>Street address</span>
              <input className={fieldStyle} required autoComplete={checkoutActive?'shipping address-line1':'off'} maxLength={250}
                value={form.address_line1} onChange={e=>change('address_line1',e.target.value)}
                placeholder={domestic?'Street address or Nova Poshta branch number':'Street and house number'}/>
            </label>
            <label className={labelStyle}>Apartment, suite, additional details
              <input className={fieldStyle} autoComplete={checkoutActive?'shipping address-line2':'off'} maxLength={250}
                value={form.address_line2} onChange={e=>change('address_line2',e.target.value)}
                placeholder="Apartment, building, floor"/>
            </label>
            <label className={labelStyle}>Order note
              <textarea className={fieldStyle+' min-h-[100px]'} maxLength={1200}
                value={form.order_comment} onChange={e=>change('order_comment',e.target.value)}
                placeholder="Sizing details, event date or other requests"/>
            </label>
            <div className="space-y-3 rounded-xl border border-[rgba(216,214,211,.13)] p-4">
              <label className="flex items-start gap-3 text-[13px] leading-6 text-[#e7e1d6]">
                <input type="checkbox" required checked={acceptedTerms} onChange={e=>setAcceptedTerms(e.target.checked)}
                  className="mt-1 h-[16px] w-[16px] shrink-0 accent-[#d4b26a]"/>
                <span><RequiredMark/>I have read the <Link className="underline underline-offset-4" href="/terms">terms</Link>,
                  {' '}<Link className="underline underline-offset-4" href="/returns">returns</Link> and
                  {' '}<Link className="underline underline-offset-4" href="/shipping">shipping policy</Link>.</span>
              </label>
              {form.country === 'MX' && <a className="text-[13px] underline underline-offset-4" lang="es-MX" href="/mx/compra.html" target="_blank" rel="noopener">Pago, envío y devoluciones en México</a>}
              {form.country === 'HU' && <a className="text-[13px] underline underline-offset-4" lang="hu" href="/hu/vasarlas.html" target="_blank" rel="noopener">Fizetés, szállítás és visszaküldés Magyarországon</a>}
              {form.country === 'RO' && <details lang="ro" className="text-[13px] leading-6 text-[var(--bone-dim)]">
                <summary className="w-fit cursor-pointer underline underline-offset-4">Comanda și condițiile în limba română</summary>
                <div className="mt-2 space-y-2">
                  <a href={ROMANIAN_TERMS_URL} hrefLang="ro" target="_blank" rel="noopener" className="underline underline-offset-4">Citiți sau descărcați condițiile de vânzare, livrare și retur</a>
                  <ul>{items.map(item => <li key={item.id}>
                    {item.slug ? <a href={romanianProductUrl(item.slug, item.configuration_id)} target="_blank" rel="noopener" className="underline underline-offset-4">{item.title}</a> : item.title}
                    {' · '}{item.config}{' · '}{item.size}{' · '}{item.color}{' · Cantitate: '}{item.qty}
                  </li>)}</ul>
                  {serverAmounts && quote?.local_total && <p>Total cu livrare: {formatMinor(quote.local_total.total_minor, 'RON', 'ro-RO')}. Suma de plată: {formatMinor(serverAmounts.total_minor, paymentCurrency, 'ro-RO')}.</p>}
                </div>
              </details>}
              {euGuaranteeCountries.has(form.country)&&<div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-6">
                <a className={guaranteeLinkStyle} hrefLang={guaranteeLanguage}
                  href={`https://europa.eu/youreurope/business/images/content/eu-legal-guarantee-notice-and-garan-label/Legal-guarantee-harmonised-notice_${guaranteeLanguage}.jpg`}
                  target="_blank" rel="noopener noreferrer">Your legal guarantee rights in the EU<span className="sr-only"> (opens in a new tab)</span></a>
                <a className={guaranteeLinkStyle} hrefLang={guaranteeLanguage}
                  href={`https://europa.eu/youreurope/citizens/consumers/shopping/guarantees/index_${guaranteeLanguage}.htm`}
                  target="_blank" rel="noopener noreferrer">Read the guarantee in text<span className="sr-only"> (opens in a new tab)</span></a>
              </div>}
              <label className="flex items-start gap-3 text-[13px] leading-6 text-[#c9c1b6]">
                <input type="checkbox" checked={marketingConsent} onChange={e=>setMarketingConsent(e.target.checked)}
                  className="mt-1 h-[16px] w-[16px] shrink-0 accent-[#d4b26a]"/>
                <span>I would like to receive TheFEYA news and offers by email.</span>
              </label>

            </div>
              {checkoutActive?<p className="text-[11px] leading-5 text-[var(--bone-dim)]">
                Your contact and delivery details are sent securely only to make and deliver this order.
                Your payment provider handles card details. See the
                {' '}<Link className="underline underline-offset-4" href="/privacy">privacy notice</Link>.
              </p>:checkoutInactive?<p className="text-[11px] leading-5 text-[var(--bone-dim)]">
                Necessary contact details are not stored or sent by this prepayment form. See the
                {' '}<Link className="underline underline-offset-4" href="/privacy">privacy notice</Link>.
              </p>:null}
          </form>
        </section>
      </div>

      <aside className="min-w-0 self-start xl:sticky xl:top-28">
        <section id="order-summary" className={cardStyle+' scroll-mt-24 border-[rgba(212,178,106,.26)]'} aria-label="Order summary">
          <h2 className="text-[26px] font-medium text-[#f7f3ec]">Order summary</h2>
          {serverAmounts?<div className="mt-6 space-y-3 text-[13px]" data-testid="server-order-summary">
            <div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Merchandise subtotal</span><span className="text-[#f7f3ec]">{currency(serverAmounts.merchandise_minor)}</span>
            </div>
            <div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>{deliveryLabel}</span>
              <span className="text-[#f7f3ec]">{currency(serverAmounts.shipping_minor)}</span>
            </div>
            {serverAmounts.remote_minor>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Remote destination delivery</span><span className="text-[#f7f3ec]">{currency(serverAmounts.remote_minor)}</span>
            </div>}
            {serverAmounts.handling_minor>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Additional packaging for multiple items</span><span className="text-[#f7f3ec]">{currency(serverAmounts.handling_minor)}</span>
            </div>}
            {serverAmounts.extras_minor>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Finishing touches</span><span className="text-[#f7f3ec]">{currency(serverAmounts.extras_minor)}</span>
            </div>}
            {saleSavings>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Included sale savings</span><span className="text-[#e4c87d]">−{currency(saleSavings)}</span>
            </div>}
            {quote?.lines?.some(line=>line.price_changed)&&<p className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-[12px] leading-5 text-amber-100" role="status">
              A price in your bag was updated to the current product price.
            </p>}
          </div>:<div className="mt-6 space-y-3 text-[13px]">
            <div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Merchandise subtotal</span>
              <span className="text-[#f7f3ec]">{currency(fromCatalog(totals.merchandise_subtotal_minor))}</span>
            </div>
            <div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>{deliveryLabel}</span>
              <span className="text-[#f7f3ec]">{currency(fromCatalog(totals.shipping_minor))}</span>
            </div>
            {totals.show_handling_fee&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Additional packaging for multiple items</span>
              <span className="text-[#f7f3ec]">{currency(fromCatalog(totals.handling_minor))}</span>
            </div>}
            {visualExtras.made_to_measure_minor>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Made to your measurements</span><span className="text-[#f7f3ec]">{currency(fromCatalog(visualExtras.made_to_measure_minor))}</span>
            </div>}
            {visualExtras.gift_card_minor>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Gift message card</span><span className="text-[#f7f3ec]">{currency(fromCatalog(visualExtras.gift_card_minor))}</span>
            </div>}
            {visualExtras.gift_box_minor>0&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Gift box</span><span className="text-[#f7f3ec]">{currency(fromCatalog(visualExtras.gift_box_minor))}</span>
            </div>}

            {saleSavings>0&&<>
              <div className="flex justify-between gap-3 text-[var(--bone-dim)]">
                <span>Original merchandise value</span><s>{currency(regularBeforeSale)}</s>
              </div>
              <div className="flex justify-between gap-3 text-[var(--bone-dim)]">
                <span>Included sale savings</span><span className="text-[#e4c87d]">−{currency(saleSavings)}</span>
              </div>
            </>}
            {checkoutInactive&&<div className="flex justify-between gap-3 text-[var(--bone-dim)]">
              <span>Coupon discount</span><span className="text-[#f7f3ec]">Not applied</span>
            </div>}
          </div>}
          {checkoutInactive&&<div className="mt-5 rounded-xl border border-white/[.11] p-4">
            <label htmlFor="preview-coupon" className="block text-[12px] font-medium text-[#f7f3ec]">Have a coupon code?</label>
            <div className="mt-2 flex gap-2">
              <input id="preview-coupon" value={coupon} onChange={e=>{setCoupon(e.target.value.slice(0,48));setCouponNotice(false);}}
                className={fieldStyle+' min-w-0 flex-1'} placeholder="Enter code"/>
              <button type="button" onClick={()=>setCouponNotice(true)}
                className="min-h-11 rounded-lg border border-[rgba(212,178,106,.4)] px-4 text-[13px] text-[#e4c87d]">Apply</button>
            </div>
            {couponNotice&&<p className="mt-2 text-[12px] leading-5 text-[var(--bone-dim)]" role="status">This coupon cannot be applied yet.</p>}
          </div>}
          {checkoutActive?<>
            <div className="mt-5 border-t border-[rgba(216,214,211,.16)] pt-5">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] leading-6 text-[#f7f3ec]">Total to pay</span>
                <strong className="text-[26px] font-medium text-[#e4c87d]" data-testid="server-total">
                  {serverAmounts?currency(serverAmounts.total_minor):quoteLoading?'…':'—'}
                </strong>
              </div>
              {serverAmounts && quote?.local_total && <p className="mt-1 text-[15px] text-[var(--bone)]" data-testid="local-price-total">
                Local total · {formatMinor(quote.local_total.total_minor, quote.local_total.currency)} · Charged in {paymentCurrency}
              </p>}
              <p className="mt-2 text-[11px] leading-5 text-[var(--bone-dim)]">
                {!linesOrderable&&items.length>0
                  ?'One of the pieces in your bag needs to be selected again on its product page before payment.'
                  :colourRecovery?<a className="text-[#d4b26a] underline underline-offset-4" href="#saved-bag-colour">Choose a current colour for your piece</a>
                  :quote&&!quote.ok?quote.message
                  :form.country && serverAmounts?'Price in '+paymentCurrency+', confirmed by TheFEYA.'
                  :form.country?'Confirming your total in '+paymentCurrency+'…'
                  :'Select your destination country to confirm delivery charges.'}
              </p>
            </div>
            {checkoutActive && form.country && availableCurrencies.length > 1 && <label className="mt-2 inline-flex items-center gap-2 text-[12px] text-[var(--bone-dim)]">Pay in
              <select aria-label="Payment currency" value={paymentCurrency} disabled={paying}
                className="rounded border border-white/20 bg-[#141418] px-2 py-1 text-bone"
                onChange={event => {
                  const value = event.target.value;
                  if (!isPaymentCurrency(value) || !availableCurrencies.includes(value)) return;
                  setCurrencyChoices(previous => ({...previous, [preferenceKey]:value}));
                  const key = preferenceKey === 'default' ? 'feya_checkout_currency' : 'feya_checkout_currency_' + preferenceKey;
                  try { window.localStorage.setItem(key,value); } catch { /* optional preference */ }
                }}>
                {availableCurrencies.map(code => <option key={code} value={code}>{code}</option>)}
              </select>
            </label>}
            <section aria-label="Payment methods" className="mt-5 rounded-xl border border-[#bdafa0] bg-[#e6e0d6] p-3 sm:p-4">
            <button type="button" onClick={payHosted} disabled={!canPay} aria-disabled={!canPay}
              data-testid="checkout-pay"
              className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-md text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#655333] ${canPay?'bg-[#322e29] text-[#fffaf2] hover:bg-[#211e1a]':'cursor-not-allowed bg-[#d2cbc1] text-[#5d564c]'}`}>
              <LockKeyhole size={16}/> {paying?'Payment in progress…':'Pay securely with PayPal'}
            </button>
            {paypalOrdersActive && serverAmounts && <PayPalBuyerMethods quote={serverAmounts} country={form.country}
              enabled={canPay} createOrder={createSdkOrder}
              createWalletOrder={async wallet=>{const session=await pay(wallet);
                if(session?.kind!==wallet)return;
                trackCartStageOnce('cart_provider_handoff',reportedCartStages.current);
                return session.provider_order_id;}}
              reset={message=>{setPaying(false);if(message)setPayError(message);}}
              approved={id=>window.location.assign('/checkout/return?token='+encodeURIComponent(id))}
              cancelled={id=>{if(id)void checkoutApi.cancel(id).catch(()=>undefined);setPaying(false);}}
              failed={order=>{setPaying(false);setAlternateOrder(order??null);
                setPayError(current=>current||'This payment option could not open. You can continue with PayPal.');}}/>}
            </section>
            {editingFit && <p className="mt-3 text-[12px] text-[var(--bone-dim)]">Update or cancel your size change to continue.</p>}
            {payError&&<p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-[12px] leading-5 text-amber-100" role="alert">{payError}</p>}
            {!fulfilled&&items.length>0&&<p className="mt-3 text-[12px] leading-5 text-[var(--bone-dim)]">Complete your contact and delivery details to continue.</p>}
            {fulfilled&&!acceptedTerms&&<p className="mt-3 text-[12px] leading-5 text-[var(--bone-dim)]">Please confirm the terms, returns and shipping policy.</p>}
            <p className="mt-3 flex gap-2 text-[11px] leading-5 text-[var(--bone-dim)]">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#d4b26a]" aria-hidden="true"/>
              <span>PayPal processes your payment. Where available, you can pay by card without a PayPal account.
                Legal seller: Seller-Online LLC. Payments are securely processed by Seller-Online LLC, our authorized payment recipient and logistics partner.</span>
            </p>
          </>:checkoutInactive?<>
          <div className="mt-5 border-t border-[rgba(216,214,211,.16)] pt-5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] leading-6 text-[#f7f3ec]">Estimated order total</span>
              <strong className="text-[26px] font-medium text-[#e4c87d]">{currency(fromCatalog(illustrativeTotal))}</strong>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-[var(--bone-dim)]">
              The final payable amount cannot be calculated until taxes and the delivery route are confirmed.
            </p>
          </div>
          <button type="button" aria-disabled="true" disabled
            className="mt-5 flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-[rgba(216,214,211,.26)] bg-[rgba(216,214,211,.11)] text-[13px] text-[var(--bone-dim)] opacity-80">
            <LockKeyhole size={16}/> Checkout not active
          </button>
          <p className="mt-3 text-[12px] leading-5 text-[var(--bone-dim)]" role="status">
            Online checkout is not active yet. You cannot place an order.
          </p>
          </>:<div className="mt-5 border-t border-[rgba(216,214,211,.16)] pt-5">
            <p role="status" className="text-[14px] text-[var(--bone-dim)]">
              {availability==='loading'?'Checking payment availability…':'We couldn’t check payment availability. Please try again.'}
            </p>
            {availability==='unavailable'&&<button type="button" className="mt-2 min-h-11 text-[14px] text-[#e4c87d] underline underline-offset-4"
              onClick={()=>{setAvailability('loading');setStatusAttempt(value=>value+1);}}>Check again</button>}
          </div>}
          <div className="mt-5 flex flex-wrap gap-3 text-[12px]">
            <Link className="inline-flex min-h-11 items-center text-[#d4b26a] underline underline-offset-4" href="/shop">Continue shopping</Link>
            <Link className="inline-flex min-h-11 items-center text-[var(--bone-dim)] underline underline-offset-4" href="/contact">Contact support</Link>
          </div>

        </section>
      </aside>
    </div>
  </div>;
}
