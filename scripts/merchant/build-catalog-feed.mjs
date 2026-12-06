// Deterministic, offline US FREE_LISTINGS feed. Node 24; no credentials or writes to Google.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRows as pilotRows} from './build-us-pilot-feed.mjs';
import {isColorPriceException} from '../../lib/bonanzaColorPriceExceptions.ts';
import {PDP_LANDING_MEDIA_BINDINGS} from '../../lib/pdpLandingMediaBindings.ts';
import {pdpLandingParams} from '../../lib/pdpLandingSelection.ts';
import {colorChoiceLabel} from '../../lib/bonanzaColorChoices.ts';
import {publishedRegularEurMinor,publishedPriceNeedsSize,publishedPriceContractVersion} from '../../lib/storefrontPublishedPrices.ts';
import {CHECKOUT_PRICING_V1,isRemoteDestination} from '../../lib/payments/pricing.ts';
import {SHIPPING_TRANSIT_BUSINESS_DAYS} from '../../lib/payments/checkoutPolicyEvidence.ts';

import {storefrontSaleMinor} from '../../lib/storefrontSaleMath.ts';

function saleFields(regular) {
  const sale = storefrontSaleMinor(regular);
  const eur = cents => (cents / 100).toFixed(2) + ' EUR';
  return {price: eur(regular), sale_price: eur(sale)};
}
const DIR=new URL('../../docs/merchant/catalog-us-20261105/',import.meta.url);
const SIZES=['XS','S','M','L','XL','XXL','XXXL'];
export const UNSPECIFIED_GENDER_POLICY='https://support.google.com/merchants/answer/13889434?hl=en';
// Reviewed Merchant transport mapping, not a change to garment fit/Product Truth.
// Google's free-listing guide explicitly permits unisex when gender is unspecified.
// These four source records have no single specified garment audience. Never
// extend this fallback to arbitrary products, or override an explicit audience.
export const POLICY_GENDER_CASES=new Map([
  ['4488185754',{configuration:'6af8ef45-5709-4635-8149-e0254659fef5',paired:true}],
  ['4489232697',{configuration:'619990bd-8e27-4996-bb32-2f1ca9a6c32f',paired:true}],
  ['4488971627',{configuration:'5f9235ae-80e4-483c-98b3-ae7a496dc47b',paired:true}],
  ['1780729637',{configuration:'0116cc20-c437-4e4c-a07c-1e753f7743fb',paired:false}],
]);
const PAIR_SIZES=SIZES.flatMap(w=>SIZES.map(m=>w+'/'+m));
// Only explicit original-listing audience tags reviewed for this feed. No
// audience inference from photographs, styling, or ambiguous costume names.
const SOURCE_AUDIENCE_TAGS=new Map([['female_armor','female'],['burning_man_women','female']]);
const OMITTED='d42dd678-7b11-4f38-890e-411de686f418';
const sha=s=>createHash('sha256').update(s).digest('hex');
const json=u=>JSON.parse(readFileSync(u,'utf8'));
export const REMEDIES={
  EXACT_SELECTED_OFFER_REQUIRED:'Add a source-backed configuration/color deep link that preselects an exact purchasable offer and matches checkout; retain the approved copy and prices.',
  INDEPENDENT_PARTNER_SELECTION_REQUIRED:'Implement a source-backed two-partner size/color landing selection; do not collapse both partners into one size.',
  TARGET_GENDER_REVIEW_REQUIRED:'Confirm the intended garment audience in Product Truth/source attributes; do not infer gender from the model or force unisex.',
  CONFIRMED_PHOTOGRAPHED_COLOR_REQUIRED:'Confirm the default photographed color against the owner-reviewed color authority.',
  PRODUCT_IMAGE_REQUIRED:'Select and visually review an existing truthful gallery image.',
  IMAGE_REVIEW_REQUIRED:'Visually review the exact selected gallery URL and record the decision; do not reuse a review for a different image.',
};

export function inputs(){
  return {capture:json(new URL('source_live_readback.json',DIR)),
    facets:json(new URL('source_audience_readback.json',DIR)),qa:json(new URL('image_review.json',DIR)),
    confirmations:json(new URL('source_audience_confirmations.json',DIR)),
    bindings:json(new URL('../../config/approved-content-review-bindings.json',import.meta.url)),
    pilot:pilotRows(readFileSync(new URL('../../docs/merchant/pilot-us-20261103/source_live_readback.tsv',import.meta.url),'utf8'))};
}

export function assertFresh(capture,now=Date.now(),maxAgeMs=86_400_000){
  for(const p of capture.products){
    const age=now-Date.parse(p.observed_at);
    assert.ok(Number.isFinite(age)&&age>=0&&age<=maxAgeMs,'STALE_PUBLIC_READBACK:'+p.canonical_product_id);
  }
}

export function buildCatalog({capture,facets,qa,confirmations,bindings,pilot}){
  const pins=bindings.entries.filter(p=>p.canonical_product_id!==OMITTED);
  assert.equal(pins.length,207);assert.equal(capture.products.length,207);
  assert.equal(capture.source_manifest_sha256,sha(JSON.stringify(bindings)));
  const pinsById=new Map(pins.map(p=>[p.canonical_product_id,p]));
  const sortedIds=a=>a.map(p=>p.canonical_product_id).sort();
  assert.deepEqual(sortedIds(capture.products),sortedIds(pins),'capture must cover the exact frozen207 corpus');
  assert.deepEqual(sortedIds(facets.products),sortedIds(pins),'audience snapshot must cover207');
  assert.deepEqual(sortedIds(qa.products),sortedIds(pins),'image decisions must cover207');
  assert.equal(new Set(sortedIds(capture.products)).size,207,'duplicate product');
  assert.equal(facets.snapshot_code,'feya-n7-20260928-v3');
  const facetById=new Map(facets.products.map(p=>[p.canonical_product_id,p]));
  const qaById=new Map(qa.products.map(p=>[p.canonical_product_id,p]));
  assert.equal(confirmations.version,'thefeya_merchant_source_audience_confirmations_v1');
  assert.equal(confirmations.source_table,'public.feya_commerce_source_listings');
  assert.ok(Number.isFinite(Date.parse(confirmations.observed_at)),'source audience observation time required');
  const captureById=new Map(capture.products.map(p=>[p.canonical_product_id,p]));
  const confirmedById=new Map();
  for(const c of confirmations.products){
    const p=captureById.get(c.canonical_product_id);
    assert.ok(p&&p.etsy_tail===c.etsy_tail,'source audience product identity mismatch');
    assert.ok(!confirmedById.has(c.canonical_product_id),'duplicate source audience confirmation');
    assert.match(c.source_listing_id,/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
    assert.match(c.source_hash,/^[a-f0-9]{64}$/);
    assert.ok(Array.isArray(c.source_tags)&&c.source_tags.includes(c.confirmed_tag),'confirmed audience tag missing from source');
    assert.ok(SOURCE_AUDIENCE_TAGS.has(c.confirmed_tag),'unreviewed source audience tag');
    assert.equal(c.gender,SOURCE_AUDIENCE_TAGS.get(c.confirmed_tag),'source audience tag contradicts gender');
    confirmedById.set(c.canonical_product_id,c);
  }
  const pilotByGroup=new Map();
  for(const row of pilot){const group=pilotByGroup.get(row.item_group_id)||[];group.push(row);pilotByGroup.set(row.item_group_id,group);}
  assert.equal(pilot.length,84);assert.equal(pilotByGroup.size,12);
  const rows=[],manifest=[];
  for(const p of [...capture.products].sort((a,b)=>a.slug.localeCompare(b.slug))){
    const pin=pinsById.get(p.canonical_product_id);
    assert.equal(p.approved_content_sha256,pin.content_sha256,'approved content binding changed');
    assert.equal(p.url,'https://thefeya.com'+pin.url_path);
    assert.equal(p.etsy_tail,p.url.match(/-(\d+)$/)?.[1],'source listing identity mismatch');
    assert.equal(p.canonical,p.url);assert.match(p.robots,/(?:^|,\s*)index(?:,|$)/);
    assert.doesNotMatch(p.robots,/noindex|nofollow/);
    assert.ok(p.title.length>0&&p.title.length<=150);
    assert.ok(p.description.length>0&&p.description.length<=5000);
    const f=facetById.get(p.canonical_product_id),image=qaById.get(p.canonical_product_id);
    const audience=f.audience_values_json;
    const facetGender=audience.includes('women')&&!audience.includes('men')?'female'
      :audience.includes('men')&&!audience.includes('women')?'male':null;
    assert.ok(!facetGender||!p.gender||facetGender===p.gender,'audience contradicts approved text');
    const sourceAudience=confirmedById.get(p.canonical_product_id);
    const existingGender=facetGender||p.gender;
    assert.ok(!sourceAudience||!existingGender||sourceAudience.gender===existingGender,'source audience contradicts existing evidence');
    const policyCase=POLICY_GENDER_CASES.get(p.etsy_tail);
    const policyMapped=!existingGender&&!sourceAudience&&policyCase&&p.selected_landing
      &&p.selected_configuration?.id===policyCase.configuration;
    if(policyMapped)assert.deepEqual(audience,policyCase.paired?['couples']:[],'unspecified-gender mapping requires unchanged source audience');
    const gender=existingGender||sourceAudience?.gender||(policyMapped?'unisex':null);
    const reasons=new Set(p.candidate_reasons.filter(r=>r!=='TARGET_GENDER_REVIEW_REQUIRED'));
    if(!gender)reasons.add('TARGET_GENDER_REVIEW_REQUIRED');
    if(image.decision!=='PASS'||!p.images.includes(image.image_url))reasons.add('IMAGE_REVIEW_REQUIRED');
    assert.match(image.reviewed_derivative_sha256,/^[a-f0-9]{64}$/);
    const conf=p.selected_configuration;
    const landing=p.selected_landing;
    const paired=Boolean(landing?.selection.womenColorCode);
    const release=conf?.price_contract_version;
    if(release)assert.equal(release,publishedPriceContractVersion,'capture price release differs from the catalog');
    if(p.selected_size_landing){
      const link=new URL(p.selected_size_landing.url);
      assert.ok(release&&publishedPriceNeedsSize(p.canonical_product_id,conf.id),'unreviewed size-specific feed price');
      assert.equal(link.origin+link.pathname,p.url);
      assert.equal(link.searchParams.get('size'),p.selected_size_landing.size);
      assert.equal(link.searchParams.get('configuration'),conf.id);
      assert.equal(p.selected_size_landing.image_url,image.image_url);
    }
    const regularForSize=size=>release ? publishedRegularEurMinor(p.canonical_product_id,conf.id,size)
      : p.storefront_sale_applied ? conf.regular_unit_minor : conf.unit_minor;
    const amountForSize=size=>p.storefront_sale_applied ? storefrontSaleMinor(regularForSize(size)) : regularForSize(size);
    if(landing){
      const binding=PDP_LANDING_MEDIA_BINDINGS.find(b=>b.productId===p.canonical_product_id&&b.configurationId===conf?.id);
      assert.ok(binding,'unreviewed selected configuration');
      assert.equal(conf.label,binding.label);assert.equal(conf.component_code,binding.componentCode);
      assert.equal(landing.source_label,conf.label);
      assert.equal(landing.selection.configurationId,conf.id);
      if(paired){
        assert.ok(policyCase?.paired&&policyCase.configuration===conf.id,'unreviewed pair mapping');
        assert.equal(landing.source_pair_confirmed,true,'source-confirmed two-outfit membership required');
        assert.ok(binding.bundleComponents.includes('women_outfit')&&binding.bundleComponents.includes('men_outfit'));
        assert.equal(landing.selection.colorCode,null);assert.equal(landing.selection.size,null);
        assert.equal(landing.selection.womenColorCode,binding.colors.women);assert.equal(landing.selection.menColorCode,binding.colors.men);
        assert.ok(SIZES.includes(landing.selection.womenSize)&&SIZES.includes(landing.selection.menSize),'both standard partner sizes required');
        assert.equal(p.color_code,null);
        assert.equal(p.color,[...new Set([colorChoiceLabel(binding.colors.women),colorChoiceLabel(binding.colors.men)])].join(' + '));
      }else{
        assert.ok(binding.colors.color,'single-wearer photo binding required');
        assert.equal(landing.selection.colorCode,binding.colors.color);
        assert.equal(p.color_code,binding.colors.color);assert.equal(p.color,colorChoiceLabel(binding.colors.color));
        assert.equal(landing.selection.size,'M');
        for(const key of ['womenColorCode','menColorCode','womenSize','menSize'])assert.equal(landing.selection[key],null);
      }
      assert.equal(landing.url,p.url+'?'+new URLSearchParams(pdpLandingParams(landing.selection)));
      assert.equal(p.offer.url,landing.url);
      for(const observed of [landing.image_url,landing.product_first_image,landing.displayed_image,image.image_url])assert.equal(observed,binding.imageUrl);
      assert.equal(image.reviewed_derivative_sha256,binding.imageSha256);
      if(landing.source_gender){
        const sourceGender=landing.source_audience==='Women'||landing.source_label==="Women's Outfit"?'female'
          :landing.source_audience==='Men'||landing.source_label==="Men's Outfit"?'male':null;
        assert.equal(landing.source_gender,sourceGender);assert.equal(gender,sourceGender);
      }
    }
    if(!conf||p.offer?.['@type']!=='Offer')reasons.add('EXACT_SELECTED_OFFER_REQUIRED');
    if(conf&&!reasons.has('INDEPENDENT_PARTNER_SELECTION_REQUIRED')){
      assert.match(conf.id,/^[a-f0-9-]{36}$/);
      if(!conf.full_set&&!landing){
        // The three reviewed color-price harnesses already preselect this exact
        // photographed color in the UI. Other choose-first configurations stay held.
        assert.ok(isColorPriceException(p.canonical_product_id),'non-Full-Set configuration needs reviewed source selection');
        assert.equal(conf.component_code,'harness');
        assert.ok(['Brown','Black','Green'].includes(conf.configuration_color));
        assert.equal(conf.configuration_color,p.color,'selected configuration color differs from photograph');
      }
      assert.equal(p.offer.sku,conf.id);assert.equal(p.offer.priceCurrency,'EUR');
      assert.equal(p.offer.availability,'https://schema.org/InStock');
      assert.ok(Number.isSafeInteger(conf.unit_minor)&&conf.unit_minor>0);
      assert.equal(Math.round(Number(p.offer.price)*100),conf.unit_minor);
      assert.deepEqual(p.size_quotes.map(q=>q.size),paired?PAIR_SIZES:SIZES,'all standard sizes must be priced');
      if(paired)for(const q of p.size_quotes)assert.equal(q.size,q.women_size+'/'+q.men_size,'both independent dimensions must survive');
      if(release)assert.equal(conf.unit_minor,amountForSize(p.selected_size_landing?.size||landing?.selection?.size),'selected configuration price differs from the catalog');
      for(const q of p.size_quotes){
        assert.equal(q.unit_minor,amountForSize(q.size),'quoted size price differs from the catalog');
        assert.equal(q.line_minor,q.unit_minor);
      }
    }
    const holds=[...reasons].sort();
    const entry={canonical_product_id:p.canonical_product_id,etsy_tail:p.etsy_tail,title:p.title,url:p.url,
      status:holds.length?'HOLD':'READY',offer_count:holds.length?0:paired?49:7,
      configuration_id:conf?.id||null,price_eur:conf?(conf.unit_minor/100).toFixed(2):null,
      photographed_color:p.color,gender,gender_evidence:landing?.source_gender?'source_configuration':facetGender?'storefront_facet_snapshot'
        :p.gender?'approved_copy':sourceAudience?'source_listing_tag:'+sourceAudience.confirmed_tag:policyMapped?'google_unspecified_gender_mapping:'+UNSPECIFIED_GENDER_POLICY:null,
      ...(paired?{size_order:['women','men'],size_combinations:49}:{}),
      image_url:image.image_url,reasons:holds,remedies:holds.map(r=>REMEDIES[r]||'Resolve source/checkout parity: '+r)};
    manifest.push(entry);
    if(holds.length)continue;
    const prior=pilotByGroup.get(conf.id);
    if(prior){
      // Preserve all 84 accepted offer identities and values. Only title/description
      // transport changes to Google's structured fields for the AI-assisted copy.
      for(const old of prior){
        assert.equal(old.title,p.title);assert.equal(old.description,p.description);
        const price=(regularForSize(old.size)/100).toFixed(2)+' EUR';
        if(!release)assert.equal(old.price,price);
        assert.equal(old.gender,gender);
        assert.equal(old.color,p.color);assert.equal(old.image_link,image.image_url);
        assert.equal(new URL(old.link).pathname,new URL(p.url).pathname);
        assert.equal(old.id,conf.id+'-'+old.size);rows.push({...old,price});
      }
      continue;
    }
    for(const size of paired?PAIR_SIZES:SIZES){
      const [womenSize,menSize]=paired?size.split('/'):[];
      const selection=landing?{...landing.selection,...(paired?{womenSize,menSize}:{size})}:null;
      const selectedUrl=landing?p.url+'?'+new URLSearchParams(pdpLandingParams(selection)):null;
      const title=paired?p.title+' — Women '+womenSize+' / Men '+menSize:landing?p.title+' — '+conf.label:p.title;
      const description=paired?'Selected configuration: '+conf.label+". Size order: women's/men's; selected sizes "+size+'. '+p.description
        :landing?'Selected configuration: '+conf.label+'. '+p.description:p.description;
      assert.ok(title.length<=150&&description.length<=5000,'selected feed copy exceeds Google limits');
      const types={shoulders:'Shoulder Armor',arms:'Arm Armor',top_skirt:'Top and Skirt Set',women_outfit:"Women's Outfit",womens_outfit:"Women's Outfit",harness:'Harness',full_set:paired?'Couple Costume Set':'Full Set'};
      const productType=landing?types[conf.component_code]:conf.full_set?'Full Set':'Harness';
      assert.ok(productType,'selected component needs an accurate product type');
      rows.push({id:conf.id+(paired?'-W'+womenSize+'-M'+menSize:'-'+size),item_group_id:conf.id,title,description,
        link:(selectedUrl||p.url+'?')+(selectedUrl?'&':'')+'utm_source=google&utm_medium=organic_shopping&utm_campaign=mc_us_free_listings_catalog',
        image_link:image.image_url,additional_image_link:'',availability:'in_stock',price:(regularForSize(size)/100).toFixed(2)+' EUR',
        condition:'new',brand:'TheFEYA',identifier_exists:'no',
        google_product_category:'Apparel & Accessories > Costumes & Accessories > Costumes',
        product_type:'Costumes > '+productType,color:p.color.replace(/\s*\+\s*/g,'/'),size,size_system:'US',gender,
        age_group:'adult',custom_label_0:'us_catalog_20261105'});
    }
  }
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length,'duplicate offer IDs');
  const byId=new Map(rows.map(r=>[r.id,r]));
  // Fresh captures use the current published regular price. The dated pilot
  // remains the authority for every other value on its original 84 offers.
  const releasedByGroup=new Map(capture.products.filter(p=>p.selected_configuration?.price_contract_version===publishedPriceContractVersion)
    .map(p=>[p.selected_configuration.id,p.canonical_product_id]));
  for(const old of pilot){
    const productId=releasedByGroup.get(old.item_group_id);
    const minor=productId?publishedRegularEurMinor(productId,old.item_group_id,old.size):null;
    const expected=minor===null?old:{...old,price:(minor/100).toFixed(2)+' EUR'};
    assert.deepEqual(byId.get(old.id),expected,'approved pilot row removed or changed');
  }
  for(const row of rows){assert.ok(row.id.length<=50);assert.ok(row.color.split('/').length<=3);}
  const report={version:'thefeya_merchant_catalog_manifest_v1',captured_at:capture.captured_at,
    source_git_sha:capture.source_git_sha,deployment_id:capture.deployment_id,
    reviewed_at:qa.reviewed_at,channel:'FREE_LISTINGS',country:'US',currency:'EUR',
    totals:{products:207,ready:manifest.filter(p=>p.status==='READY').length,
      hold:manifest.filter(p=>p.status==='HOLD').length,offers:rows.length,preserved_pilot_offers:84},
    products:manifest};
  return {rows,report};
}

export const xmlEscape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const shippingFields=['country','service','price','min_handling_time','max_handling_time','min_transit_time','max_transit_time'];
const shippingHeader='shipping('+shippingFields.join(':')+')';
const postalShippingFields=['country','postal_code',...shippingFields.slice(1)];
const postalShippingHeader='shipping('+postalShippingFields.join(':')+')';
const businessDayFields=['shipping_handling_business_days','shipping_transit_business_days'];
// Item-level targeting keeps the existing US account services. The quoted
// international rates are for one advertised offer, as required in a feed.
function offerDelivery(handling,countries,inheritUs=false){
  assert.ok(Array.isArray(handling)&&handling.length===2&&handling.every(Number.isInteger)&&
    handling[0]>=0&&handling[1]>=handling[0],'missing or invalid production range');
  const services=countries.flatMap(country=>{
    const extra=isRemoteDestination(country)?CHECKOUT_PRICING_V1.remoteSurchargeMinor:0;
    return Object.entries(CHECKOUT_PRICING_V1.shippingMinor).map(([method,minor])=>{
      const [minTransit,maxTransit]=SHIPPING_TRANSIT_BUSINESS_DAYS[method].split('–').map(Number);
      assert.ok(Number.isInteger(minTransit)&&Number.isInteger(maxTransit)&&minTransit<=maxTransit);
      return {country,service:method==='standard'?'Standard':'Express',
        price:((minor+extra)/100).toFixed(2)+' '+CHECKOUT_PRICING_V1.currency,
        min_handling_time:handling[0],max_handling_time:handling[1],
        min_transit_time:minTransit,max_transit_time:maxTransit};
    });
  });
  if(inheritUs)services.unshift({country:'US'});
  // All destinations share the shop's Monday–Friday calendar. Google accepts
  // one unqualified range for these two non-repeatable attributes.
  return {services,businessDays:'M-F'};
}

export function toXml(rows,deliveryByGroup){
  const field=(name,value)=>'      <g:'+name+'>'+xmlEscape(value)+'</g:'+name+'>\n';
  const channelTitle=deliveryByGroup?'TheFEYA free listings catalogue':'TheFEYA US free listings catalogue';
  let out='<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n    <title>'+channelTitle+'</title>\n    <link>https://thefeya.com</link>\n    <description>Owner-approved catalogue; photographed color and standard sizes.</description>\n';
  for(const row of rows){
    out+='    <item>\n';
    for(const key of ['id','item_group_id'])out+=field(key,row[key]);
    for(const key of ['title','description'])out+='      <g:structured_'+key+'>\n        <g:digital_source_type>trained_algorithmic_media</g:digital_source_type>\n        <g:content>'+xmlEscape(row[key])+'</g:content>\n      </g:structured_'+key+'>\n';
    for(const [key,value] of Object.entries(row)){
      if(['id','item_group_id','title','description','additional_image_link'].includes(key)||!value)continue;
      out+=field(key,value);
    }
    for(const url of row.additional_image_link.split(',').filter(Boolean))out+=field('additional_image_link',url);
    if(deliveryByGroup){
      const {services,businessDays}=deliveryByGroup.get(row.item_group_id);
      for(const service of services){
        out+='      <g:shipping>\n';
        for(const [key,value] of Object.entries(service))out+='  '+field(key,value);
        out+='      </g:shipping>\n';
      }
      for(const key of businessDayFields)out+=field(key,businessDays);
    }
    // The active account source currently targets FREE_LISTINGS only; also keep
    // an explicit destination exclusion if someone later links an Ads account.
    out+=field('excluded_destination','Shopping_ads');
    out+='    </item>\n';
  }
  return out+'  </channel>\n</rss>\n';
}

// Google text-feed syntax: digital_source_type:"content". Double quotes inside
// a structured sub-attribute are doubled, not backslash-escaped. Keep the
// already configured source URL and TSV format; no browser settings change.
export function toMerchantTsv(rows,deliveryByGroup){
  const structured=value=>'trained_algorithmic_media:"'+String(value).replace(/"/g,'""')+'"';
  const columns=['id','item_group_id','structured_title','structured_description',
    ...Object.keys(rows[0]).filter(k=>!['id','item_group_id','title','description'].includes(k)),
    'excluded_destination',...(deliveryByGroup?[shippingHeader,postalShippingHeader,...businessDayFields]:[])];
  const cell=value=>{const s=String(value??'');assert.doesNotMatch(s,/[\t\r\n]/);return s;};
  return [columns.join('\t'),...rows.map(row=>{
    const record={...row,structured_title:structured(row.title),
      structured_description:structured(row.description),excluded_destination:'Shopping_ads'};
    if(deliveryByGroup){
      const {services,businessDays}=deliveryByGroup.get(row.item_group_id);
      for(const [header,fields] of [[shippingHeader,shippingFields],[postalShippingHeader,postalShippingFields]]){
        record[header]=services.filter(service=>Boolean(service.postal_code)===(header===postalShippingHeader))
          .map(service=>fields.map(key=>service[key]??'').join(':')).join(',');
      }
      for(const key of businessDayFields)record[key]=businessDays;
    }
    return columns.map(c=>cell(record[c])).join('\t');
  })].join('\n')+'\n';
}

// Reviewed against the selected item and its public photo. Other harnesses can
// be costume sets, so the classifications belong to exact configurations.
const clothingAccessories = 'Apparel & Accessories > Clothing Accessories';
const suspenderCategory = {
  google_product_category: clothingAccessories + ' > Suspenders',
  product_type: 'Clothing Accessories > Suspenders',
};
// The five Canadian postal zones cover Ontario. Limit this first release to
// the two reviewed standalone suspenders, in the photographed brown option.
const ontarioPostalZones=['K*','L*','M*','N*','P*'];
const ontarioSuspenders=new Set(['66058dbc-f8ed-4189-ba0e-464204df96df','9cf4b355-2c03-4c05-b5ba-2ca8c49ab572']);
const accessoryCategories = new Map([
  ['66058dbc-f8ed-4189-ba0e-464204df96df', suspenderCategory],
  ['9cf4b355-2c03-4c05-b5ba-2ca8c49ab572', suspenderCategory],
  ['4b56be10-1771-4a5c-9daa-6ae70e8650f0', {
    google_product_category: clothingAccessories,
    product_type: 'Clothing Accessories > Chest Harnesses',
  }],
]);

export function buildFiles(data){
  const {rows,report}=buildCatalog(data);
  // The manifests describe the dated Google/readback review. The live XML and
  // configured TSV use the same published price as the storefront and checkout.
  const productByConfiguration=new Map(report.products.map(p=>[p.configuration_id,p.canonical_product_id]));
  const productionDays=json(new URL('production-business-days-20261123.json',DIR));
  const deliveryByGroup=new Map(report.products.filter(p=>p.status==='READY').map(p=>
    [p.configuration_id,offerDelivery(productionDays[p.canonical_product_id],['HK'],true)]));
  for(const group of ontarioSuspenders){
    const handling=productionDays[productByConfiguration.get(group)];
    const canadianServices=offerDelivery(handling,['CA']).services;
    for(const postal_code of ontarioPostalZones){
      deliveryByGroup.get(group).services.push(...canadianServices.map(service=>({...service,postal_code})));
    }
  }
  const liveRows=rows.map(row=>{
    const productId=productByConfiguration.get(row.item_group_id);
    assert.ok(productId,'feed offer has no reviewed product identity');
    const amount=publishedRegularEurMinor(productId,row.item_group_id,row.size);
    const regular = amount ?? Math.round(Number.parseFloat(row.price) * 100);
    const priced={...row,...saleFields(regular)};
    if(publishedPriceNeedsSize(productId,row.item_group_id)||ontarioSuspenders.has(row.item_group_id)){
      const link=new URL(row.link);
      link.searchParams.set('configuration',row.item_group_id);
      link.searchParams.set('size',row.size);
      if(ontarioSuspenders.has(row.item_group_id))link.searchParams.set('color','brown');
      priced.link=link.href;
    }
    return priced;
  });
  // Both full sets were quoted for Singapore in every standard size.
  const singaporeSets=[
    'f17cad18-1bc9-4d89-9163-d11239fb7fc0', // Silver stage bodysuit set
    '5094a13c-8d15-4685-8fed-43e2942b94ea', // White and silver warrior armor
  ];
  for(const group of singaporeSets){
    const setRows=liveRows.filter(row=>row.item_group_id===group);
    if(setRows.length===SIZES.length&&SIZES.every(size=>setRows.some(row=>row.size===size))&&
        setRows.every(row=>/^\d+\.\d{2} EUR$/.test(row.sale_price||row.price)&&Number.parseFloat(row.sale_price||row.price)>=310)){
      const productId=productByConfiguration.get(group);
      deliveryByGroup.set(group,offerDelivery(productionDays[productId],['HK','SG'],true));
    }
  }
  // A single selected item can cross a local import threshold even when another
  // configuration on the same product page does not. Never copy a Full Set price.
  const extraOffers=json(new URL('international-offers-20261123.json',DIR));
  for(const offer of extraOffers){
    const page=data.capture.products.find(p=>p.canonical_product_id===offer.productId);
    const parent=liveRows.find(row=>productByConfiguration.get(row.item_group_id)===offer.productId&&row.size===offer.size);
    assert.ok(parent&&page&&page.images.includes(offer.imageUrl),'international offer lost its original photo or size');
    assert.ok(!deliveryByGroup.has(offer.configurationId),'configuration already published');
    const price=publishedRegularEurMinor(offer.productId,offer.configurationId,offer.size);
    assert.ok(Number.isInteger(price)&&price>0,'missing independent configuration price');
    const countries=offer.countries.filter(country=>{
      assert.ok(country==='AU'||country==='SG','unreviewed international destination');
      return storefrontSaleMinor(price)>=(country==='AU'?66000:31000);
    });
    if(!countries.length)continue;
    const link=new URL(page.url);
    link.search=new URLSearchParams({configuration:offer.configurationId,color:offer.color.toLowerCase(),
      size:offer.size,utm_source:'google',utm_medium:'organic_shopping',utm_campaign:'mc_international_free_listings'}).toString();
    liveRows.push({...parent,id:offer.configurationId+'-'+offer.size,item_group_id:offer.configurationId,
      title:offer.title,description:offer.description,...saleFields(price),color:offer.color,
      product_type:offer.productType,link:link.href,image_link:offer.imageUrl,additional_image_link:'',
      custom_label_0:'international_single_items_20261123'});
    deliveryByGroup.set(offer.configurationId,offerDelivery(productionDays[offer.productId],countries));
  }
  const publishedRows = liveRows.map(row => {
    const category = accessoryCategories.get(row.item_group_id);
    return category ? {...row, ...category} : row;
  });
  const columns=['canonical_product_id','etsy_tail','status','offer_count','configuration_id','price_eur','photographed_color','gender','title','url','reasons','remedies'];
  const cell=v=>{const s=Array.isArray(v)?v.join(' | '):String(v??'');assert.doesNotMatch(s,/[\t\r\n]/);return s;};
  return {report,files:{'thefeya_us_free_listings_catalog_20261105.xml':toXml(publishedRows,deliveryByGroup),
    '../pilot-us-20261103/thefeya_us_free_listings_pilot_20261103.tsv':toMerchantTsv(publishedRows,deliveryByGroup),
    'readiness_manifest.json':JSON.stringify(report,null,2)+'\n',
    'readiness_manifest.tsv':[columns.join('\t'),...report.products.map(p=>columns.map(c=>cell(p[c])).join('\t'))].join('\n')+'\n'}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const data=inputs();if(process.argv.includes('--publish-preflight'))assertFresh(data.capture);
  const {report,files}=buildFiles(data);
  for(const [name,content] of Object.entries(files)){
    const path=new URL(name,DIR);
    if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),content,name+' must be regenerated');
    else writeFileSync(path,content);
  }
  console.log(JSON.stringify(report.totals));
}
