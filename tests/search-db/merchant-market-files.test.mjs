import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMarketFiles} from '../../scripts/merchant/build-market-files.mjs';

function byId(tsv) {
  const [first, ...lines] = tsv.trimEnd().split('\n');
  const keys = first.split('\t');
  const rows = new Map();
  for (const line of lines) {
    const cells = line.split('\t');
    assert.equal(cells.length,keys.length);
    const row=Object.fromEntries(keys.map((key,i)=>[key,cells[i]]));
    assert.ok(!rows.has(row.id)); rows.set(row.id,row);
  }
  return rows;
}

test('both regional exports retain every approved offer with the same item price, variants and photograph',()=>{
  const base=byId(readFileSync('docs/merchant/pilot-us-20261103/thefeya_us_free_listings_pilot_20261103.tsv','utf8'));
  const exports=buildMarketFiles(), uk=byId(exports.uk), world=byId(exports.international);
  assert.deepEqual([...uk.keys()], [...base.keys()]);
  assert.deepEqual([...world.keys()], [...base.keys()]);
  assert.equal(exports.pages,207);
  const shipping=Object.keys(base.values().next().value).find(k=>k.startsWith('shipping(country:service:'));
  const postal=Object.keys(base.values().next().value).find(k=>k.startsWith('shipping(country:postal_code:'));
  for(const [id, original] of base) {
    const gb=uk.get(id), other=world.get(id);
    for(const key of Object.keys(original).filter(key=>![shipping,postal,'link'].includes(key))){
      assert.equal(gb[key],original[key]);assert.equal(other[key],original[key]);
    }
    const originalUrl=new URL(original.link), link=new URL(gb.link), q=link.searchParams;
    assert.equal(link.pathname,originalUrl.pathname);assert.equal(link.origin,'https://thefeya.com');
    assert.equal(q.get('configuration'),gb.item_group_id);assert.equal(q.get('ship_to'),'GB');
    assert.equal(q.get('size') || q.get('women_size')+'/'+q.get('men_size'),gb.size);
    assert.deepEqual(gb[shipping].split(',').map(s=>s.split(':').slice(0,3)),[['GB','Standard','19.00 EUR'],['GB','Express','35.00 EUR']]);
    assert.equal(other.link,original.link);
    assert.ok(other[shipping].includes('HK:Standard:19.00 EUR')&&other[shipping].includes('SG:Express:35.00 EUR'));
    const postalAreas = ['K*','L*','M*','N*','P*','V*'];
    if (['66058dbc-f8ed-4189-ba0e-464204df96df','9cf4b355-2c03-4c05-b5ba-2ca8c49ab572'].includes(original.item_group_id)) {
      postalAreas.push('A*','B*','C*','E*','R*','S*','T*');
    }
    assert.deepEqual(other[postal].split(',').map(value=>value.split(':').slice(0,4)),
      postalAreas.flatMap(area=>[['CA',area,'Standard','19.00 EUR'],['CA',area,'Express','35.00 EUR']]));
    assert.equal(other[shipping].includes('AU:Standard:39.00 EUR'),
      ['Clothing Accessories > Suspenders','Costume Accessories > Headwear'].includes(other.product_type));
  }
});

test('European free listings retain each exact variant and quote both delivery services for each selected market', () => {
  const files = buildMarketFiles();
  const uk = byId(files.uk), europe = byId(files.europe);
  assert.deepEqual([...europe.keys()], [...uk.keys()]);
  const shipping = Object.keys(uk.values().next().value).find(name => name.startsWith('shipping(country:service:'));
  for (const [id, row] of europe) {
    const original = uk.get(id);
    const expectedUrl = new URL(original.link);
    expectedUrl.searchParams.delete('ship_to');
    expectedUrl.searchParams.set('utm_campaign', 'mc_eu_free_listings');
    const expectedShipping = ['DE', 'FR', 'NL', 'AT', 'PL', 'ES', 'PT', 'BE', 'FI', 'LV', 'LT', 'EE', 'NO', 'DK'].map(country => original[shipping].replaceAll('GB:', country + ':')).join(',');
    assert.deepEqual(row, {...original, link: expectedUrl.href, [shipping]: expectedShipping});
  }
});

test('all Swiss offers preserve variant, photograph and retail rounding through to the CHF landing', () => {
  const files = buildMarketFiles(), uk = byId(files.uk), swiss = byId(files.swiss);
  assert.deepEqual([...swiss.keys()], [...uk.keys()]);
  const shipping = Object.keys(uk.values().next().value).find(name => name.startsWith('shipping(country:service:'));
  const chPrice = value => {
    if (!value) return '';
    assert.match(value, /^\d+\.\d{2} EUR$/);
    const cents = Number(value.replace(' EUR','').replace('.',''));
    return (Math.floor((cents * 9223 + 5000) / 10000) / 100).toFixed(2) + ' CHF';
  };
  for (const [id, row] of swiss) {
    const original = uk.get(id), link = new URL(original.link);
    link.searchParams.set('utm_campaign', 'mc_ch_free_listings');
    link.searchParams.delete('ship_to');
    link.searchParams.set('ship_to', 'CH');
    const actualLink = new URL(row.link);
    actualLink.searchParams.sort();
    link.searchParams.sort();
    assert.equal(actualLink.href, link.href);
    const expectedShipping = original[shipping].replaceAll('GB:', 'CH:').replace('19.00 EUR','17.52 CHF').replace('35.00 EUR','32.28 CHF');
    assert.deepEqual(row, {...original, link: row.link, [shipping]: expectedShipping, price: chPrice(original.price), sale_price: chPrice(original.sale_price)});
  }
});

test('Italy and Japan include every offer and the Gulf file follows the account’s adult-content decisions', () => {
  const files = buildMarketFiles(), baseline = byId(files.europe);
  const shipping = Object.keys(baseline.values().next().value).find(name => name.startsWith('shipping(country:service:'));
  for (const [file, countries, expectedOffers, expectedPages, campaign] of [
    [files.expansion, ['IT','JP'], 1576, 207, 'mc_it_jp_free_listings'],
    [files.gulf, ['KW','AE','SA'], 1541, 202, 'mc_gulf_free_listings'],
  ]) {
    const rows = byId(file);
    assert.equal(rows.size, expectedOffers);
    assert.equal(new Set([...rows.values()].map(row => new URL(row.link).pathname)).size, expectedPages);
    for (const [id, row] of rows) {
      const current = baseline.get(id);
      const eu = current[shipping].split(',').filter(rate => rate.startsWith('DE:'));
      const link = new URL(current.link);
      link.searchParams.set('utm_campaign', campaign);
      assert.deepEqual(row, {...current, link:link.href,
        [shipping]:countries.flatMap(country => eu.map(rate => rate.replace(/^DE:/,country+':'))).join(',')});
    }
  }
});

test('Swedish SEK and Romanian EUR feeds select the exact priced variant and destination', () => {
  const files = buildMarketFiles(), baseline = byId(files.uk);
  for (const [file, country, currency, rate] of [[files.sweden,'SE','SEK',112360],[files.romania,'RO','EUR',10000]]) {
    const rows = byId(file);
    assert.deepEqual([...rows.keys()], [...baseline.keys()]);
    const price = value => value && ((Math.floor((Number(value.split(' ')[0].replace('.','')) * rate + 5000) / 10000)) / 100).toFixed(2) + ' ' + currency;
    for (const [id, row] of rows) {
      const original = baseline.get(id);
      const link = new URL(original.link);
      link.searchParams.set('ship_to', country);
      link.searchParams.set('utm_campaign','mc_' + country.toLowerCase() + '_free_listings');
      const actual = new URL(row.link);
      actual.searchParams.sort(); link.searchParams.sort();
      assert.equal(actual.href,link.href);
      const shipping = Object.keys(row).find(key=>key.startsWith('shipping(country:service:'));
      const rates = original[shipping].split(',').map(item=>{
        const parts = item.split(':'); parts[0] = country; parts[2] = price(parts[2]); return parts.join(':');
      });
      assert.deepEqual(row,{...original, link:row.link, price:price(original.price),
        sale_price:price(original.sale_price), [shipping]:rates.join(',')});
    }
  }
});

test('IE, HU, MX and NZ keep all 1,576 exact variants, national delivery and per-offer publishing state', () => {
  const files = buildMarketFiles();
  const original = byId(files.uk);
  const leatherGroups = new Set([
    '9cf4b355-2c03-4c05-b5ba-2ca8c49ab572',
    '66058dbc-f8ed-4189-ba0e-464204df96df',
    '4b56be10-1771-4a5c-9daa-6ae70e8650f0',
  ]);
  const expectedDistribution = {IE: 21, HU: 21, MX: 0, NZ: 1};
  for (const [country, currency, rate, shipping] of [
    ['IE','EUR',10000,['19.00','35.00']], ['HU','HUF',3696500,['7023.00','12938.00']],
    ['MX','MXN',213902,['834.21','1176.46']], ['NZ','NZD',20117,['78.45','110.64']],
  ]) {
    const rows = byId(files.countryFiles[country]);
    assert.deepEqual([...rows.keys()], [...original.keys()]);
    assert.equal(rows.size, 1576);
    const seen = new Set();
    let distribution = 0;
    for (const [id, row] of rows) {
      const gb = original.get(id), url = new URL(row.link);
      assert.equal(url.searchParams.get('ship_to'),country);
      assert.equal(url.searchParams.get('configuration'),gb.item_group_id);
      seen.add(url.pathname);
      for (const column of ['size','color','image_link','structured_title','structured_description','availability']) assert.equal(row[column],gb[column]);
      for (const column of ['price','sale_price']) {
        if (!gb[column]) { assert.equal(row[column],''); continue; }
        const cents = Number(gb[column].slice(0,-4).replace('.',''));
        const increment = currency === 'HUF' ? 100 : 1;
        const expected = Math.round(cents * rate / 10000 / increment) * increment;
        assert.equal(row[column],(expected / 100).toFixed(2) + ' ' + currency);
      }
      const shippingColumn = Object.keys(row).find(key=>key.startsWith('shipping(country:service:'));
      const fees = row[shippingColumn].split(',').map(value=>value.split(':').slice(0,3));
      assert.deepEqual(fees, shipping.map((amount,index)=>[country, index ? 'Express':'Standard', amount+' '+currency]));
      const eligible = ((country === 'IE' || country === 'HU') && leatherGroups.has(gb.item_group_id))
        || (country === 'NZ' && gb.item_group_id === '8adcff72-3599-429b-873d-48887f46b096');
      assert.equal(row.excluded_destination, eligible?'Shopping_ads':'Shopping_ads,Free_listings');
      if (eligible) distribution++;
    }
    assert.equal(seen.size,207);
    assert.equal(distribution,expectedDistribution[country]);
  }
});
