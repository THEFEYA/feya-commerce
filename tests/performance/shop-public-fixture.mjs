import assert from 'node:assert/strict';

// Decode only the plain published catalog model in the pinned application's
// Flight document. Preserve object identity where React refers to a prior path.
export function catalogFromHtml(html) {
  const chunks = [];
  for (const match of html.matchAll(/<script\b[^>]*>self\.__next_f\.push\(([\s\S]*?)\)<\/script>/g)) {
    const [kind, value] = JSON.parse(match[1]);
    if (kind === 1) chunks.push(value);
  }
  const models = new Map();
  for (const line of chunks.join('').split('\n')) {
    const match = /^([0-9a-f]+):([\[{].*)$/.exec(line);
    if (match) models.set(match[1], JSON.parse(match[2]));
  }
  let wire;
  function find(value) {
    if (!value || typeof value !== 'object') return;
    if (value.format === 'columns-v1' && Array.isArray(value.values)) {
      assert.equal(wire, undefined, 'Expected one published catalog');
      wire = value;
      return;
    }
    for (const item of Object.values(value)) find(item);
  }
  for (const model of models.values()) find(model);
  assert.equal(wire?.values.length, 207);
  const memo = new Map();
  function decode(value) {
    if (typeof value === 'string' && value.startsWith('$')) {
      if (value.startsWith('$$')) return value.slice(1);
      assert.match(value, /^\$[0-9a-f]+(?::[^:\s]+)*$/);
      const [id, ...keys] = value.slice(1).split(':');
      let item = models.get(id);
      assert.ok(item, 'Unknown Flight reference');
      for (const key of keys) {
        if (typeof item === 'string' && item.startsWith('$')) item = decode(item);
        item = key === 'props' && Array.isArray(item) && item[0] === '$' ? item[3] : item[key];
        assert.notEqual(item, undefined, 'Missing Flight property');
      }
      return decode(item);
    }
    if (!value || typeof value !== 'object') return value;
    if (memo.has(value)) return memo.get(value);
    const copy = Array.isArray(value) ? [] : {};
    memo.set(value, copy);
    for (const [k,v] of Object.entries(value)) copy[k] = decode(v);
    return copy;
  }
  const products = wire.values.map(row => {
    assert.equal(row.length, wire.fields.length);
    return Object.fromEntries(wire.fields.map((field,i) => [field, decode(row[i])]));
  });
  assert.equal(new Set(products.map(p => p.canonical_product_id)).size, 207);
  assert.ok(products.every(p => p.primary_image_url && p.product_slug && Array.isArray(p.facets.colors)));
  const firstPage = [...html.matchAll(/<a\b[^>]*\bdata-testid="product-card-([^"]+)"/g)].map(m => m[1]);
  assert.equal(firstPage.length, 20);
  return {products,firstPage};
}
