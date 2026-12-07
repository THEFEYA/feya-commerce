import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {checkoutDeliveryCharges} from '../../lib/payments/pricing.ts';
import {fromEurMinor} from '../../lib/payments/marketMoney.ts';
import {SHIPPING_TRANSIT_BUSINESS_DAYS} from '../../lib/payments/checkoutPolicyEvidence.ts';

const directory = new URL('../../docs/merchant/', import.meta.url);
const source = new URL('pilot-us-20261103/thefeya_us_free_listings_pilot_20261103.tsv', directory);
const capture = new URL('catalog-us-20261105/source_live_readback.json', directory);
const production = new URL('catalog-us-20261105/production-business-days-20261123.json', directory);
const delivery = 'shipping(country:service:price:min_handling_time:max_handling_time:min_transit_time:max_transit_time)';
const regional = delivery.replace('country:service', 'country:postal_code:service');
const europeanMarkets = ['DE', 'FR', 'NL', 'AT', 'PL', 'ES', 'PT', 'BE', 'FI', 'LV', 'LT', 'EE', 'NO', 'DK'];
// Separate destinations whose free-listings policy excludes adult-oriented offers.
const expansionMarkets = ['IT', 'JP'];
const gulfMarkets = ['KW', 'AE', 'SA'];
const gulfExcludedGroups = new Set([
  // Identical country restriction applies in HK/SG. Same five groups, verified 2026-12-07.
  '0f849f66-1594-4689-b86c-fb4e6aca62c3',
  '4b56be10-1771-4a5c-9daa-6ae70e8650f0',
  '66058dbc-f8ed-4189-ba0e-464204df96df',
  '9cf4b355-2c03-4c05-b5ba-2ca8c49ab572',
  'dc3b0fea-fc8e-4154-852e-dbdbcc3f6fbf',
]);
const ontario = ['K*','L*','M*','N*','P*'];
// ACCC expressly excludes braces and headwear from the textile care-labelling standard.
// Garment sets that happen to include either item do not inherit that exemption.
const auAccessoryTypes = new Set(['Clothing Accessories > Suspenders','Costume Accessories > Headwear']);

function rates(country, handling, postcode, currency = 'EUR') {
  return ['standard','express'].map(method => {
    const {shipping, remote} = checkoutDeliveryCharges(method, country, 1, currency);
    const transit = SHIPPING_TRANSIT_BUSINESS_DAYS[method].split('–');
    return [country, ...(postcode ? [postcode] : []), method === 'standard' ? 'Standard' : 'Express',
      ((shipping + remote) / 100).toFixed(2) + ' ' + currency, ...handling, ...transit].join(':');
  });
}

function swissPrice(value) {
  if (!value) return '';
  assert.match(value, /^\d+\.\d{2} EUR$/);
  const cents = Number(value.slice(0, -4).replace('.', ''));
  return (fromEurMinor(cents, 'CHF') / 100).toFixed(2) + ' CHF';
}

function format(headers, rows) {
  return [headers.join('\t'), ...rows.map(row => headers.map(name => row[name] ?? '').join('\t'))].join('\n') + '\n';
}

export function buildMarketFiles() {
  const [header, ...lines] = readFileSync(source, 'utf8').trimEnd().split('\n');
  const headers = header.split('\t');
  const regionalHeaders = headers.filter(key => key !== regional);
  assert.ok(headers.includes(delivery) && headers.includes(regional));
  const products = JSON.parse(readFileSync(capture, 'utf8')).products;
  const byPage = new Map(products.map(p => [p.url, p]));
  const days = JSON.parse(readFileSync(production, 'utf8'));
  const allIds = new Set(), pages = new Set(), international = [], uk = [], europe = [], swiss = [];
  const expansion = [], gulf = [];
  for (const line of lines) {
    const cells = line.split('\t');
    assert.equal(cells.length, headers.length, 'incomplete catalogue row');
    const offer = Object.fromEntries(headers.map((key,i) => [key, cells[i]]));
    const link = new URL(offer.link);
    const page = link.origin + link.pathname;
    const product = byPage.get(page);
    assert.ok(product && !allIds.has(offer.id) && offer.excluded_destination === 'Shopping_ads');
    allIds.add(offer.id); pages.add(page);
    const handling = days[product.canonical_product_id];
    assert.ok(Array.isArray(handling) && handling.length === 2);
    const countries = ['HK','SG'];
    if (auAccessoryTypes.has(offer.product_type)) countries.push('AU');
    // Keep the accepted, US-labelled source and its local account shipping service.
    international.push({...offer,
      [delivery]: ['US::::::', ...countries.flatMap(c => rates(c, handling))].join(','),
      [regional]: ontario.flatMap(postcode => rates('CA', handling, postcode)).join(','),
    });
    const query = link.searchParams;
    query.set('configuration', offer.item_group_id);
    if (!query.has('women_size')) {
      query.set('size', offer.size);
      if (!query.has('color') && product.color_code) query.set('color', product.color_code);
    } else {
      assert.equal(query.get('women_size') + '/' + query.get('men_size'), offer.size);
    }
    query.set('ship_to','GB');
    query.set('utm_source','google'); query.set('utm_medium','organic_shopping');
    query.set('utm_campaign','mc_gb_free_listings');
    uk.push({...offer, link:link.href, [delivery]:rates('GB', handling).join(',')});

    const euLink = new URL(link);
    euLink.searchParams.delete('ship_to');
    euLink.searchParams.set('utm_campaign', 'mc_eu_free_listings');
    europe.push({
      ...offer,
      link: euLink.href,
      [delivery]: europeanMarkets.flatMap(country => rates(country, handling)).join(','),
    });
    const newOffer = (markets, campaign) => {
      const marketLink = new URL(euLink);
      marketLink.searchParams.set('utm_campaign', campaign);
      return {...offer, link: marketLink.href,
        [delivery]: markets.flatMap(country => rates(country, handling)).join(',')};
    };
    expansion.push(newOffer(expansionMarkets, 'mc_it_jp_free_listings'));
    if (!gulfExcludedGroups.has(offer.item_group_id)) {
      gulf.push(newOffer(gulfMarkets, 'mc_gulf_free_listings'));
    }
    const swissLink = new URL(euLink);
    swissLink.searchParams.set('ship_to', 'CH');
    swissLink.searchParams.set('utm_campaign', 'mc_ch_free_listings');
    swiss.push({...offer, link: swissLink.href, price: swissPrice(offer.price), sale_price: swissPrice(offer.sale_price),
      [delivery]: rates('CH', handling, undefined, 'CHF').join(',')});
  }
  assert.equal(pages.size, byPage.size, 'market exports must cover the entire approved catalogue');
  assert.equal(allIds.size, international.length);
  return {
    uk: format(regionalHeaders, uk),
    europe: format(regionalHeaders, europe),
    swiss: format(regionalHeaders, swiss),
    expansion: format(regionalHeaders, expansion),
    gulf: format(regionalHeaders, gulf),
    international: format(headers, international),
    pages: pages.size,
    offers: allIds.size,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const files = buildMarketFiles();
  const out = new URL('../../public/merchant/', import.meta.url);
  mkdirSync(out, {recursive:true});
  writeFileSync(new URL('thefeya-gb.tsv',out), files.uk);
  writeFileSync(new URL('thefeya-eu.tsv',out), files.europe);
  writeFileSync(new URL('thefeya-ch.tsv',out), files.swiss);
  writeFileSync(new URL('thefeya-it-jp.tsv',out), files.expansion);
  writeFileSync(new URL('thefeya-gulf.tsv',out), files.gulf);
  writeFileSync(new URL('thefeya-catalog.tsv',out), files.international);
  console.log('Merchant exports: ' + files.pages + ' product pages, ' + files.offers + ' offers per primary file.');
}
