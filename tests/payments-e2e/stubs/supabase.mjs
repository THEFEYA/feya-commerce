// Supabase client double: rpc() executes the real SQL function in PostgreSQL via psql.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {PRODUCTS} from './storefront-presentation.mjs';

function literal(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : `'${value}'`;
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return `'${text.replace(/'/g, "''")}'`;
}

export const calls = [];
// Keep the real approved-detail reader and every pricing/presentation adapter
// in the test. Only substitute the Data API transport and synthetic rows.
export const detailReads = [];
export const detailFailures = new Map();
export function createClient() {
  return {
    from(name) {
      assert.equal(name,'feya_storefront_product_details_v1','Checkout must never read catalog/recommendation tables');
      return {select(columns) {
        assert.equal(columns,'canonical_product_id,seo_page_id,source_draft_id,approved_content_sha256,source_release_ref,url_path_snapshot,product_slug,product_json');
        return {eq(field,slug) {
          assert.equal(field,'product_slug');
          return {async maybeSingle() {
            detailReads.push(slug);
            if(detailFailures.has(slug)) return {data:null,error:{code:detailFailures.get(slug)}};
            const product=PRODUCTS.get(slug);
            if(!product)return {data:null,error:null};
            return {data:{canonical_product_id:product.canonical_product_id,
              seo_page_id:'33333333-3333-4333-8333-333333333333',
              source_draft_id:'44444444-4444-4444-8444-444444444444',
              approved_content_sha256:'a'.repeat(64),source_release_ref:'feya-review-207-20260924',
              url_path_snapshot:'/shop/'+slug,product_slug:slug,product_json:structuredClone(product)},error:null};
          }};
        }};
      }};
    },
    async rpc(name, args = {}) {
      if (!/^feya_pay_[a-z0-9_]+$/.test(name)) throw new Error('unexpected rpc ' + name);
      calls.push(name);
      const params = Object.entries(args).map(([k, v]) => `${k} => ${literal(v)}`).join(', ');
      const sql = `select to_jsonb(public.${name}(${params}));`;
      try {
        const out = execFileSync('psql', ['-X', '-q', '-tA', '-v', 'ON_ERROR_STOP=1', '-d', process.env.FEYA_PAYMENTS_TEST_DB, '-c', 'set role service_role', '-c', sql], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
        const line = out.trim().split('\n').filter(Boolean).pop() || 'null';
        return {data: JSON.parse(line), error: null};
      } catch (error) {
        const stderr = String(error.stderr || error.message);
        const match = /ERROR:\s+([^\n]+)/.exec(stderr);
        return {data: null, error: {message: match ? match[1].trim() : stderr.slice(0, 300)}};
      }
    },
  };
}
