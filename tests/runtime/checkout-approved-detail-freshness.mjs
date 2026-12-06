import assert from 'node:assert/strict';
import {productA,lineA} from '../payments/fixtures.ts';

// Real Next POST -> real PostgREST -> isolated mutable synthetic approved-detail
// row. Never touches hosted data, creates orders or calls a payment provider.
// The production detail view is pinned; this transport fixture changes only
// an already-published synthetic payload, not the live price release contract.
export async function verifyCheckoutApprovedDetailFreshness({db,env,check,report}) {
  assert.ok(['localhost','127.0.0.1'].includes(db.connectionParameters.host));
  assert.equal(new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname,'127.0.0.1');
  // NextURL normalizes loopback addresses to localhost. Match the actual browser
  // origin; do not modify or bypass the application CSRF boundary.
  const base='http://localhost:3000',product=productA(),slug=product.product_slug;
  const original=(await db.query("select pg_get_viewdef('public.feya_storefront_product_details_v1'::regclass,true) def")).rows[0].def;
  assert.ok(original);
  const restore=async()=>{
    await db.query('create or replace view public.feya_storefront_product_details_v1 with(security_invoker=true) as '+original);
    await db.query('drop table if exists public.runtime_checkout_approved_detail_fixture');
    await db.query("notify pgrst,'reload schema'");
  };
  await check('Actual loopback quote sees changed approved price, rejects removed option and unpublished product without order writes',async()=>{
    try {
      await db.query(`create table public.runtime_checkout_approved_detail_fixture(product_json jsonb not null, eligible boolean not null default true);
        alter table public.runtime_checkout_approved_detail_fixture enable row level security;
        revoke all on public.runtime_checkout_approved_detail_fixture from public,anon,authenticated;
        grant select on public.runtime_checkout_approved_detail_fixture to service_role;
        create or replace view public.feya_storefront_product_details_v1 with(security_invoker=true) as
        select (product_json->>'canonical_product_id')::uuid canonical_product_id,
        '33333333-3333-4333-8333-333333333333'::uuid seo_page_id,
        '44444444-4444-4444-8444-444444444444'::uuid source_draft_id,
        repeat('a',64) approved_content_sha256,'feya-review-207-20260924'::text source_release_ref,
        '/shop/'||(product_json->>'product_slug') url_path_snapshot,
        product_json->>'product_slug' product_slug, product_json
        from public.runtime_checkout_approved_detail_fixture where eligible;`);
      await db.query('insert into public.runtime_checkout_approved_detail_fixture(product_json) values($1::jsonb)',[JSON.stringify(product)]);
      await db.query("notify pgrst,'reload schema'");
      const endpoint=env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/feya_storefront_product_details_v1?select=product_slug&product_slug=eq.'+slug;
      let ready=false;
      for(let i=0;i<30;i++){
        const r=await fetch(endpoint,{headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY}});
        if(r.ok&&(await r.json()).some(row=>row.product_slug===slug)){ready=true;break;}
        await new Promise(resolve=>setTimeout(resolve,200));
      }
      assert.ok(ready,'Synthetic detail source unavailable');
      const quote=async(origin=base)=>{const r=await fetch(base+'/api/checkout/quote',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
        headers:{'content-type':'application/json',origin},
        body:JSON.stringify({lines:[lineA()],method:'standard',country:'DE',gift_card:false,gift_box:false})});
        assert.match(r.headers.get('cache-control')||'',/no-store/);
        return {status:r.status,body:await r.json()};};
      const foreign=await quote('https://foreign.example.invalid');
      assert.equal(foreign.status,403);assert.equal(foreign.body.code,'same_origin_required');
      const first=await quote();assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.lines[0].unit_minor,13230);
      // Raising the approved price from €189 to €207 updates the discounted quote immediately.
      const changed=structuredClone(product);changed.configurations[0].display_price_amount=207;
      await db.query('update public.runtime_checkout_approved_detail_fixture set product_json=$1::jsonb',[JSON.stringify(changed)]);
      const second=await quote();assert.equal(second.status,200,JSON.stringify(second.body));assert.equal(second.body.lines[0].unit_minor,14490);
      assert.equal(second.body.lines[0].price_changed,true);assert.equal(second.body.amounts.merchandise_minor-first.body.amounts.merchandise_minor,1260);
      changed.configurations=changed.configurations.slice(1);
      await db.query('update public.runtime_checkout_approved_detail_fixture set product_json=$1::jsonb',[JSON.stringify(changed)]);
      const removed=await quote();assert.equal(removed.status,422);assert.equal(removed.body.code,'checkout_option_unavailable');
      await db.query('update public.runtime_checkout_approved_detail_fixture set eligible=false');
      const hidden=await quote();assert.equal(hidden.status,422);assert.equal(hidden.body.code,'checkout_product_mismatch');
      await db.query('update public.runtime_checkout_approved_detail_fixture set eligible=true,product_json=$1::jsonb',[JSON.stringify(product)]);
      const recovered=await quote();assert.equal(recovered.status,200,JSON.stringify(recovered.body));
      assert.deepEqual(recovered.body.lines,first.body.lines);assert.deepEqual(recovered.body.amounts,first.body.amounts);
      report.checkout_approved_detail_freshness={scope:'real loopback HTTP and PostgREST; synthetic governed payload',initial_base_minor:18900,updated_base_minor:20700,initial_minor:13230,updated_minor:14490,removed_option:422,unpublished:422,recovered:true,order_requests:0};
    } finally { await restore(); }
  });
}
