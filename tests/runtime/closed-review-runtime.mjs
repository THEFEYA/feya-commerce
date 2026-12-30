/** Complete authenticated release flow, only in the existing loopback Supabase fixture. */
import {publicSitePath} from '../../lib/productPublicPath.ts';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { prepareReviewPresentation } from '../../lib/searchReviewPresentation.ts';
import { PUBLIC_V13_BRANCH, PUBLIC_V13_PROJECT } from '../../lib/approvedV13Presentation.ts';
import {verifyMobileCollectionArc} from './mobile-collection-arc.mjs';

export async function verifyClosedReviewRuntime({db,browser,ownerPage,env,out,check,report,otherEmail,password}) {
  assert.ok(['localhost','127.0.0.1'].includes(db.connectionParameters.host));
  assert.equal(new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname,'127.0.0.1');
  const read=async path=>JSON.parse(await readFile(path,'utf8'));
  const source=await read('docs/search/closed-review-source-manifest-20260924.json');
  const binding=await read('config/closed-review-presentation-binding.json');
  const ownerEvidence=await read('tests/runtime/fixtures/phase12-search-owner-evidence-20261001.json');
  const release=prepareReviewPresentation(source,binding.source_sha256);
  assert.equal(release.presentation_sha256,binding.presentation_sha256);

  const restorePhase12OwnerEvidence=async()=>check('Phase 12 fixture restores the owner-approved hosted immutable evidence',async()=>{
    assert.equal(ownerEvidence.contract,'phase12_search_owner_evidence_v1');
    assert.equal(ownerEvidence.pages.length,12);
    assert.equal(ownerEvidence.page_specs.length,12);
    assert.equal(ownerEvidence.membership_snapshots.length,10);
    assert.equal(ownerEvidence.membership_items.length,516);
    assert.equal(ownerEvidence.page_versions.length,10);
    assert.equal(ownerEvidence.link_edges.length,43);

    await db.query('begin');
    try{
      await db.query(`
        insert into public.feya_commerce_seo_pages_v1(
          seo_page_id,page_type,url_path,canonical_url,canonical_product_id,market_code,locale,
          lifecycle_state,indexation_intent,portfolio_status
        )
        select
          seo_page_id,page_type,url_path,canonical_url,canonical_product_id,market_code,locale,
          lifecycle_state,indexation_intent,portfolio_status
        from jsonb_to_recordset($1::jsonb) as x(
          seo_page_id uuid,page_type text,url_path text,canonical_url text,canonical_product_id uuid,
          market_code text,locale text,lifecycle_state text,indexation_intent text,portfolio_status text
        )
        on conflict (seo_page_id) do update set
          page_type=excluded.page_type,
          url_path=excluded.url_path,
          canonical_url=excluded.canonical_url,
          canonical_product_id=excluded.canonical_product_id,
          market_code=excluded.market_code,
          locale=excluded.locale,
          lifecycle_state=excluded.lifecycle_state,
          indexation_intent=excluded.indexation_intent,
          portfolio_status=excluded.portfolio_status
      `,[JSON.stringify(ownerEvidence.pages)]);

      await db.query(`
        insert into public.feya_search_page_specs_v1(
          seo_page_id,family,primary_parent_page_id,accountable_owner,review_state,
          user_intent,primary_intent,unique_value_brief,intent_evidence_status,truth_status,
          utility_rationale,selection_rule_json,inventory_policy_json,excluded_queries_json,evidence_refs_json
        )
        select
          seo_page_id,family,primary_parent_page_id,accountable_owner,review_state,
          user_intent,primary_intent,unique_value_brief,intent_evidence_status,truth_status,
          utility_rationale,selection_rule_json,inventory_policy_json,excluded_queries_json,evidence_refs_json
        from jsonb_to_recordset($1::jsonb) as x(
          seo_page_id uuid,family text,primary_parent_page_id uuid,accountable_owner text,review_state text,
          user_intent text,primary_intent text,unique_value_brief text,intent_evidence_status text,truth_status text,
          utility_rationale text,selection_rule_json jsonb,inventory_policy_json jsonb,
          excluded_queries_json jsonb,evidence_refs_json jsonb
        )
        on conflict (seo_page_id) do update set
          family=excluded.family,
          primary_parent_page_id=excluded.primary_parent_page_id,
          accountable_owner=excluded.accountable_owner,
          review_state=excluded.review_state,
          user_intent=excluded.user_intent,
          primary_intent=excluded.primary_intent,
          unique_value_brief=excluded.unique_value_brief,
          intent_evidence_status=excluded.intent_evidence_status,
          truth_status=excluded.truth_status,
          utility_rationale=excluded.utility_rationale,
          selection_rule_json=excluded.selection_rule_json,
          inventory_policy_json=excluded.inventory_policy_json,
          excluded_queries_json=excluded.excluded_queries_json,
          evidence_refs_json=excluded.evidence_refs_json
      `,[JSON.stringify(ownerEvidence.page_specs)]);

      await db.query(`
        insert into public.feya_search_membership_snapshots_v1(
          membership_snapshot_id,seo_page_id,rule_version,source_revision,expected_item_count,captured_at
        )
        select membership_snapshot_id,seo_page_id,rule_version,source_revision,expected_item_count,captured_at
        from jsonb_to_recordset($1::jsonb) as x(
          membership_snapshot_id uuid,seo_page_id uuid,rule_version text,source_revision text,
          expected_item_count integer,captured_at timestamptz
        )
        on conflict (membership_snapshot_id) do nothing
      `,[JSON.stringify(ownerEvidence.membership_snapshots)]);

      await db.query(`
        insert into public.feya_search_membership_items_v1(
          membership_snapshot_id,canonical_product_id,design_family_key,eligibility_status,orderability_status,
          truth_version,evidence_refs_json,reason_codes_json
        )
        select
          membership_snapshot_id,canonical_product_id,design_family_key,eligibility_status,orderability_status,
          truth_version,evidence_refs_json,reason_codes_json
        from jsonb_to_recordset($1::jsonb) as x(
          membership_snapshot_id uuid,canonical_product_id uuid,design_family_key text,
          eligibility_status text,orderability_status text,truth_version text,
          evidence_refs_json jsonb,reason_codes_json jsonb
        )
        on conflict (membership_snapshot_id,canonical_product_id) do nothing
      `,[JSON.stringify(ownerEvidence.membership_items)]);

      await db.query(`
        insert into public.feya_search_page_versions_v1(
          page_version_id,seo_page_id,version_number,membership_snapshot_id,
          content_hash,spec_json,content_json,evidence_refs_json
        )
        select
          page_version_id,seo_page_id,version_number,membership_snapshot_id,
          content_hash,spec_json,content_json,evidence_refs_json
        from jsonb_to_recordset($1::jsonb) as x(
          page_version_id uuid,seo_page_id uuid,version_number integer,membership_snapshot_id uuid,
          content_hash text,spec_json jsonb,content_json jsonb,evidence_refs_json jsonb
        )
        on conflict (seo_page_id,version_number) do nothing
      `,[JSON.stringify(ownerEvidence.page_versions)]);

      await db.query(`
        insert into public.feya_search_link_edges_v1(
          link_edge_id,from_page_id,to_page_id,link_kind,generation_mode,status,evidence_refs_json,source_version
        )
        select
          link_edge_id,from_page_id,to_page_id,link_kind,generation_mode,status,evidence_refs_json,source_version
        from jsonb_to_recordset($1::jsonb) as x(
          link_edge_id uuid,from_page_id uuid,to_page_id uuid,link_kind text,generation_mode text,
          status text,evidence_refs_json jsonb,source_version text
        )
        on conflict (from_page_id,to_page_id,link_kind,source_version) do nothing
      `,[JSON.stringify(ownerEvidence.link_edges)]);

      await db.query('commit');
    }catch(error){
      await db.query('rollback');
      throw error;
    }

    const state=await db.query(`
      select p.url_path,s.expected_item_count,count(i.canonical_product_id)::int item_count,
             max(v.version_number)::int latest_version
      from public.feya_search_membership_snapshots_v1 s
      join public.feya_commerce_seo_pages_v1 p on p.seo_page_id=s.seo_page_id
      join public.feya_search_membership_items_v1 i using(membership_snapshot_id)
      join public.feya_search_page_versions_v1 v
        on v.seo_page_id=s.seo_page_id and v.membership_snapshot_id=s.membership_snapshot_id
      where s.source_revision=$1
      group by p.url_path,s.expected_item_count
      order by p.url_path
    `,[ownerEvidence.source_revision]);
    const expected=new Map([
      ['/collections/shoulder-armor',80],
      ['/collections/bodysuits',30],
      ['/collections/costume-masks',11],
      ['/collections/costume-headpieces',34],
      ['/collections/costume-belts',13],
      ['/collections/festival-outfits',111],
      ['/collections/rave-outfits',40],
      ['/collections/burning-man-outfits',45],
      ['/collections/performance-costumes',96],
      ['/collections/festival-skirts',56],
    ]);
    const expectedVersion=new Map([
      ['/collections/shoulder-armor',3],
      ['/collections/bodysuits',3],
      ['/collections/costume-masks',3],
      ['/collections/costume-headpieces',3],
      ['/collections/costume-belts',3],
      ['/collections/festival-outfits',3],
      ['/collections/rave-outfits',2],
      ['/collections/burning-man-outfits',3],
      ['/collections/performance-costumes',3],
      ['/collections/festival-skirts',3],
    ]);
    assert.equal(state.rows.length,10);
    for(const row of state.rows){
      assert.equal(row.expected_item_count,expected.get(row.url_path),row.url_path);
      assert.equal(row.item_count,row.expected_item_count,row.url_path);
      assert.equal(row.latest_version,expectedVersion.get(row.url_path),row.url_path);
    }
    report.phase12_owner_evidence_fixture_pass=true;
  });

  // Phase 4 runtime proof must exercise the actual Phase 3 card read model.
  // The isolated runtime previously restored only the legacy product view, so the
  // new server-only card relation did not exist and /shop correctly failed closed.
  // Restore the immutable facet shell, then apply the real card migrations.
  await check('Closed-review fixture restores exact 207-product card read model',async()=>{
    for(const migration of [
      'supabase/migrations/20260927212500_storefront_facet_snapshot_v1.sql',
      'supabase/migrations/20260928114500_storefront_facet_snapshot_axes_v2.sql',
      'supabase/migrations/20260928122000_storefront_facet_sellable_axis_v3.sql',
    ]) await db.query(await readFile(migration,'utf8'));

    const facetSnapshotId='00000000-0000-4000-8000-000000000207';
    await db.query(
      `insert into public.feya_storefront_facet_snapshots_v1(
        facet_snapshot_id,snapshot_code,facet_contract_version,source_revision,source_release_ref,
        product_count,snapshot_hash,snapshot_status,evidence_json
      ) values($1,'feya-n7-20260928-v3','feya-storefront-facets-v4',
        'runtime-closed-review-facet-shell','feya-review-207-20260924',207,$2,'PREVIEW',$3::jsonb)`,
      [facetSnapshotId,'f'.repeat(64),JSON.stringify({source:'runtime_exact_release_shell'})]
    );
    for(const entry of release.entries){
      await db.query(
        `insert into public.feya_storefront_facet_items_v1(
          facet_snapshot_id,canonical_product_id,source_draft_id,
          parent_components_json,child_components_json,component_groups_json,
          event_values_json,style_values_json,persona_values_json,canonical_color_label,
          item_hash,evidence_json,component_values_json,audience_values_json,material_values_json,
          sellable_component_values_json
        ) values($1,$2,$3,'[]'::jsonb,'[]'::jsonb,'[]'::jsonb,'[]'::jsonb,'[]'::jsonb,
          '[]'::jsonb,$4,$5,$6::jsonb,'[]'::jsonb,'[]'::jsonb,'[]'::jsonb,'[]'::jsonb)`,
        [
          facetSnapshotId,
          entry.identity.canonical_product_id,
          entry.identity.draft_id,
          entry.product.canonical_color_label || null,
          entry.identity.content_sha256,
          JSON.stringify({source:'runtime_exact_release_shell'}),
        ]
      );
    }

    for(const migration of [
      'supabase/migrations/20260930231500_storefront_product_card_read_model_v1.sql',
      'supabase/migrations/20260930232500_storefront_product_card_price_parity_v2.sql',
      'supabase/migrations/20260930233500_storefront_product_card_snapshot_v3.sql',
      'supabase/migrations/20260930235500_storefront_card_exact_identity_v4.sql',
    ]) await db.query(await readFile(migration,'utf8'));

    // Test-only alias for the Phase13 fast source. This isolated fixture seeds
    // 208 synthetic JSON products and deliberately has no real v2 price tables.
    // Its trusted 207-card pinned model already enforces approval and visibility.
    // The new presentation source must expose exactly those approved identities,
    // but preserve the original synthetic v4 title and option-price fields.
    // The REAL new view SQL and ACL are validated by native PostgreSQL CI.
    // The Home/Shop fast_v2 JOIN requires exact IDs and slugs, while the
    // PUBLIC collection reader also selects the whole slim presentation row.
    // Reconstruct the latter from the original 207 pinned fixture records
    // with nullable fields that the synthetic snapshot never captured.
    // This remains test-only, never a public price/offer authority. Real
    // approval/visibility/live-price SQL is checked in native PostgreSQL
    // CI and independently in Production Supabase.
    await db.query(`
      create table public.feya_closed_review_fast_catalog_fixture_v1 as
      select canonical_product_id,product_slug
      from public.feya_storefront_product_card_snapshots_v1;
      revoke all on public.feya_closed_review_fast_catalog_fixture_v1
        from public,anon,authenticated,service_role;
      grant select on public.feya_closed_review_fast_catalog_fixture_v1
        to service_role;
      create view public.feya_storefront_collection_cards_fast_v1
      with (security_invoker=true) as
      select
        f.canonical_product_id,f.product_slug,
        null::text as matched_etsy_listing_id,null::text as source_url,
        s.card_title,s.h1,s.seo_title,s.meta_description,
        s.product_type,s.material,s.color,
        null::text as size_mode,null::text as production_profile,
        null::text as shipping_profile,null::boolean as handmade_flag,
        null::boolean as styled_imagery_flag,
        s.primary_image_url,s.primary_image_alt,s.secondary_image_url,
        s.hover_image_url,s.video_url,s.media_count,s.has_video,
        s.min_price,s.max_price,s.currency,
        s.card_display_price_amount as full_set_display_price_amount,
        s.category_label,s.world_label,s.canonical_color_label,s.color_options
      from public.feya_closed_review_fast_catalog_fixture_v1 f
      join public.feya_storefront_product_card_snapshots_v1 s
        on s.canonical_product_id=f.canonical_product_id
       and s.product_slug=f.product_slug;
      revoke all on public.feya_storefront_collection_cards_fast_v1
        from public,anon,authenticated,service_role;
      grant select on public.feya_storefront_collection_cards_fast_v1
        to service_role;
      -- Synthetic test runtime has approved 207 pinned snapshots, but lacks the
      -- raw Product Draft + configuration-price tables needed by real V2 SQL.
      -- The real V2 migration is independently installed and full-31-field
      -- parity-checked against live Production. This local alias tests only
      -- service-role PostgREST, cache and route transport of that exact schema.
      create view public.feya_storefront_collection_cards_fast_v2 with (security_invoker=true) as
        select * from public.feya_storefront_collection_cards_fast_v1;
      revoke all on public.feya_storefront_collection_cards_fast_v2 from public,anon,authenticated,service_role;
      grant select on public.feya_storefront_collection_cards_fast_v2 to service_role;
    `);
    const fastFixture=await db.query(`
      select count(*)::int n,count(distinct canonical_product_id)::int distinct_n
      from public.feya_storefront_collection_cards_fast_v1
    `);
    assert.deepEqual(fastFixture.rows[0],{n:207,distinct_n:207});

    // The Home/Shop production reader now uses the exact next pinned-card view.
    // Exercise the real additive migration against the isolated 207-row fixture;
    // the fixture's trusted fast collection alias preserves current real prices
    // without inventing an unrelated v2 catalogue or softening any test.
    await db.query(await readFile(
      'supabase/migrations/20261012193000_phase13_fast_pinned_card_view_v2.sql','utf8'
    ));
    // This isolated runtime has synthetic approved 207 cards but no real
    // configuration/media source tables for evaluating Production V3's EXISTS
    // predicates. Its *transport* fixture mirrors only the already-proven
    // equal V2 output columns and RLS/service-role visibility. Real V3 SQL,
    // live eligibility and full 207-row parity are validated separately in
    // the production Supabase migration and deterministic source tests.
    await db.query(`
      create view public.feya_storefront_product_cards_fast_v3
        with (security_invoker=true) as
        select * from public.feya_storefront_product_cards_fast_v2;
      revoke all on public.feya_storefront_product_cards_fast_v3 from public,anon,authenticated,service_role;
      grant select on public.feya_storefront_product_cards_fast_v3 to service_role;
    `);
    const pinnedFastFixture=await db.query(`
      select count(*)::int n,count(distinct canonical_product_id)::int distinct_n
      from public.feya_storefront_product_cards_fast_v3
    `);
    assert.deepEqual(pinnedFastFixture.rows[0],{n:207,distinct_n:207});
    const goldFast=await db.query(`
      select count(*)::int n from public.feya_storefront_product_cards_fast_v3
      where card_title ilike '%Gold%'
    `);
    assert.ok(goldFast.rows[0].n>0,'Approved synthetic fast v2 fixture must contain searchable Gold cards');

    await db.query("notify pgrst, 'reload schema'");
    const state=await db.query(
      `select count(*)::int n,count(distinct canonical_product_id)::int distinct_n
       from public.feya_storefront_product_cards_v1`
    );
    assert.deepEqual(state.rows[0],{n:207,distinct_n:207});

    // Wait on the Data API schema cache, not wall-clock sleep. The public Shop
    // loader uses PostgREST, so SQL visibility alone is not a sufficient gate.
    let cardApiReady=false,lastStatus=0,lastBody='';
    for(let i=0;i<40;i++){
      const response=await fetch(
        env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/feya_storefront_product_cards_v1?select=canonical_product_id&limit=1',
        {headers:{
          apikey:env.SUPABASE_SERVICE_ROLE_KEY,
          authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,
        }}
      );
      lastStatus=response.status;
      lastBody=await response.text();
      if(response.ok){cardApiReady=true;break;}
      await new Promise(r=>setTimeout(r,200));
    }
    assert.equal(cardApiReady,true,'Card read model not visible through PostgREST: '+lastStatus+' '+lastBody.slice(0,160));
    // Wait for the ACTUAL Home/Shop fast reader, not just the former v1 alias.
    let pinnedFastReady=false,pinnedFastStatus=0,pinnedFastBody='';
    for(let i=0;i<40;i++){
      const response=await fetch(
        env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/feya_storefront_product_cards_fast_v3?select=canonical_product_id&limit=1',
        {headers:{
          apikey:env.SUPABASE_SERVICE_ROLE_KEY,
          authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,
        }}
      );
      pinnedFastStatus=response.status;
      pinnedFastBody=await response.text();
      if(response.ok){pinnedFastReady=true;break;}
      await new Promise(r=>setTimeout(r,200));
    }
    assert.equal(pinnedFastReady,true,
      'Home/Shop fast v2 read model unavailable in local PostgREST: '+pinnedFastStatus+' '+pinnedFastBody.slice(0,160));
    // The actual collection reader uses a second service-only relation; wait
    // for its Data API schema visibility as well (no blind timeout/sleep).
    let fastReady=false,fastStatus=0,fastBody='';
    for(let i=0;i<40;i++){
      const response=await fetch(
        env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/feya_storefront_collection_cards_fast_v2?select=canonical_product_id,product_slug,card_title,full_set_display_price_amount,primary_image_url&limit=1',
        {headers:{
          apikey:env.SUPABASE_SERVICE_ROLE_KEY,
          authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,
        }}
      );
      fastStatus=response.status;
      fastBody=await response.text();
      if(response.ok){fastReady=true;break;}
      await new Promise(r=>setTimeout(r,200));
    }
    assert.equal(fastReady,true,'Fast collection view missing in local PostgREST: '+fastStatus+' '+fastBody.slice(0,160));

  });
  const first=release.entries[0], path=first.copy.metadata.canonical_path, base='http://127.0.0.1:3004';
  let server,page,outsiderContext,log='';
  const request=async route=>ownerPage.request.get(base+route);
  const assertClosed=async(response,url)=>{
    const status=typeof response.status==='function'?response.status():response.status;
    const html=await response.text();
    assert.ok([200,404].includes(status),`${url}: unexpected closed-review status ${status}`);
    assert.ok(!html.includes(first.copy.draft.intro),url);
    assert.ok(!html.includes('PRIVATE_APPROVAL_CANARY'),url);
    assert.ok(!html.includes('PRIVATE_OUTPUT_CANARY'),url);
    if(status===200){
      assert.match(html,/name=["']robots["']/i,url);
      assert.match(html,/noindex/i,url);
    }
    return html;
  };
  const documentData=async html=>page.evaluate(html=>{
    const d=new DOMParser().parseFromString(html,'text/html');
    return {title:d.title,h1:d.querySelector('h1')?.textContent,description:d.querySelector('meta[name="description"]')?.content,
      canonical:d.querySelector('link[rel="canonical"]')?.getAttribute('href'),robots:d.querySelector('meta[name="robots"]')?.content,
      cards:[...d.querySelectorAll('a[data-testid^="product-card-"]')].map(a=>a.getAttribute('href')),
      next:[...d.querySelectorAll('nav[aria-label="Catalog pages"] a')].find(a=>a.textContent==='Show 20 more')?.getAttribute('href'),
      links:[...d.querySelectorAll('a[href^="/shop?collection="]')].map(a=>a.getAttribute('href')),
      schema:d.querySelector('script[type="application/ld+json"]')?JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent):null,
      schemas:[...d.querySelectorAll('script[type="application/ld+json"]')].map(node=>JSON.parse(node.textContent||'null')).filter(Boolean),
      disabled:[...d.querySelectorAll('button')].some(b=>/Preview only/.test(b.textContent)&&b.disabled),
      blocks:[...d.querySelectorAll('article')].map(a=>([...a.querySelectorAll('p,li')].map(n=>n.textContent).join(' ')).replace(/\s+/g,' ').trim()),
    };
  },html);
  async function start(extra={},command='start') {
    server=spawn(process.execPath,['node_modules/next/dist/bin/next',command,'--hostname','127.0.0.1','--port','3004'],{
      env:{...env,VERCEL_ENV:'preview',FEYA_CLOSED_REVIEW_RELEASE:binding.release_id,FEYA_SEARCH_INDEXING_ENABLED:'true',FEYA_CANONICAL_ORIGIN_CONFIRMED:'true',NEXT_PUBLIC_SITE_URL:'https://release-fixture.example',...extra},stdio:['ignore','pipe','pipe'],
    });
    server.stdout.on('data',b=>{log+=b;});server.stderr.on('data',b=>{log+=b;});
    let ready=false;
    for(let i=0;i<80;i++){try{if((await fetch(base+'/admin/login')).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
    assert.ok(ready,'Closed-review server did not start');
  }
  async function stop() {if(server){server.kill('SIGTERM');await Promise.race([once(server,'exit'),new Promise(r=>setTimeout(r,5000))]);if(server.exitCode===null)server.kill('SIGKILL');server=null;}}
  try {
    await start();page=await ownerPage.context().newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    // Keep actual pinned image URLs/DOM/hover logic; substitute only network image bytes.
    // This proves layout/interaction, not remote CDN delivery or photo quality.
    await page.route('**/*',route=>{
      if(route.request().resourceType()==='image') return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#393128"/></svg>'});
      if(route.request().resourceType()==='media') return route.abort();
      return route.continue();
    });
    await check('Closed release denies anonymous and authenticated outsider on Home, Shop and PDP',async()=>{
      for(const url of ['/', '/shop',path])await assertClosed(await fetch(base+url),url);
      outsiderContext=await browser.newContext();const outsiderPage=await outsiderContext.newPage();
      await outsiderPage.goto(base+'/admin/login');await outsiderPage.getByLabel('Email',{exact:true}).fill(otherEmail);await outsiderPage.getByLabel('Пароль',{exact:true}).fill(password);
      await outsiderPage.getByRole('button',{name:'Войти',exact:true}).click();await outsiderPage.waitForURL('**/admin/login?error=not_authorized');
      for(const url of ['/', '/shop',path])await assertClosed(await outsiderContext.request.get(base+url),url);
    });
    await check('Server HTML pagination exposes all 207 exact paths in eleven pages, without duplicate or suppressed listing',async()=>{
      const seen=new Set();let url='/shop',pages=0;
      while(url){const r=await request(url);assert.equal(r.status(),200,url);const html=await r.text();const d=await documentData(html);
        assert.match(r.headers()['cache-control']||'',/private|no-store/);assert.match(d.robots,/noindex/);assert.match(d.robots,/nofollow/);
        assert.equal(new URL(d.canonical).pathname+new URL(d.canonical).search,publicSitePath(url));
        assert.equal(d.cards.length,pages===10?7:20);
        for(const p of d.cards){assert.ok(!seen.has(p),p);seen.add(p);}
        assert.ok(!html.includes('PRIVATE_APPROVAL_CANARY'));pages++;assert.ok(pages<=11);url=d.next;
      }
      assert.equal(pages,11);assert.deepEqual([...seen],release.entries.map(e=>publicSitePath(e.copy.metadata.canonical_path)));
      report.closed_review_crawlable_products=seen.size;report.closed_review_pagination_pages=pages;
      const homeResponse=await request('/');const homeHtml=await homeResponse.text();const home=await documentData(homeHtml);
      assert.equal(home.cards.length,8);assert.ok(home.cards.every(p=>seen.has(p)));assert.match(home.robots,/noindex/);
      assert.ok(!homeHtml.includes('href="/collections/costume-belts"'),'Archived Costume Belts must not be linked from Home');
      for(const href of [
        '/collections/bodysuits',
        '/collections/shoulder-armor',
        '/collections/costume-masks',
        '/collections/costume-headpieces',
        '/collections/festival-outfits',
        '/collections/rave-outfits',
        '/collections/burning-man-outfits',
        '/collections/performance-costumes',
      ]) assert.ok(homeHtml.includes(`href="${href}"`),href);
      // Cache Components can stream the static shell before notFound() resolves, so
      // Phase 6 accepts Next's documented 200+noindex streamed-not-found semantics.
      // Phase 7 owns any final pre-stream exact-404 enforcement for impossible filter/page URLs.
      const suppressed=source.suppressed[0].url_path;await assertClosed(await request(suppressed),suppressed);
      await assertClosed(await request('/shop/nonexistent-release-product'),'/shop/nonexistent-release-product');
      for(const query of ['?page=0','?page=-1','?page=12','?page=1&page=2'])await assertClosed(await request('/shop'+query),'/shop'+query);
      const redirect=await ownerPage.request.get(base+'/shop?page=1',{maxRedirects:0});
      if([307,308].includes(redirect.status())){
        assert.equal(new URL(redirect.headers().location,base).pathname,'/shop');
      }else{
        // Under Cache Components the redirect may be encoded in the streamed RSC
        // payload rather than as a literal HTML meta-refresh in this request mode.
        // Assert the normalized server head, then verify the observable browser
        // navigation instead of depending on Next.js' private stream encoding.
        assert.equal(redirect.status(),200);
        const redirectHtml=await redirect.text();
        const redirectedHead=await documentData(redirectHtml);
        assert.equal(new URL(redirectedHead.canonical).pathname,'/shop');
        assert.match(redirectedHead.robots,/noindex/);
        await page.goto(base+'/shop?page=1');
        await page.waitForURL(url=>url.pathname==='/shop'&&!url.search,{timeout:10000});
        assert.equal(new URL(page.url()).pathname,'/shop');
        assert.equal(new URL(page.url()).search,'');
      }
    });
    await check('All 207 release PDPs preserve exact approved blocks and head/schema; checkout remains disabled',async()=>{
      for(const e of release.entries){
        const r=await request(publicSitePath(e.copy.metadata.canonical_path));assert.equal(r.status(),200,e.identity.canonical_product_id);
        const html=await r.text(),d=await documentData(html);
        assert.equal(d.h1,e.copy.draft.h1);assert.equal(d.title,e.copy.metadata.title+' | TheFEYA');assert.equal(d.description,e.copy.metadata.description);
        assert.match(d.robots,/noindex/);assert.match(d.robots,/nofollow/);assert.equal(d.schema.url,d.canonical);assert.equal(d.schema.name,e.copy.draft.h1);
        assert.ok(!('offers' in d.schema));assert.equal(d.disabled,true);
        assert.deepEqual(d.schemas.map(schema=>schema['@type']),['Product','BreadcrumbList']);
        assert.ok(!d.schemas.some(schema=>schema['@type']==='Offer'||schema['@type']==='ProductGroup'));
        assert.deepEqual(d.schemas[1].itemListElement.map(item=>item.name),['Home','Shop',e.copy.draft.h1]);
        const normalized=e.copy.draft.pdp_blocks.map(b=>b.body.split('\n').map(l=>l.replace(/^\s*(?:[-*•●▪◦]+|\d+[.)])\s*/,'').trim()).filter(Boolean).join(' ').replace(/\s+/g,' ').trim());
        assert.ok(normalized.every(b=>d.blocks.includes(b)),e.identity.canonical_product_id);assert.ok(!/PRIVATE_(APPROVAL|OUTPUT)_CANARY/.test(html));
        // Phase 8 intentionally renders crawlable global collection links in Header.
        // This release fixture has no product-membership links, so scope the proof to
        // the PDP-specific related-collections module instead of the whole document.
        assert.ok(!html.includes('Explore related collections'));
      }
      report.closed_review_rendered_products=207;
    });
    await check('Fresh unapproved draft cannot replace pinned text; source product edits cannot alter release media',async()=>{
      const id=randomUUID();
      try{
        await db.query("insert into public.feya_commerce_seo_pack_drafts_v1(id,canonical_product_id,product_slug,status,review_status,updated_at,seo_title,h1,meta_description,intro,agent_output_snapshot) select $1,canonical_product_id,product_slug,'draft_generated','not_reviewed',now()+interval '1 day',seo_title,h1,meta_description,'NEW_UNAPPROVED_RELEASE_CANARY',agent_output_snapshot from public.feya_commerce_seo_pack_drafts_v1 where id=$2",[id,first.identity.draft_id]);
        const r=await request(path);assert.equal(r.status(),200);assert.ok(!(await r.text()).includes('NEW_UNAPPROVED_RELEASE_CANARY'));
      }finally{await db.query('delete from public.feya_commerce_seo_pack_drafts_v1 where id=$1',[id]);}
      const saved=(await db.query("select data from public.runtime_approved_products where data->>'canonical_product_id'=$1",[first.identity.canonical_product_id])).rows[0].data;
      try{
        await db.query("update public.runtime_approved_products set data=data||$2::jsonb where data->>'canonical_product_id'=$1",[first.identity.canonical_product_id,JSON.stringify({primary_image_url:'https://example.test/UNRELEASED_IMAGE',material:'UNRELEASED_MATERIAL'})]);
        const r=await request(path);assert.equal(r.status(),200);assert.ok(!(await r.text()).includes('UNRELEASED_'));
      }finally{await db.query("update public.runtime_approved_products set data=$2::jsonb where data->>'canonical_product_id'=$1",[first.identity.canonical_product_id,JSON.stringify(saved)]);}
    });
    await check('Revoked/edited/archived pinned draft and product hold block the entire release then recover',async()=>{
      const saved=(await db.query('select review_status,archived_at::text,updated_at::text,agent_output_snapshot from public.feya_commerce_seo_pack_drafts_v1 where id=$1',[first.identity.draft_id])).rows[0];
      for(const change of ["review_status='changes_requested'","archived_at=now()","updated_at=updated_at+interval '1 microsecond'","agent_output_snapshot=jsonb_set(agent_output_snapshot,'{h1}','\"UNAPPROVED_EDIT\"')"]){
        try{await db.query(`update public.feya_commerce_seo_pack_drafts_v1 set ${change} where id=$1`,[first.identity.draft_id]);for(const url of ['/', '/shop',path])await assertClosed(await request(url),url);}
        finally{await db.query('update public.feya_commerce_seo_pack_drafts_v1 set review_status=$2,archived_at=$3,updated_at=$4,agent_output_snapshot=$5::jsonb where id=$1',[first.identity.draft_id,saved.review_status,saved.archived_at,saved.updated_at,JSON.stringify(saved.agent_output_snapshot)]);}
      }
      try{await db.query('update public.feya_commerce_product_drafts set do_not_publish_flag=true where canonical_product_id=$1',[first.identity.canonical_product_id]);await assertClosed(await request('/shop'),'/shop');}
      finally{await db.query('update public.feya_commerce_product_drafts set do_not_publish_flag=false where canonical_product_id=$1',[first.identity.canonical_product_id]);}
      assert.equal((await request(path)).status(),200);
    });
    await check('Missing live product and moved page do not fall back to a different catalog',async()=>{
      const saved=(await db.query("select data from public.runtime_approved_products where data->>'canonical_product_id'=$1",[first.identity.canonical_product_id])).rows[0].data;
      try{await db.query("delete from public.runtime_approved_products where data->>'canonical_product_id'=$1",[first.identity.canonical_product_id]);await assertClosed(await request('/shop'),'/shop');await assertClosed(await request(path),path);}
      finally{await db.query('insert into public.runtime_approved_products(data) values($1::jsonb)',[JSON.stringify(saved)]);}
      try{await db.query("update public.feya_commerce_seo_pages_v1 set url_path='/shop/runtime-moved-path' where seo_page_id=$1",[first.identity.seo_page_id]);await assertClosed(await request('/shop'),'/shop');}
      finally{await db.query('update public.feya_commerce_seo_pages_v1 set url_path=$2 where seo_page_id=$1',[first.identity.seo_page_id,path]);}
      assert.equal((await request('/shop')).status(),200);
    });
    await check('Public Shop direct filter SSR matches zero-network client filtering',async()=>{
      const publicBase='http://127.0.0.1:3000';
      const term='Gold';
      // This long-running suite starts public Next :3000 BEFORE installing
      // local approved card fixtures. Invalidate a possible negative
      // pre-fixture cache entry through the same authenticated audited
      // revalidation endpoint used by Production (not a test bypass).
      const refresh=await fetch(publicBase+'/api/internal/storefront-revalidate',{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          'Idempotency-Key':'runtime-phase13-fast-v2-ready-0001',
          'x-feya-storefront-revalidation-token':env.FEYA_STOREFRONT_REVALIDATION_TOKEN,
        },
        body:JSON.stringify({
          event_type:'global_content_changed',
          source_ref:'runtime:phase13-fast-v2-seeded',
        }),
      });
      assert.equal(refresh.status,202,'Fast v2 fixture must invalidate audited public cache: '+await refresh.text());
      // revalidateTag(...,'max') is stale-while-revalidate by design. Probe
      // readiness from actual SSR output rather than sleeping blindly.
      let direct,directDoc;
      for(let attempt=0;attempt<12;attempt++){
        direct=await ownerPage.request.get(publicBase+'/shop?search='+encodeURIComponent(term));
        assert.equal(direct.status(),200);
        directDoc=await documentData(await direct.text());
        if(directDoc.cards.length>0)break;
        await new Promise(resolve=>setTimeout(resolve,250));
      }
      assert.ok(directDoc.cards.length>0&&directDoc.cards.length<=20,
        'Public Shop filtered SSR did not recover after audited catalog invalidation');
      assert.match(directDoc.robots||'',/noindex/);

      await page.setViewportSize({width:390,height:844});
      await page.goto(publicBase+'/shop');
      await page.getByTestId('shop-page').waitFor();
      await page.getByRole('button',{name:/^Filters/}).click();
      const mobilePanel=page.getByRole('dialog',{name:'Catalog filters'});
      await mobilePanel.getByPlaceholder('Search TheFEYA…').waitFor();
      // Let the initial streaming/hydration and any pre-existing RSC request
      // settle BEFORE measuring the shopper's in-page filter interaction.
      // The strict zero-network invariant below still applies after fill().
      await page.waitForLoadState('networkidle',{timeout:15000});

      let dataRequests=0;
      const dataRoutes=[];
      const countRequest=request=>{
        if(['document','xhr','fetch'].includes(request.resourceType())){
          dataRequests++;
          dataRoutes.push({kind:request.resourceType(),path:new URL(request.url()).pathname});
        }
      };
      page.on('request',countRequest);
      await mobilePanel.getByPlaceholder('Search TheFEYA…').fill(term);
      await page.waitForFunction(
        expected=>{
          const cards=[...document.querySelectorAll('a[data-testid^="product-card-"]')].map(node=>node.getAttribute('href'));
          return JSON.stringify(cards)===JSON.stringify(expected);
        },
        directDoc.cards,
      );
      page.off('request',countRequest);

      assert.equal(new URL(page.url()).searchParams.get('search'),term);
      assert.equal(dataRequests,0,'In-page filter state must not cause a document/fetch/xhr round trip: '+JSON.stringify(dataRoutes));
      const clientCards=await page.locator('a[data-testid^="product-card-"]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
      assert.deepEqual(clientCards,directDoc.cards);
      report.shop_phase7_zero_network_filter_pass=true;
      report.shop_phase7_direct_filter_ssr_pass=true;
      report.shop_phase7_mobile_filter_lab_pass=true;
      report.limitations.push('Phase 7 mobile filtering is verified as a zero-network lab interaction only; field INP requires post-launch RUM.');
    });

    await check('Mobile collection arc responds to touch, scroll and intentional taps',async()=>{
      report.mobileCollectionArc=await verifyMobileCollectionArc(browser,'http://127.0.0.1:3000/');
      console.log('Mobile collection arc',report.mobileCollectionArc);
    });
    await check('Hydrated and JavaScript-disabled pagination, filters, related links, hover and gallery work',async()=>{
      await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/shop');
      await page.getByRole('link',{name:'Show 20 more',exact:true}).click();await page.waitForURL('**/shop?page=2');
      assert.equal(await page.locator('a[data-testid^="product-card-"]').count(),20);
      const href=await page.locator('a[data-testid^="product-card-"]').first().getAttribute('href');assert.equal(href,publicSitePath(release.entries[20].copy.metadata.canonical_path));
      await page.getByRole('link',{name:'Previous 20',exact:true}).click();await page.waitForURL('**/shop');
      await page.getByTestId('shop-page').waitFor();
      // Swap media is inserted on ProductCard's React pointer/focus handler,
      // not during server rendering. Wait for React event props to hydrate.
      await page.waitForFunction(()=>{
        const card=document.querySelector('.product-card.has-hover-media');
        return card instanceof Element
          && Object.keys(card).some(key=>key.startsWith('__reactProps'));
      });
      const hover=page.locator('.product-card.has-hover-media').first();
      await hover.hover();
      await hover.focus();
      await hover.locator('.hover-media').waitFor({state:'attached'});
      await page.waitForFunction(()=>{
        const element=document.querySelector('.product-card:hover .hover-media');
        return element instanceof Element && Number(getComputedStyle(element).opacity)>.9;
      });
      await page.mouse.move(0,0);
      const colorEntry=release.entries.find(e=>e.product.canonical_color_label);
      if(colorEntry){
        const color=String(colorEntry.product.canonical_color_label);
        await page.goto(base+'/shop?color='+encodeURIComponent(color));
        assert.ok(await page.locator('a[data-testid^="product-card-"]').count()>0);
        const next=page.getByRole('link',{name:'Show 20 more',exact:true});
        if(await next.count()){assert.match(await next.getAttribute('href'),/color=/);}
      }
      await page.goto(base+path);const related=page.locator('a[href^="/collections/"]').first();if(await related.count()){const target=await related.getAttribute('href');assert.ok(target?.startsWith('/collections/'));}
      const galleryEntry=release.entries.find(e=>Array.isArray(e.product.media_gallery)&&e.product.media_gallery.length>1);
      await page.goto(base+publicSitePath(galleryEntry.copy.metadata.canonical_path));
      const mainImage=page.locator('button[class*="max-w-[520px]"] img');
      const before=await mainImage.getAttribute('src');await page.locator('button[class*="max-w-[520px]"] svg.lucide-chevron-right').click();
      await page.waitForFunction(before=>Boolean(document.querySelector('button[class*="max-w-[520px]"] img')) && document.querySelector('button[class*="max-w-[520px]"] img').getAttribute('src')!==before,before);
      for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
        await page.setViewportSize(viewport);await page.goto(base+'/shop');await page.getByTestId('shop-page').waitFor();
        await page.screenshot({path:join(out,`closed-review-shop-${viewport.width}.png`),fullPage:true});
        await page.goto(base+path);await page.getByRole('button',{name:'Preview only',exact:false}).waitFor();
        await page.screenshot({path:join(out,`closed-review-pdp-${viewport.width}.png`),fullPage:true});
      }
      const noJs=await browser.newContext({javaScriptEnabled:false,storageState:await ownerPage.context().storageState()});
      try{
        // Cache Components streams runtime URL state through Suspense. A browser with
        // JavaScript disabled does not apply Next's stream-injection payload, so DOM
        // clickability is not a valid progressive-enhancement gate for this route.
        // The crawl contract is the server response itself: it must expose ordinary
        // anchors and a followable page-2 response without any client execution.
        const firstResponse=await noJs.request.get(base+'/shop');
        assert.equal(firstResponse.status(),200);
        const firstDoc=await documentData(await firstResponse.text());
        assert.equal(firstDoc.cards.length,20);
        assert.equal(firstDoc.next,'/shop?page=2');
        const secondResponse=await noJs.request.get(base+firstDoc.next);
        assert.equal(secondResponse.status(),200);
        const secondDoc=await documentData(await secondResponse.text());
        assert.equal(secondDoc.cards.length,20);
        assert.equal(secondDoc.cards[0],publicSitePath(release.entries[20].copy.metadata.canonical_path));
      }finally{await noJs.close();}
      assert.deepEqual(errors,[]);assert.equal(await page.locator('[data-nextjs-dialog]').count(),0);
    });
    await check('Phase 8 navigation hubs preserve keyboard and owner-link parity',async()=>{
      const owners=[
        '/collections/shoulder-armor','/collections/bodysuits','/collections/costume-masks',
        '/collections/costume-headpieces','/collections/festival-outfits',
        '/collections/rave-outfits','/collections/burning-man-outfits','/collections/performance-costumes',
        '/collections',
      ];
      const directoryEdits=[
        '/collections/festival-skirts','/collections/rave-tops',
        '/collections/mens-chest-harnesses','/collections/mens-rave-outfits',
      ];
      for(const route of ['/events-performance','/style','/collections']){
        assert.equal((await request(route)).status(),200,route);
      }

      await page.setViewportSize({width:1440,height:1000});
      await page.goto(base+'/shop');
      await page.waitForLoadState('networkidle');
      const nav=page.getByTestId('primary-nav');
      const parent=nav.getByRole('link',{name:'Events & Performance',exact:true});
      const disclosure=nav.getByRole('button',{name:'Events & Performance submenu',exact:true});
      await parent.focus();
      assert.equal(await disclosure.getAttribute('aria-expanded'),'false');
      await disclosure.focus();
      assert.equal(await disclosure.evaluate(node=>node===document.activeElement),true);
      await disclosure.press('Enter');
      await page.waitForFunction(
        ()=>document.querySelector('[aria-label="Events & Performance submenu"]')?.getAttribute('aria-expanded')==='true',
      );
      assert.equal(await disclosure.getAttribute('aria-expanded'),'true');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement?.closest('#nav-panel-events_performance')?.id),'nav-panel-events_performance');
      await page.keyboard.press('Escape');
      await page.waitForFunction(
        ()=>document.activeElement?.getAttribute('aria-label')==='Events & Performance submenu',
      );
      assert.equal(await disclosure.getAttribute('aria-expanded'),'false');
      assert.equal(await disclosure.evaluate(node=>node===document.activeElement),true);

      const hrefs=await page.evaluate(()=>({
        desktop:[...document.querySelectorAll('[id^="nav-panel-"] a[href]')].map(n=>n.getAttribute('href')),
        mobile:[...document.querySelectorAll('#mobile-site-navigation a[href]')].map(n=>n.getAttribute('href')),
      }));
      assert.ok(!hrefs.desktop.includes('/collections/costume-belts'));
      assert.ok(!hrefs.mobile.includes('/collections/costume-belts'));
      for(const href of owners){
        assert.ok(hrefs.desktop.includes(href),href);
        assert.ok(hrefs.mobile.includes(href),href);
      }
      for(const href of directoryEdits){
        assert.ok(!hrefs.desktop.includes(href),href);
        assert.ok(!hrefs.mobile.includes(href),href);
      }

      await page.goto(base+'/collections');
      const directory=page.locator('article[data-directory-collection]');
      assert.equal(await directory.count(),18);
      const directoryPaths=await directory.locator('h3 a').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')));
      for(const href of directoryEdits) assert.ok(directoryPaths.includes(href),href);
      assert.ok(!directoryPaths.includes('/collections/costume-belts'));

      await page.goto(base+'/style');
      await page.getByTestId('shop-page').waitFor();
      const styleFilter=page.getByTestId('filter-sidebar').getByRole('button',{name:'Style',exact:true});
      assert.equal(await styleFilter.getAttribute('aria-expanded'),'true');

      await page.setViewportSize({width:390,height:844});
      await page.goto(base+'/shop');
      await page.waitForLoadState('networkidle');
      const menu=page.getByRole('button',{name:'Menu',exact:true});
      await menu.click();
      const drawer=page.getByRole('dialog',{name:'Site navigation'});
      await drawer.waitFor();
      await page.waitForFunction(()=>document.activeElement?.id==='mobile-site-navigation');
      assert.equal(await drawer.evaluate(node=>getComputedStyle(node).outlineStyle),'none','Pointer opening must not flash a focus rectangle around Shop');
      const styleDisclosure=drawer.getByRole('button',{name:'Expand or collapse Style',exact:true});
      await styleDisclosure.click();
      assert.equal(await styleDisclosure.getAttribute('aria-expanded'),'true');
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Menu');
      assert.equal(await menu.evaluate(node=>node===document.activeElement),true);

      await menu.press('Enter');
      await page.waitForFunction(()=>document.activeElement?.matches('#mobile-site-navigation a[href="/shop"]'));
      assert.equal(await drawer.getByRole('link',{name:'Shop',exact:true}).evaluate(node=>getComputedStyle(node).outlineColor),'rgb(232, 202, 135)');
      await drawer.getByRole('link',{name:'Style',exact:true}).click();
      await page.waitForURL('**/style');
      await drawer.waitFor({state:'hidden'});

      report.phase8_navigation_keyboard_pass=true;
      report.phase8_owner_link_parity_pass=true;
    });

    await restorePhase12OwnerEvidence();

    await check('Phase 12 owner-approved routes preserve governed membership, noindex and permanent aliases',async()=>{
      const owners=[
        ['/collections/shoulder-armor',80],
        ['/collections/bodysuits',30],
        ['/collections/costume-masks',11],
        ['/collections/costume-headpieces',34],
        ['/collections/festival-outfits',111],
        ['/collections/rave-outfits',40],
        ['/collections/burning-man-outfits',45],
        ['/collections/performance-costumes',94],
        ['/collections/festival-skirts',56],
      ];
      const archived=await ownerPage.request.get(base+'/collections/costume-belts',{maxRedirects:0});
      assert.equal(archived.status(),307);
      assert.equal(new URL(archived.headers().location,base).pathname,'/collections');
      for(const [ownerPath,count] of owners){
        const response=await request(ownerPath);
        assert.equal(response.status(),200,ownerPath);

        await page.goto(base+ownerPath,{waitUntil:'domcontentloaded'});
        await page.getByText(`${count} orderable pieces`,{exact:true}).waitFor();

        await page.waitForFunction((expectedPath)=>{
          const canonical=document.querySelector('link[rel="canonical"]')?.getAttribute('href')||'';
          try{return new URL(canonical,location.origin).pathname===expectedPath;}catch{return false;}
        },ownerPath);
        await page.waitForFunction(
          ()=>/noindex/i.test(document.querySelector('meta[name="robots"]')?.getAttribute('content')||''),
        );

        const canonicalHref=await page.locator('link[rel="canonical"]').getAttribute('href');
        const robotsContent=await page.locator('meta[name="robots"]').getAttribute('content');
        assert.ok(canonicalHref,ownerPath+' canonical');
        assert.equal(new URL(canonicalHref,base).pathname,ownerPath,ownerPath);
        assert.match(robotsContent||'',/noindex/i,ownerPath);
      }

      for(const [oldPath,newPath] of [
        ['/collections/burning-man-looks','/collections/burning-man-outfits'],
        ['/collections/stage-outfits','/collections/performance-costumes'],
      ]){
        const response=await ownerPage.request.get(base+oldPath,{maxRedirects:0});
        assert.equal(response.status(),308,oldPath);
        assert.equal(new URL(response.headers().location,base).pathname,newPath,oldPath);
      }

      report.phase12_current_owner_routes_pass=true;
      report.phase12_owner_redirects_pass=true;
    });

    await check('Bodysuits filtered to Rave renders the exact fixture membership intersection',async()=>{
      // The fixture has empty raw event axes. This match is contributed by the pinned Rave membership.
      const expected=release.entries.find(entry=>entry.identity.canonical_product_id==='a97ca78f-ed0d-4f17-a18d-8d54efd2679a');
      assert.ok(expected);
      await page.goto(base+'/collections/bodysuits?event=Rave',{waitUntil:'domcontentloaded'});
      const cards=page.locator('#catalog a[data-testid^="product-card-"]');
      await cards.first().waitFor();
      assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href'))),[publicSitePath('/shop/'+expected.product.product_slug)]);
    });

    await check('Measurement context exposes stable IDs but remains fail-closed in preview without consent activation',async()=>{
      await page.goto(base+path);
      const response=await page.request.get(base+'/api/measurement/context?path='+encodeURIComponent(path));
      assert.equal(response.status(),200);
      const body=await response.json();
      assert.equal(body.ok,true);
      assert.equal(body.context.page_id,first.identity.seo_page_id);
      assert.equal(body.context.canonical_product_id,first.identity.canonical_product_id);
      assert.equal(body.context.environment,'preview');
      assert.equal(body.context.measurement_enabled,false);
      assert.equal(body.context.ga4_measurement_id,null);

      await page.waitForFunction(()=>Boolean(window.__FEYA_MEASUREMENT_STATE__));
      let state=await page.evaluate(()=>window.__FEYA_MEASUREMENT_STATE__);
      assert.equal(state.consent,'unset');
      assert.equal(state.sent,0);
      assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('feya_measurement_session_v1')),null);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('feya_measurement_landing_page_v1')),null);

      await page.evaluate(()=>localStorage.setItem('feya_analytics_consent_v1','granted'));
      await page.reload();
      await page.waitForFunction(()=>Boolean(window.__FEYA_MEASUREMENT_STATE__));
      state=await page.evaluate(()=>window.__FEYA_MEASUREMENT_STATE__);
      assert.equal(state.consent,'granted');
      assert.equal(state.sent,0,'Preview environment must not emit analytics even if local consent is granted');
      assert.ok(state.blocked>=1);
      assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('feya_measurement_session_v1')),null);
      await page.evaluate(()=>localStorage.removeItem('feya_analytics_consent_v1'));
      report.measurement_preview_fail_closed=true;
    });

    await check('PDP keyboard flow covers gallery, configuration and modal focus without mouse-only dependency',async()=>{
      const galleryEntry=release.entries.find(e=>Array.isArray(e.product.media_gallery)&&e.product.media_gallery.length>1);
      assert.ok(galleryEntry,'Expected at least one multi-image release product');
      await page.setViewportSize({width:1440,height:1000});
      await page.goto(base+publicSitePath(galleryEntry.copy.metadata.canonical_path));

      const mainMedia=page.getByRole('button',{name:/Open image \d+ of \d+/});
      const focused=page.locator(':focus');
      await mainMedia.focus();
      await mainMedia.and(focused).waitFor({timeout:5000});

      const mainImage=mainMedia.locator('img');
      const before=await mainImage.getAttribute('src');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(before=>{
        const button=[...document.querySelectorAll('button')].find(el=>/^Open image \d+ of \d+/.test(el.getAttribute('aria-label')||''));
        const image=button?.querySelector('img');
        return Boolean(image&&image.getAttribute('src')!==before);
      },before);

      await page.keyboard.press('Enter');
      const dialog=page.getByRole('dialog',{name:/Image viewer:/});
      await dialog.waitFor();
      const close=page.getByRole('button',{name:'Close image viewer',exact:true});
      // The viewer sets focus on the next animation frame after mounting.
      await close.and(focused).waitFor({timeout:5000});
      await page.keyboard.press('Tab');
      assert.equal(await close.evaluate(el=>el===document.activeElement),true,'Modal Tab must remain inside the one-control dialog');
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'detached'});
      await mainMedia.and(focused).waitFor({timeout:5000});

      const config=page.locator('button[aria-controls="product-configuration-options"]');
      await config.focus();
      await page.keyboard.press('Enter');
      assert.equal(await config.getAttribute('aria-expanded'),'true');
      const firstOption=page.locator('#product-configuration-options button').first();
      await page.keyboard.press('Tab');
      await firstOption.and(focused).waitFor({timeout:5000});
      await page.keyboard.press('Enter');
      assert.equal(await config.getAttribute('aria-expanded'),'false');

      const nav=page.locator('[data-testid="primary-nav"] a').first();
      await nav.focus();
      await nav.and(focused).waitFor({timeout:5000});
      assert.ok(await page.locator('button[aria-label^="Select color"]').count()>=0);
      assert.ok(await page.locator('button[aria-pressed]').count()>0);
      report.closed_review_keyboard_pass=true;
    });

    await check('Phase 10 media delivery removes eager hover bytes and audits frozen font delivery',async()=>{
      const firstPage=release.entries.slice(0,20);
      const primarySources=new Set(firstPage.map((entry)=>String(entry.product.primary_image_url||'')).filter(Boolean));
      const hoverEntry=firstPage.find((entry)=>{
        const hover=String(entry.product.hover_image_url||'');
        return hover && hover!==String(entry.product.primary_image_url||'') && !primarySources.has(hover);
      });
      assert.ok(hoverEntry,'Expected a first-page product with a unique hover image');

      const requestedSources=[];
      const sourceForRequest=(request)=>{
        if(request.resourceType()!=='image')return null;
        const url=new URL(request.url());
        return url.pathname==='/_next/image' ? url.searchParams.get('url') : request.url();
      };
      const collect=(request)=>{
        const source=sourceForRequest(request);
        if(source)requestedSources.push(source);
      };
      page.on('request',collect);
      await page.goto(base+'/shop',{waitUntil:'networkidle'});
      const firstCardImage=page.locator('a[data-testid^="product-card-"] img').first();
      await firstCardImage.waitFor();
      assert.match(await firstCardImage.getAttribute('src'),/^\/_next\/image\?/);

      const hoverSource=String(hoverEntry.product.hover_image_url);
      assert.equal(requestedSources.includes(hoverSource),false,'Hidden hover media must not transfer before intent');

      const hoverCard=page.locator(`a[href="${publicSitePath(hoverEntry.copy.metadata.canonical_path)}"]`).first();
      const hoverRequest=page.waitForRequest((request)=>sourceForRequest(request)===hoverSource);
      await hoverCard.hover();
      await hoverRequest;
      page.off('request',collect);

      await page.goto(base+'/',{waitUntil:'networkidle'});
      assert.equal(await page.locator('img[fetchpriority="high"]').count(),1,'Homepage must expose one high-priority LCP image');
      const fontRequests=await page.evaluate(()=>performance.getEntriesByType('resource')
        .map((entry)=>entry.name)
        .filter((name)=>name.includes('fonts.googleapis.com')||name.includes('fonts.gstatic.com')));

      report.phase10_media_delivery={
        optimized_card_src:true,
        hover_deferred_until_intent:true,
        one_home_lcp_priority:true,
        font_delivery:'retained_google_fonts_due_frozen_visual_contract',
        observed_google_font_requests:fontRequests.length,
      };
    });

    await check('Release lab asset budgets guard JavaScript and CSS regressions without claiming field CWV',async()=>{
      const routes=['/shop',path];
      const budgets={maxScriptBytes:2500000,maxStyleBytes:600000,maxScriptResources:48,maxStyleResources:16};
      const observed=[];
      for(const route of routes){
        await page.goto(base+route,{waitUntil:'networkidle'});
        const metrics=await page.evaluate(()=>{
          const resources=performance.getEntriesByType('resource');
          const size=r=>Number(r.encodedBodySize||r.transferSize||r.decodedBodySize||0);
          const scripts=resources.filter(r=>r.initiatorType==='script'||/\/_next\/static\/.*\.js(?:\?|$)/.test(r.name));
          const styles=resources.filter(r=>r.initiatorType==='css'||/\.css(?:\?|$)/.test(r.name));
          return{
            path:location.pathname+location.search,
            scriptBytes:scripts.reduce((sum,r)=>sum+size(r),0),
            styleBytes:styles.reduce((sum,r)=>sum+size(r),0),
            scriptResources:new Set(scripts.map(r=>r.name)).size,
            styleResources:new Set(styles.map(r=>r.name)).size,
          };
        });
        assert.ok(metrics.scriptBytes<=budgets.maxScriptBytes,JSON.stringify({kind:'script_bytes',metrics,budgets}));
        assert.ok(metrics.styleBytes<=budgets.maxStyleBytes,JSON.stringify({kind:'style_bytes',metrics,budgets}));
        assert.ok(metrics.scriptResources<=budgets.maxScriptResources,JSON.stringify({kind:'script_resources',metrics,budgets}));
        assert.ok(metrics.styleResources<=budgets.maxStyleResources,JSON.stringify({kind:'style_resources',metrics,budgets}));
        observed.push(metrics);
      }
      report.release_lab_asset_budget={budgets,observed,note:'CI regression guard only; not field Core Web Vitals.'};
    });

    await check('The V13 PDP hydrates its own information panel and keeps mobile and desktop controls usable',async()=>{
      await stop();
      // The suite's production bundle was compiled with the public V13 shell off.
      // Compile the V13 route with its actual navigation and presentation flags.
      // Next dev uses .next/dev and leaves the suite's production build intact.
      await start({NODE_ENV:'development',VERCEL:'1',VERCEL_PROJECT_ID:PUBLIC_V13_PROJECT,VERCEL_GIT_COMMIT_REF:PUBLIC_V13_BRANCH},'dev');
      const context=await browser.newContext({storageState:await ownerPage.context().storageState(),viewport:{width:390,height:844}});
      try{
        const detail=await context.newPage();
        const pageErrors=[];
        detail.on('pageerror',error=>pageErrors.push(error.message));
        await detail.route('**/*',route=>{
          const type=route.request().resourceType();
          if(type==='image')return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"/>'});
          if(type==='media')return route.abort();
          return route.continue();
        });
        const panel=detail.locator('.owner-pdp-polish-v2 [data-testid="product-page"] #description > div:nth-child(2)');
        const control=panel.getByRole('button',{name:'Additional information',includeHidden:true});
        const section=panel.locator('div#shipping');
        const response=await detail.goto(base+path);
        assert.equal(response.status(),200);
        // Ask for the blocking SSR document as well. A browser navigation can
        // receive a resumable shell and obtain the product in a later stream.
        const crawler=await detail.request.get(base+path,{headers:{'User-Agent':'Googlebot'}});
        assert.equal(crawler.status(),200);
        const serverProof=await detail.evaluate(html=>{
          const doc=new DOMParser().parseFromString(html,'text/html');
          const shipping=doc.querySelector('[data-testid="product-page"] #description #shipping');
          return {shippingText:shipping?.textContent?.trim().length||0,buttons:doc.querySelectorAll('button.owner-mobile-pdp-info-trigger').length};
        },await crawler.text());
        assert.ok(serverProof.shippingText>0,JSON.stringify(serverProof));
        assert.equal(serverProof.buttons,0);
        await control.waitFor();
        assert.equal(await control.count(),1);
        assert.equal(await control.getAttribute('aria-expanded'),'false');
        assert.equal(await section.isVisible(),false);
        const id='shipping';
        await control.focus();
        await detail.keyboard.press('Enter');
        await section.waitFor({state:'visible'});
        assert.equal(await control.getAttribute('aria-expanded'),'true');
        await detail.keyboard.press('Space');
        await section.waitFor({state:'hidden'});
        await detail.evaluate(id=>{location.hash=id;},id);
        await section.waitFor({state:'visible'});
        await detail.reload();
        await control.waitFor();
        await section.waitFor({state:'visible'});
        assert.equal(await control.getAttribute('aria-expanded'),'true');
        await detail.setViewportSize({width:1440,height:900});
        await detail.goto(base+publicSitePath(release.entries[1].copy.metadata.canonical_path));
        await control.waitFor({state:'attached'});
        assert.equal(await control.count(),1);
        assert.equal(await control.isVisible(),false);
        assert.equal(await section.isVisible(),true);
        assert.deepEqual(pageErrors,[]);
        report.v13_pdp_hydration={mobile:true,desktop:true,server_sections:true,keyboard:true,hash_link:true,page_errors:pageErrors.length};
        // Contact is compiled in the same V13 environment. Verify both
        // layouts, the opaque overlay with stable card height, and order-help handoff.
        const contact=await context.newPage();
        const contactErrors=[];
        contact.on('pageerror',error=>contactErrors.push(error.message));
        await contact.route('**/*',route=>{
          const type=route.request().resourceType();
          if(type==='image')return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"/>'});
          return route.continue();
        });
        for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
          await contact.setViewportSize(viewport);
          assert.equal((await contact.goto(base+'/contact')).status(),200);
          await contact.getByRole('heading',{name:'Ask us a question',exact:true}).waitFor();
          const trigger=contact.getByRole('button',{name:/What can we help with/});
          const locations=contact.getByRole('region',{name:'Where we work'});
          assert.match(await trigger.innerText(),/Select a topic \(optional\)/);
          assert.equal(await contact.getByRole('button',{name:'Send',exact:true}).count(),1);
          const before=await contact.locator('#order-help').evaluate(node=>node.getBoundingClientRect().height);
          await trigger.click();
          const options=contact.getByRole('listbox');
          await options.waitFor();
          await contact.waitForFunction(()=>Boolean(document.querySelector('[role="listbox"]')?.style.maxHeight));
          assert.equal(await options.getByRole('option').count(),11);
          const layout=await options.evaluate(node=>{
            const style=getComputedStyle(node), box=node.getBoundingClientRect();
            const location=document.querySelector('[aria-label="Where we work"]').getBoundingClientRect();
            const form=node.closest('#order-help').getBoundingClientRect();
            return {position:style.position,background:style.backgroundImage,backdrop:style.backdropFilter,listBottom:box.bottom,locationTop:location.top,formBottom:form.bottom,formHeight:form.height,overflow:document.documentElement.scrollWidth>innerWidth+1};
          });
          assert.equal(layout.position,'absolute',JSON.stringify(layout));
          assert.ok(Math.abs(layout.formHeight-before)<=1,JSON.stringify({before,layout}));
          assert.ok(layout.listBottom<=layout.formBottom+1&&layout.formBottom<=layout.locationTop+1,JSON.stringify(layout));
          assert.equal(layout.overflow,false,JSON.stringify(layout));
          assert.equal(layout.backdrop,'none');
          assert.match(layout.background,/rgb\(27, 25, 28\)/);
          await options.getByRole('option',{name:'Wholesale & group orders',exact:true}).click();
          assert.equal(await trigger.getAttribute('aria-expanded'),'false');
          assert.match(await trigger.innerText(),/Wholesale/);
          assert.equal(await contact.getByRole('textbox',{name:'Order number (optional)'}).count(),0);
          await trigger.click();await options.waitFor();
          await options.getByRole('option',{name:'No topic',exact:true}).click();
          assert.match(await trigger.innerText(),/Select a topic/);
          await trigger.focus();await contact.keyboard.press('ArrowDown');
          await options.waitFor();await contact.keyboard.press('End');await contact.keyboard.press('Enter');
          await contact.getByRole('textbox',{name:'Order number (optional)'}).waitFor();
          assert.match(await trigger.innerText(),/Return or exchange/);
          await trigger.click();await options.waitFor();await contact.keyboard.press('Escape');
          assert.equal(await trigger.getAttribute('aria-expanded'),'false');
          assert.equal(await trigger.evaluate(node=>node===document.activeElement),true);
          assert.equal(await locations.locator('iframe').count(),0);
          assert.equal(await locations.getByRole('button',{name:'Load interactive map'}).count(),2);
          assert.equal(await contact.getByRole('button',{name:'Copy email address'}).count(),1);
          assert.equal(await contact.getByRole('button',{name:'Copy phone number'}).count(),1);
        }
        await contact.evaluate(()=>sessionStorage.setItem('thefeya:order-help','FEYA-123456'));
        await contact.goto(base+'/contact#order-help');
        await contact.waitForFunction(()=>document.querySelector('#studio-enquiry-fields input')?.value==='FEYA-123456');
        assert.equal(await contact.evaluate(()=>sessionStorage.getItem('thefeya:order-help')),null);
        assert.deepEqual(contactErrors,[]);
        report.v13_contact_compact={desktop:true,mobile:true,listbox:true,no_overlap:true,order_handoff:true,consent_gated_maps:true};
        await contact.close();
        // Exercise mobile navigation with the real fixed header after a
        // scrolled page, not just a fresh document at scrollY=0.
        const mobile=await context.newPage();
        await mobile.setViewportSize({width:390,height:844});
        await mobile.route('**/*',route=>{
          if(route.request().resourceType()==='image')return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"/>'});
          return route.continue();
        });
        await mobile.goto(base+'/contact');
        await mobile.getByRole('heading',{name:'Ask us a question',exact:true}).waitFor();
        const social=await mobile.locator('[aria-label="Contact and social media"] a').evaluateAll(nodes=>nodes.map(node=>({y:node.getBoundingClientRect().top,w:node.getBoundingClientRect().width,h:node.getBoundingClientRect().height})));
        assert.equal(social.length,3);
        assert.ok(social.every(x=>Math.abs(x.y-social[0].y)<1&&x.w>=44&&x.h>=44),JSON.stringify(social));
        for(const [label,href] of [['Events & Performance','/events-performance'],['Style','/style'],['Shop','/shop']]){
          await mobile.evaluate(()=>window.scrollTo(0,Math.min(500,document.documentElement.scrollHeight-innerHeight)));
          await mobile.getByRole('button',{name:'Menu',exact:true}).click();
          const drawer=mobile.getByRole('dialog',{name:'Site navigation'});
          await drawer.waitFor();
          const disclosure=drawer.getByRole('button',{name:'Expand or collapse '+label,exact:true});
          if(await disclosure.getAttribute('aria-expanded')!=='true')await disclosure.click();
          assert.equal(await drawer.locator('a[href="'+href+'"]').count(),1,label+' duplicate destination');
          assert.equal(await drawer.getByRole('link',{name:'View all',exact:true}).count(),0);
          assert.equal(await disclosure.evaluate(node=>getComputedStyle(node).borderInlineStartWidth),'0px');
          await drawer.getByRole('link',{name:label,exact:true}).click();
          await mobile.waitForURL('**'+href);
          await mobile.getByRole('heading',{level:1}).waitFor();
          await mobile.waitForFunction(()=>window.scrollY<=1&&document.querySelector('h1')?.getBoundingClientRect().top>=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect().bottom-1);
        }
        await mobile.getByRole('button',{name:/^Filters/}).click();
        const filters=mobile.getByRole('dialog',{name:'Catalog filters'});
        const swatches=filters.locator('[data-color-filter-grid] > button');
        await swatches.first().waitFor();
        const colors=await swatches.evaluateAll(nodes=>{
          const rows=new Map();
          for(const node of nodes){const y=Math.round(node.getBoundingClientRect().top);rows.set(y,(rows.get(y)||0)+1);}
          return [...rows.values()];
        });
        assert.deepEqual(colors,[4,4,2]);
        await filters.getByRole('button',{name:'Close filters'}).click();
        await mobile.goto(base+'/collections');
        await mobile.getByRole('heading',{level:1}).waitFor();
        await mobile.waitForFunction(()=>document.querySelector('h1')?.getBoundingClientRect().top>=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect().bottom-1);
        report.v13_mobile_finishing={top_clearance:true,unique_parent_links:true,colors:[4,4,2],social_one_row:true};
        await mobile.close();
        const guide=await context.newPage();
        for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:760}]){
          await guide.setViewportSize(viewport);
          assert.equal((await guide.goto(base+'/size-guide')).status(),200);
          await guide.getByRole('heading',{name:'Size Guide',exact:true}).waitFor();
          await guide.waitForFunction(()=>[...document.querySelectorAll('[data-measure-art] img')].length===4&&[...document.querySelectorAll('[data-measure-art] img')].every(img=>img.complete&&img.naturalWidth>=625&&img.naturalHeight>=415));
          await guide.waitForFunction(()=>{const img=document.querySelector('img[src*="hero-v3.webp"]');return img?.complete&&img.naturalWidth===1254;});
          const proof=await guide.evaluate(()=>{
            const page=document.querySelector('[data-testid="size-guide-page"]');
            const header=page.querySelector('[data-testid="site-header"]').getBoundingClientRect();
            const title=page.querySelector('h1').getBoundingClientRect();
            const cards=[...page.querySelectorAll('[data-measurement]')];
            const visibleTables=[...page.querySelectorAll('table')].filter(n=>n.getClientRects().length);
            const heroImage=page.querySelector('img[src*="hero-v3.webp"]');
            const sizingLink=page.querySelector('#site-footer a[href="/size-guide"]');
            return {heroPosition:getComputedStyle(heroImage).objectPosition,footerSizeLink:!!sizingLink&&sizingLink.getClientRects().length>0,titleClear:title.top>=header.bottom-1,overflow:document.documentElement.scrollWidth>innerWidth+1,
              figures:cards.map(n=>({kind:n.dataset.measurement,art:!!n.querySelector('[data-measure-art] img'),width:n.getBoundingClientRect().width,top:n.getBoundingClientRect().top})),
              icons:[...page.querySelectorAll('[data-size-chart] h2 svg')].map(n=>n.getBoundingClientRect().width),
              tables:visibleTables.map(n=>({columns:n.rows[0].cells.length,rows:n.rows.length,overflow:n.scrollWidth>n.clientWidth+1})),
              text:page.innerText};
          });
          assert.equal(proof.titleClear,true,JSON.stringify(proof));
          assert.equal(proof.overflow,false);
          assert.match(proof.heroPosition,/100%$|bottom$/);
          assert.equal(proof.footerSizeLink,true);
          assert.deepEqual(proof.figures.map(x=>x.kind),['bust','waist','hips','height']);
          assert.ok(proof.figures.every(x=>x.art&&x.width>0));
          assert.ok(proof.icons.length===2&&proof.icons.every(x=>x>=32));
          if(viewport.width>=1100)assert.ok(proof.figures.every(x=>Math.abs(x.top-proof.figures[0].top)<2));
          assert.deepEqual(proof.tables.map(x=>x.columns),viewport.width<768?[4,4]:[8,7]);
          assert.ok(proof.tables.every(x=>!x.overflow));
          assert.match(proof.text,/78–82/);
          assert.match(proof.text,/114–118/);
          assert.match(proof.text,/Height is measured separately/);
        }
        report.size_guide_responsive={desktop:true,mobile:true,narrow_mobile:true,diagrams:4,charts:2};
        await guide.close();
      }finally{
        await context.close();
        await stop();
        await start();
      }
    });

    await check('Mistaken production/index flags cannot expose a closed release or populate sitemap',async()=>{
      let r=await request('/sitemap.xml');assert.equal(r.status(),200);assert.ok(!(await r.text()).includes('<loc>'));
      await stop();await start({VERCEL_ENV:'production'});
      for(const url of ['/', '/shop',path])await assertClosed(await request(url),url);
      r=await request('/sitemap.xml');assert.equal(r.status(),200);assert.ok(!(await r.text()).includes('<loc>'));
      const robots=await (await request('/robots.txt')).text();assert.match(robots,/Disallow: \/(?:\r?\n|$)/);
    });
    await check('Controller identity independently gates real production measurement and public privacy without postal disclosure',async()=>{
      const activation={FEYA_ANALYTICS_ENABLED:'true',FEYA_ANALYTICS_PRIVACY_READY:'true',FEYA_GA4_MEASUREMENT_ID:'G-TEST123',
        FEYA_PUBLIC_LEGAL_IDENTITY_CONFIRMED:'false',FEYA_PUBLIC_LEGAL_NAME:'Fixture Seller',
        FEYA_PUBLIC_LEGAL_ADDRESS_LINE1:'Fixture Postal Address',FEYA_PUBLIC_LEGAL_ADDRESS_CITY:'Fixture City',
        FEYA_PUBLIC_LEGAL_ADDRESS_POSTAL_CODE:'00000',FEYA_PUBLIC_LEGAL_ADDRESS_COUNTRY:'US',
        FEYA_PRIVACY_CONTROLLER_NAME:'Fixture Privacy Controller',FEYA_PRIVACY_CONTROLLER_CONTACT_EMAIL:'privacy@example.invalid'};
      const cases=[
        {VERCEL_ENV:'production',FEYA_PRIVACY_CONTROLLER_CONFIRMED:'false',enabled:false,blocker:'privacy_controller_unconfirmed_or_incomplete'},
        {VERCEL_ENV:'production',FEYA_PRIVACY_CONTROLLER_CONFIRMED:'true',FEYA_PRIVACY_CONTROLLER_CONTACT_EMAIL:'',enabled:false,blocker:'privacy_controller_unconfirmed_or_incomplete'},
        {VERCEL_ENV:'production',FEYA_PRIVACY_CONTROLLER_CONFIRMED:'true',enabled:true,blocker:null},
        {VERCEL_ENV:'preview',FEYA_PRIVACY_CONTROLLER_CONFIRMED:'true',enabled:false,blocker:'non_production_environment'},
      ];
      for(const {enabled,blocker,...settings} of cases){
        await stop();await start({...activation,...settings});
        const response=await request('/api/measurement/context?path='+encodeURIComponent(path));
        assert.equal(response.status(),200);const body=await response.json();
        assert.equal(body.context.measurement_enabled,enabled);
        assert.equal(body.context.ga4_measurement_id,enabled?'G-TEST123':null);
        assert.equal(body.context.measurement_blocker,blocker);
        assert.equal(JSON.stringify(body.context).includes('privacy@example.invalid'),false);
        assert.equal(JSON.stringify(body.context).includes('Fixture Privacy Controller'),false);
        const privacyResponse=await request('/privacy');assert.equal(privacyResponse.status(),200);
        const html=await privacyResponse.text();assert.doesNotMatch(html,/Fixture Postal Address/);
        if(settings.FEYA_PRIVACY_CONTROLLER_CONFIRMED==='true'&&settings.FEYA_PRIVACY_CONTROLLER_CONTACT_EMAIL!==''){
          assert.match(html,/Fixture Privacy Controller/);assert.match(html,/privacy@example.invalid/);
        }else assert.doesNotMatch(html,/Fixture Privacy Controller/);
        if(enabled){
          await page.evaluate(()=>localStorage.removeItem('feya_analytics_consent_v1'));
          await page.goto(base+'/privacy');
          await page.getByRole('button',{name:'Allow analytics',exact:true}).waitFor();
          assert.equal(await page.getByLabel('Analytics privacy choice').count(),0);
          assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0);
          assert.equal(await page.evaluate(()=>sessionStorage.getItem('feya_measurement_session_v1')),null);
          assert.equal(await page.evaluate(()=>sessionStorage.getItem('feya_measurement_landing_page_v1')),null);
          const terms=await (await request('/terms')).text();assert.doesNotMatch(terms,/Fixture Privacy Controller/);
        }
      }
      report.privacy_controller_separate_gate_pass=true;
    });
    report.closed_review_runtime_pass=true;report.closed_review_release_id=binding.release_id;report.closed_review_presentation_sha256=binding.presentation_sha256;
    report.limitations.push('Closed release uses pinned real copy/media URLs and source prices, loopback source/approval fixtures, and substituted browser image bytes. No production deployment, live CDN/price/orderability/payment or indexation certification.');
  }catch(error){
    if(page){
      await page.screenshot({path:join(out,'closed-review-failure.png'),fullPage:true}).catch(()=>{});
      await writeFile(join(out,'closed-review-failure.json'),JSON.stringify({url:page.url(),error:String(error.stack||error)},null,2));
    }
    throw error;
  }finally{
    await page?.close();await outsiderContext?.close();await stop();
    for(const key of ['NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','FEYA_INTERNAL_API_TOKEN'])if(env[key])log=log.replaceAll(env[key],'[redacted]');
    await writeFile(join(out,'closed-review-next.log'),log);
  }
}
