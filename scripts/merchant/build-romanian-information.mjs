import {sourceProductSlug} from '../../lib/productSourceSlug.ts';
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fromEurMinor, formatMinor} from '../../lib/payments/marketMoney.ts';
import {ROMANIAN_TERMS_EDITION, ROMANIAN_TERMS_URL} from '../../lib/romanianMarketInfo.ts';

const colorNames = {gold:'auriu',silver:'argintiu',black:'negru',brown:'maro',white:'alb',red:'roșu',pink:'roz',blue:'albastru',holographic:'holografic'};
const style = 'body{margin:0 auto;max-width:48rem;padding:2rem max(1.2rem,4vw);color:#24201d;background:#fffdfa;font:1rem/1.6 system-ui,sans-serif}h1,h2{line-height:1.2}h1{font-family:Georgia,serif}h2{font-size:1.25rem;margin-top:2rem}a{overflow-wrap:anywhere;color:#594523;text-underline-offset:.18em}header,footer{border-bottom:1px solid #d5ccc0;padding:.6rem 0}footer{margin-top:2rem;border-top:1px solid #d5ccc0;border-bottom:0}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:.4rem;border-bottom:1px solid #e8dfd4}th:last-child,td:last-child{text-align:right}section{scroll-margin:1rem}@media print{body{padding:0;background:white}nav,.online{display:none}tr{break-inside:avoid}h2{break-after:avoid}}';
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

function document(title, body) {
  return '<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>' +
    escape(title) + ' · TheFEYA</title><style>' + style + '</style><body><header>TheFEYA</header><main><h1>' +
    escape(title) + '</h1>' + body + '</main></body></html>\n';
}

function translatedColor(color) {
  return color.split('/').map(value => {
    const translation = colorNames[value.trim().toLowerCase()];
    assert.ok(translation, 'Missing Romanian color: ' + value);
    return translation;
  }).join(' / ');
}

export function writeRomanianInformation(feed, out = new URL('../../public/ro/', import.meta.url)) {
  const sources = new URL('../../docs/merchant/ro/product-information.json', import.meta.url);
  const descriptions = JSON.parse(readFileSync(sources, 'utf8'));
  const [header, ...lines] = feed.trimEnd().split('\n');
  const keys = header.split('\t'), pages = new Map(), groups = new Set();
  for (const line of lines) {
    const row = Object.fromEntries(line.split('\t').map((value, i) => [keys[i], value]));
    const url = new URL(row.link);
    assert.equal(url.origin, 'https://thefeya.com');
    // Information sheets keep their published filenames; the shop link inside is the public address.
    const slug = sourceProductSlug(url.pathname.slice('/shop/'.length));
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.ok(descriptions[row.item_group_id], 'Missing Romanian information for ' + row.item_group_id);
    const variants = pages.get(slug) || new Map();
    const group = variants.get(row.item_group_id) || [];
    group.push(row);
    variants.set(row.item_group_id, group);
    pages.set(slug, variants);
    groups.add(row.item_group_id);
  }
  assert.equal(groups.size, Object.keys(descriptions).length, 'Orphan Romanian product description');
  const productDir = new URL('produse/', out);
  mkdirSync(productDir, {recursive:true});
  for (const [slug, variants] of pages) {
    const sections = [];
    for (const [id, rows] of variants) {
      const first = rows[0];
      const serviceField = Object.keys(first).find(key => key.startsWith('shipping(country:service:'));
      const days = first[serviceField].split(',')[0].split(':');
      const [heading, ...sentences] = descriptions[id].split('. ');
      const productUrl = new URL(first.link);
      for (const key of ['utm_source','utm_medium','utm_campaign']) productUrl.searchParams.delete(key);
      const table = rows.map(row => {
        const price = row.sale_price || row.price;
        assert.match(price, /^\d+\.\d{2} EUR$/);
        const minor = Number(price.replace(' EUR','').replace('.',''));
        return '<tr><td>' + escape(row.size) + '</td><td>' + escape(translatedColor(row.color)) +
          '</td><td>' + escape(formatMinor(fromEurMinor(minor,'RON'),'RON','ro-RO')) +
          '</td><td>' + escape(formatMinor(minor,'EUR','ro-RO')) + '</td></tr>';
      }).join('');
      sections.push('<section id="v-' + escape(id) + '"><h2>' + escape(heading.replace(/\.$/,'')) +
        '</h2>' + (sentences.length ? '<p>' + escape(sentences.join('. ')) + '</p>' : '') + '<p>Realizat manual de TheFEYA în Ucraina. Timp de producție pentru această variantă: ' +
        escape(days[3]) + '–' + escape(days[4]) + ' zile lucrătoare.</p><table><thead><tr><th scope="col">Mărime</th><th scope="col">Culoare</th><th scope="col">Preț în lei</th><th scope="col">Preț în euro</th></tr></thead><tbody>' +
        table + '</tbody></table><p class="online"><a href="' + escape(productUrl.href) + '">Vedeți modelul și alegeți varianta în magazin</a></p></section>');
    }
    const body = sections.join('') + '<p>La un set pentru două persoane, mărimea și culoarea sunt prezentate în ordinea femei / bărbați. Verificați varianta aleasă înainte de plată. Imaginile de prezentare pot include piese care se vând separat.</p>' +
      '<footer>Livrare în România: Standard 19 EUR sau Express 35 EUR. Pentru fiecare model diferit după primul, ambalarea costă încă 5 EUR. Coșul indică totalul în lei și suma de plată în moneda aleasă. <a href="' + ROMANIAN_TERMS_URL + '">Condiții, livrare și retur în limba română</a>.</footer>';
    writeFileSync(new URL(slug + '.html', productDir), document('Fișa produsului', body));
  }
  const filename = 'conditii-' + ROMANIAN_TERMS_EDITION + '.txt';
  const linesOfTerms = readFileSync(new URL(filename, out),'utf8').trimEnd().split('\n');
  const body = '<nav><a href="/terms" hreflang="en" lang="en">English terms</a> · <a href="' + filename + '" download>Descarcă documentul</a></nav>' +
    linesOfTerms.slice(1).filter(Boolean).map(line => line.startsWith('# ') ? '<h2>' + escape(line.slice(2)) + '</h2>' : '<p>' + escape(line).replace(/(https:\/\/europa\.eu\/[^\s]+_ro\.htm)/g,'<a href="$1">$1</a>') + '</p>').join('');
  writeFileSync(new URL('conditii-' + ROMANIAN_TERMS_EDITION + '.html', out), document('Condiții de vânzare pentru România', body));
  return {products: pages.size, configurations: groups.size, offers: lines.length};
}
