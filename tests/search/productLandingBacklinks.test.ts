import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
import {readProductLandingLinkRows} from '../../lib/searchProductLandingLinkRows.ts';

test('PDP related collection links come from immutable Page Portfolio membership',async()=>{
  const pdp=await readFile(new URL('../../app/shop/[slug]/page.tsx',import.meta.url),'utf8');
  const helper=await readFile(new URL('../../lib/searchProductLandingLinks.ts',import.meta.url),'utf8');

  const query=await readFile(new URL('../../lib/searchProductLandingLinkRows.ts',import.meta.url),'utf8');
  assert.match(helper,/readProductLandingLinkRows\(service,canonicalProductId\)/);
  assert.match(pdp,/readProductLandingLinks/);
  assert.doesNotMatch(pdp,/collectionsForProduct/);
  assert.doesNotMatch(pdp,/\/shop\?collection=/);
  assert.match(pdp,/href=\{`\/collections\/\$\{collection\.slug\}`\}/);

  assert.match(helper,/feya_search_membership_items_v1/);
  assert.match(query,/feya_search_membership_snapshots_v1/);
  assert.match(query,/phase-d-20260926/);
  assert.match(helper,/eligibility_status','eligible'/);
  assert.match(helper,/orderability_status','confirmed'/);
  assert.match(helper,/business_case_noindex/);
  assert.match(helper,/slug,/);
});

test('ambiguous page memberships preserve the choice and order of the staged snapshot reader',async()=>{
  const page={seo_page_id:'page',url_path:'/collections/shoulder-armor'};
  const ids=['older','newer'];
  const paths:string[]=[];
  const service=createClient('http://127.0.0.1:54321','local-test-key',{
    auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:async(input)=>{
      const url=new URL(input instanceof Request?input.url:input);
      const path=url.pathname.split('/').pop()!;
      paths.push(path);
      let data;
      if(paths.length===1){
        assert.equal(url.searchParams.get('member.canonical_product_id'),'eq.product');
        assert.equal(url.searchParams.get('member.eligibility_status'),'eq.eligible');
        assert.equal(url.searchParams.get('member.orderability_status'),'eq.confirmed');
        assert.equal(url.searchParams.get('page.page_type'),'eq.landing');
        assert.match(url.searchParams.get('source_revision')||'',/phase-d-20260926$/);
        data=[...ids].reverse().map(membership_snapshot_id=>({membership_snapshot_id,page}));
      }else if(path==='feya_search_membership_items_v1'){
        data=ids.map(membership_snapshot_id=>({membership_snapshot_id}));
      }else if(path==='feya_search_membership_snapshots_v1'){
        data=ids.map(membership_snapshot_id=>({membership_snapshot_id,seo_page_id:page.seo_page_id}));
      }else{
        data=[page];
      }
      return Response.json(data);
    }},
  });
  assert.deepEqual(await readProductLandingLinkRows(service,'product'),[{...page,membership_snapshot_id:'newer'}]);
  assert.deepEqual(paths,['feya_search_membership_snapshots_v1','feya_search_membership_items_v1','feya_search_membership_snapshots_v1','feya_commerce_seo_pages_v1']);
});
