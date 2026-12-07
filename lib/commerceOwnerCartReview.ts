import {acceptsDeliveryMethod, checkoutDeliveryCharges, type DeliveryMethod} from './payments/pricing.ts';
import {DELIVERY_COUNTRIES} from './commerceDeliveryWorkspace.ts';
import {parsePairedSetSelection, type PairedSetSelection} from './payments/pairedSetSelection.ts';
import {customMeasurementLineMinor} from './commerceCustomMeasurementsPreview.ts';
import {isFeyaBlockedExportDestination} from './commerceShippingBlockedDestinations.ts';
import {isOwnerUnifiedStorefrontPreview} from './ownerUnifiedStorefrontPreview.ts';

export const OWNER_CART_REVIEW_CONTRACT='feya_owner_real_cart_review_v1' as const;
export const OWNER_CART_STORAGE_KEY='feya_visual_cart_v1' as const;
export const OWNER_BAG_COUNT_STORAGE_KEY='feya_visual_bag' as const;
export const OWNER_CART_REVIEW_BRANCH='work/m2-real-bag-owner-preview-20261010' as const;
export const OWNER_CART_REVIEW_PROJECT='prj_ePIymo4sUG33wrRjHBxWrSlaxPID' as const;
export const BUYER_COLOR_PAYMENT_QA_BRANCH='work/paired-set-buyer-checkout-20261026' as const;

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG=/^[a-z0-9-]{1,240}$/;
const CONTROL=/[\u0000-\u001f\u007f]/;
const record=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
const short=(v:unknown,max:number):v is string=>typeof v==='string'
  &&v.length>=1&&v.length<=max&&!CONTROL.test(v);
const textOr=(v:unknown,max:number,fallback:string)=>short(v,max)?v.trim():fallback;
const safeImage=(v:unknown)=>{
  if(typeof v!=='string'||v.length>1500)return '';
  try{
    const u=new URL(v);
    return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';
  }catch{return '';}
};

export function isOwnerRealCartReviewDeployment(env:Record<string,string|undefined>):boolean{
  const originalOwnerReview=env.VERCEL==='1'&&env.VERCEL_ENV==='preview'
    &&env.VERCEL_PROJECT_ID===OWNER_CART_REVIEW_PROJECT
    &&env.VERCEL_GIT_COMMIT_REF===OWNER_CART_REVIEW_BRANCH
    &&env.FEYA_OWNER_PREVIEW_DISABLED!=='true';
  // A second EXACT Vercel-owner branch consolidates previews on one browser
  // origin. Public Production continues to display disabled nonpayable bag.
  const exactCommerceColorPreview=env.VERCEL==='1'&&env.VERCEL_ENV==='preview'
    &&env.VERCEL_PROJECT_ID===OWNER_CART_REVIEW_PROJECT
    &&[BUYER_COLOR_PAYMENT_QA_BRANCH,'work/paypal-buyer-methods-20261206','work/checkout-provider-recovery-20261207'].includes(env.VERCEL_GIT_COMMIT_REF??'')
    &&env.FEYA_OWNER_PREVIEW_DISABLED!=='true';
  return originalOwnerReview||isOwnerUnifiedStorefrontPreview(env)||exactCommerceColorPreview;
}

export type OwnerCartPreviewItem={
  id:string;
  canonical_product_id:string;
  slug:string;title:string;image:string;config:string;
  size:string;color:string;qty:number;price:number;currency:'EUR';
  configuration_id:string|null;
  color_code?: string|null;
  gb_delivery_offer?: true;
  ch_delivery_offer?: true;
  delivery_market?: 'SE' | 'RO' | 'HU' | 'MX' | 'NZ' | 'IE';
  custom_measurements_selected?: boolean;
  paired_selection?: PairedSetSelection;
  // Display comparison only, never authoritative discount/checkout money.
  compare_at_unit_price_amount:number|null;
  price_contract_version:string|null;
  price_confidence_status:string|null;
};

/** One source of truth for the buyer's visible custom-size fee and the
 * server-side checkout intent. Custom size cannot silently become unpaid.
 */
export function requiresPaidCustomMeasurements(item:Pick<OwnerCartPreviewItem,'size'|'paired_selection'>):boolean{
  return item.paired_selection
    ?item.paired_selection.women.size==='Custom'||item.paired_selection.men.size==='Custom'
    :item.size==='Custom';
}
export function selectedPaidCustomMeasurementIds(items:readonly OwnerCartPreviewItem[]):string[]{
  return items.filter(item=>requiresPaidCustomMeasurements(item)||item.custom_measurements_selected===true)
    .map(item=>item.id);
}
export function toggleOptionalCustomMeasurement(
  items:readonly OwnerCartPreviewItem[],id:string,
):OwnerCartPreviewItem[]{
  return items.map(item=>item.id!==id||requiresPaidCustomMeasurements(item)?item:{
    ...item,custom_measurements_selected:!item.custom_measurements_selected,
  });
}

export function parseOwnerCartStorage(raw:unknown):{
  items:OwnerCartPreviewItem[];invalid_count:number;
}{
  if(!Array.isArray(raw))return{items:[],invalid_count:raw==null?0:1};
  if(raw.length>40)return{items:[],invalid_count:raw.length};
  const items:OwnerCartPreviewItem[]=[];
  let invalid_count=0;
  const used=new Set<string>();
  for(const v of raw){
    if(!record(v)){invalid_count++;continue;}
    const id=v.id,slug=v.slug,rawPrice=v.price,currency=v.currency;
    const canonicalId=typeof id==='string'?id.slice(0,36):'';
    // Approved PR #191 originally saves two separate partner controls using
    // these four exact fields. Normalize to the one server-side order contract.
    const oldFields=['womens_size','mens_size','womens_color_code','mens_color_code'] as const;
    const filled=oldFields.filter(field=>v[field]!=null&&v[field]!=='');
    const oldPair=filled.length===4?parsePairedSetSelection({
      women:{size:v.womens_size,color:v.womens_color_code},
      men:{size:v.mens_size,color:v.mens_color_code},
    }):null;
    const directPair=v.paired_selection!=null?parsePairedSetSelection(v.paired_selection):null;
    const paired=directPair||oldPair;
    const pairedConflict=Boolean(filled.length>0&&filled.length!==4)
      || Boolean(filled.length===4&&!oldPair)
      || Boolean(directPair&&oldPair&&JSON.stringify(directPair)!==JSON.stringify(oldPair));
    if(!short(id,450)||!UUID.test(canonicalId)||!id.startsWith(canonicalId+'-')
      ||!short(slug,240)||!SLUG.test(slug)
      ||!short(v.title,250)||!short(v.config,180)
      ||!short(v.size,70)||!short(v.color,100)
      ||typeof rawPrice!=='number'||!Number.isFinite(rawPrice)
      ||rawPrice<0.01||rawPrice>50_000||currency!=='EUR'
      ||typeof v.qty!=='number'||!Number.isSafeInteger(v.qty)||v.qty<1||v.qty>100
      ||pairedConflict
      ||(v.paired_selection!=null&&!directPair)
      ||(v.color_code!=null&&!short(v.color_code,40))
      ||(v.custom_measurements_selected!=null&&typeof v.custom_measurements_selected!=='boolean')
      ||(v.configuration_id!=null
        &&(typeof v.configuration_id!=='string'||!UUID.test(v.configuration_id)))
      ||used.has(id)){
      invalid_count++;continue;
    }
    const unitMinor=Math.round(rawPrice*100);
    if(!Number.isSafeInteger(unitMinor)||unitMinor<1||unitMinor>5_000_000){
      invalid_count++;continue;
    }
    if(v.unit_price_amount!=null&&
      (typeof v.unit_price_amount!=='number'||!Number.isFinite(v.unit_price_amount)
      ||Math.round(v.unit_price_amount*100)!==unitMinor)){
      invalid_count++;continue;
    }
    used.add(id);
    items.push({
      id,canonical_product_id:canonicalId,slug,title:v.title.trim(),
      image:safeImage(v.image),config:v.config.trim(),size:v.size.trim(),
      color:v.color.trim(),qty:v.qty,price:unitMinor/100,currency:'EUR',
      configuration_id:v.configuration_id??null,
      ...((v.delivery_market === 'SE' || v.delivery_market === 'RO' || v.delivery_market === 'HU' ||
        v.delivery_market === 'MX' || v.delivery_market === 'NZ' || v.delivery_market === 'IE') && typeof v.configuration_id === 'string' ? {delivery_market:v.delivery_market} : {}),
      ...(v.ch_delivery_offer === true && typeof v.configuration_id === 'string' ? {ch_delivery_offer:true as const} : {}),
      ...(v.gb_delivery_offer === true && typeof v.configuration_id === 'string'
        ? {gb_delivery_offer:true as const} : {}),
      ...(short(v.color_code,40)?{color_code:v.color_code.trim()}:{}),
      ...(typeof v.custom_measurements_selected==='boolean'
        ? {custom_measurements_selected:v.custom_measurements_selected}:{}),
      ...(paired ? {paired_selection:paired} : {}),
      compare_at_unit_price_amount:
        typeof v.compare_at_price_amount==='number'
        &&Number.isFinite(v.compare_at_price_amount)
        &&v.compare_at_price_amount>rawPrice
        &&v.compare_at_price_amount<=50_000
          ?Math.round(v.compare_at_price_amount*100)/100:null,
      price_contract_version:short(v.price_contract_version,80)?v.price_contract_version:null,
      price_confidence_status:short(v.price_confidence_status,80)?v.price_confidence_status:null,
    });
  }
  return{items,invalid_count};
}

export type OwnerCartPreviewMethod=DeliveryMethod;
export function ownerCartVisualTotals(items:readonly OwnerCartPreviewItem[],method:OwnerCartPreviewMethod,country=''){
  if(!acceptsDeliveryMethod(method,country))throw new Error('owner_cart_method_invalid');
  if(!Array.isArray(items)||items.length>40)throw new Error('owner_cart_lines_invalid');
  let merchandise_subtotal_minor=0;
  const products=new Set<string>();
  for(const item of items){
    if(!UUID.test(item.canonical_product_id)||!Number.isSafeInteger(item.qty)
      ||item.qty<1||item.qty>100||item.currency!=='EUR'
      ||!Number.isFinite(item.price)||item.price<=0)
      throw new Error('owner_cart_line_invalid');
    merchandise_subtotal_minor+=Math.round(item.price*100)*item.qty;
    products.add(item.canonical_product_id);
  }
  if(!Number.isSafeInteger(merchandise_subtotal_minor)||merchandise_subtotal_minor>200_000_000)
    throw new Error('owner_cart_total_overflow');
  const distinct_listing_count=products.size;
  const {shipping:shipping_minor,handling:handling_minor}=checkoutDeliveryCharges(method,country,distinct_listing_count);
  const illustrative_before_tax_minor=merchandise_subtotal_minor+shipping_minor+handling_minor;
  return{
    contract_version:OWNER_CART_REVIEW_CONTRACT,
    merchandise_subtotal_minor,shipping_minor,handling_minor,
    distinct_listing_count,
    show_handling_fee:handling_minor>0,
    illustrative_before_tax_minor,
    currency:'EUR' as const,
    taxes_minor:null,amount_due_minor:null,
    carrier_serviceability_verified:false,server_price_verified:false,
    payable:false,payment_enabled:false,provider_session_enabled:false,
  };
}

/** Owner Preview only: proposed EUR upsells have NO payment authority. */
export const OWNER_PREVIEW_EXTRA_EUR_MINOR={
  made_to_measure:1500,gift_card:1000,gift_box:2500,remote_one_parcel_example:2000,
} as const;
export function ownerCartPreviewExtraEstimate(
  items:readonly OwnerCartPreviewItem[],
  input:{madeToMeasureItemIds:readonly string[];giftCard:boolean;giftBox:boolean;destination:string}
){
  if(!Array.isArray(items)||items.length>40||!Array.isArray(input.madeToMeasureItemIds)
    ||input.madeToMeasureItemIds.length>40||typeof input.giftCard!=='boolean'
    ||typeof input.giftBox!=='boolean'||typeof input.destination!=='string')
    throw new Error('owner_preview_extra_input_invalid');
  const active=new Set(items.map(i=>i.id)), selected=new Set(input.madeToMeasureItemIds);
  if(selected.size!==input.madeToMeasureItemIds.length||
    [...selected].some(id=>!active.has(id)))throw new Error('owner_preview_extra_line_invalid');
  const ready=items.length>0;
  const made_to_measure_minor=ready?items.filter(item=>selected.has(item.id)).reduce((sum,item)=>
    sum+customMeasurementLineMinor({
      size:item.paired_selection?null:item.size,
      womens_size:item.paired_selection?.women.size??null,
      mens_size:item.paired_selection?.men.size??null,
      qty:item.qty,
    },true),0):0;
  const gift_card_minor=ready&&input.giftCard?OWNER_PREVIEW_EXTRA_EUR_MINOR.gift_card:0;
  const gift_box_minor=ready&&input.giftBox?OWNER_PREVIEW_EXTRA_EUR_MINOR.gift_box:0;
  const remote_example_minor=ready&&['AU','MX','NZ'].includes(input.destination)
    ?OWNER_PREVIEW_EXTRA_EUR_MINOR.remote_one_parcel_example:0;
  return {made_to_measure_minor,gift_card_minor,gift_box_minor,remote_example_minor,
    total_extra_minor:made_to_measure_minor+gift_card_minor+gift_box_minor+remote_example_minor,
    currency:'EUR' as const,proposals_not_approved_for_payment:true,
    destination_not_verified:true,final_payable_amount_minor:null};
}

export const OWNER_CART_COUNTRIES=DELIVERY_COUNTRIES.filter(
  code=>!isFeyaBlockedExportDestination(code)
).sort();

export const OWNER_CART_REGIONS={
  US:[
    ['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],
    ['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],
    ['DC','District of Columbia'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],
    ['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],
    ['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],
    ['MD','Maryland'],['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],
    ['MS','Mississippi'],['MO','Missouri'],['MT','Montana'],['NE','Nebraska'],
    ['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],
    ['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],
    ['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['RI','Rhode Island'],
    ['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],
    ['UT','Utah'],['VT','Vermont'],['VA','Virginia'],['WA','Washington'],
    ['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming'],
    ['PR','Puerto Rico'],['GU','Guam'],['VI','US Virgin Islands'],
  ],
  CA:[
    ['AB','Alberta'],['BC','British Columbia'],['MB','Manitoba'],['NB','New Brunswick'],
    ['NL','Newfoundland and Labrador'],['NT','Northwest Territories'],['NS','Nova Scotia'],
    ['NU','Nunavut'],['ON','Ontario'],['PE','Prince Edward Island'],['QC','Quebec'],
    ['SK','Saskatchewan'],['YT','Yukon'],
  ],
  AE:[
    ['Abu Dhabi','Abu Dhabi'],['Ajman','Ajman'],['Dubai','Dubai'],['Fujairah','Fujairah'],
    ['Ras Al Khaimah','Ras Al Khaimah'],['Sharjah','Sharjah'],['Umm Al Quwain','Umm Al Quwain'],
  ],
  JP:[
    'Hokkaido','Aomori','Iwate','Miyagi','Akita','Yamagata','Fukushima','Ibaraki','Tochigi',
    'Gunma','Saitama','Chiba','Tokyo','Kanagawa','Niigata','Toyama','Ishikawa','Fukui',
    'Yamanashi','Nagano','Gifu','Shizuoka','Aichi','Mie','Shiga','Kyoto','Osaka','Hyogo',
    'Nara','Wakayama','Tottori','Shimane','Okayama','Hiroshima','Yamaguchi','Tokushima',
    'Kagawa','Ehime','Kochi','Fukuoka','Saga','Nagasaki','Kumamoto','Oita','Miyazaki',
    'Kagoshima','Okinawa',
  ].map(name => [name, name] as const),
  AU:[
    ['ACT','Australian Capital Territory'],['NSW','New South Wales'],
    ['NT','Northern Territory'],['QLD','Queensland'],['SA','South Australia'],
    ['TAS','Tasmania'],['VIC','Victoria'],['WA','Western Australia'],
  ],
} as const;

export function ownerCartAddressRegions(country:string):readonly (readonly [string,string])[]{
  return Object.hasOwn(OWNER_CART_REGIONS, country)
    ? OWNER_CART_REGIONS[country as keyof typeof OWNER_CART_REGIONS] : [];
}
