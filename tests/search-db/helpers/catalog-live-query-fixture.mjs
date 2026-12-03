// Shared synthetic 207-product fixture. Never load this into a hosted project.
export const fixture=`
create role anon;
create role authenticated;
create role service_role bypassrls;
grant usage on schema public to anon,authenticated,service_role;
-- Reproduce the actual Supabase default grants, not an artificially safe ACL.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on tables to anon,authenticated;
create function public.feya_commerce_slugify(input_text text) returns text language sql immutable as $f$
  select coalesce(nullif(btrim(regexp_replace(regexp_replace(lower(coalesce(input_text,'')),'[^a-z0-9]+','-','g'),'(^-+|-+$)','','g'),'-'),''),'product')
$f$;
create table public.feya_commerce_product_drafts(canonical_product_id uuid primary key,matched_etsy_listing_id text,draft_site_title text,card_title text,publish_status text,readiness_status text,do_not_publish_flag boolean);
create table public.feya_commerce_content_drafts(canonical_product_id uuid,content_language text,card_title text);
create table public.feya_commerce_media_drafts(canonical_product_id uuid,source_image_url text,assigned_role text,use_publicly_flag boolean);
create table public.feya_commerce_sellable_configurations(canonical_product_id uuid,is_sampler boolean,is_public_candidate boolean);
create table public.feya_commerce_configuration_prices(canonical_product_id uuid,sampler_excluded_flag boolean,public_price_amount numeric(12,2),price_status text);
create table public.feya_commerce_seo_pack_drafts_v1(id uuid primary key,canonical_product_id uuid,status text,review_status text,updated_at timestamptz,archived_at timestamptz);
create table public.feya_commerce_seo_pages_v1(seo_page_id uuid primary key,page_type text,canonical_product_id uuid,url_path text,lifecycle_state text,portfolio_status text);
create table public.feya_search_membership_items_v1(membership_snapshot_id uuid,canonical_product_id uuid,eligibility_status text,orderability_status text);
create table public.feya_search_membership_snapshots_v1(membership_snapshot_id uuid primary key,seo_page_id uuid,source_revision text);
create table public.feya_storefront_approved_product_bindings_v1(canonical_product_id uuid primary key,seo_page_id uuid,draft_id uuid,content_sha256 text,source_release_ref text,product_slug_snapshot text,draft_updated_at_snapshot timestamptz,url_path_snapshot text);
create table public.feya_storefront_facet_items_v1(facet_snapshot_id uuid,canonical_product_id uuid,parent_components_json jsonb,child_components_json jsonb,component_groups_json jsonb,event_values_json jsonb,style_values_json jsonb,persona_values_json jsonb,component_values_json jsonb,audience_values_json jsonb,material_values_json jsonb,sellable_component_values_json jsonb);
create table public.feya_storefront_facet_snapshots_v1(facet_snapshot_id uuid primary key,snapshot_code text,facet_contract_version text,product_count integer,snapshot_hash text,snapshot_status text);
create table public.feya_storefront_product_card_snapshots_v1(canonical_product_id uuid primary key,seo_page_id uuid,draft_id uuid,content_sha256 text,source_release_ref text,product_slug text,card_title text,h1 text,seo_title text,meta_description text,product_type text,material text,color text,currency text,primary_image_url text,primary_image_alt text,secondary_image_url text,hover_image_url text,video_url text,has_video boolean,media_count integer,min_price numeric,max_price numeric,card_display_price_amount numeric,category_label text,world_label text,canonical_color_label text,color_options jsonb);
-- Only synthetic product facts and IDs. No buyer, credentials or real commerce data.
create temp table fixture_ids as select i,md5('product:'||i)::uuid id,md5('page:'||i)::uuid page,md5('draft:'||i)::uuid draft,'fixture-'||i||'-'||i slug from generate_series(1,207) i;
insert into public.feya_commerce_product_drafts select id,i::text,null,'Fixture '||i,'draft','ready_candidate',false from fixture_ids;
insert into public.feya_commerce_content_drafts select id,'en','Fixture '||i from fixture_ids;
insert into public.feya_commerce_media_drafts select id,'https://example.invalid/'||i||'.jpg','product_card_primary',true from fixture_ids;
insert into public.feya_commerce_sellable_configurations select id,false,true from fixture_ids;
insert into public.feya_commerce_configuration_prices select id,false,100+i,'confirmed' from fixture_ids;
insert into public.feya_commerce_seo_pack_drafts_v1 select draft,id,'approved_draft','approved','2026-09-24T00:00:00Z'::timestamptz,null from fixture_ids;
insert into public.feya_commerce_seo_pages_v1 select page,'product',id,'/shop/'||slug,'active','active' from fixture_ids;
insert into public.feya_storefront_approved_product_bindings_v1 select id,page,draft,repeat('a',64),'fixture-release',slug,'2026-09-24T00:00:00Z'::timestamptz,'/shop/'||slug from fixture_ids;
insert into public.feya_storefront_product_card_snapshots_v1(canonical_product_id,seo_page_id,draft_id,content_sha256,source_release_ref,product_slug,card_title,h1,primary_image_url,card_display_price_amount,currency,color_options)
select id,page,draft,repeat('a',64),'fixture-release',slug,'Fixture '||i,'Fixture '||i,'https://example.invalid/'||i||'.jpg',100+i,'EUR','["Gold"]'::jsonb from fixture_ids;
insert into public.feya_storefront_facet_snapshots_v1 values(md5('facet')::uuid,'feya-n7-20260928-v3','feya-storefront-facets-v4',207,repeat('b',64),'PREVIEW');
insert into public.feya_storefront_facet_items_v1(facet_snapshot_id,canonical_product_id,style_values_json) select md5('facet')::uuid,id,'["Futuristic"]'::jsonb from fixture_ids;
insert into public.feya_commerce_seo_pages_v1 values
(md5('rave')::uuid,'landing',null,'/collections/rave-outfits','active','active'),
(md5('skirt')::uuid,'landing',null,'/collections/festival-skirts','active','active'),
(md5('unknown')::uuid,'landing',null,'/collections/unmapped','active','active');
insert into public.feya_search_membership_snapshots_v1 values
(md5('rave-members')::uuid,md5('rave')::uuid,'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926'),
(md5('skirt-members')::uuid,md5('skirt')::uuid,'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926'),
(md5('unknown-members')::uuid,md5('unknown')::uuid,'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926'),
(md5('old-members')::uuid,md5('rave')::uuid,'old-source');
insert into public.feya_search_membership_items_v1 values
(md5('rave-members')::uuid,md5('product:1')::uuid,'eligible','confirmed'),
(md5('rave-members')::uuid,md5('product:1')::uuid,'eligible','confirmed'),
(md5('skirt-members')::uuid,md5('product:1')::uuid,'eligible','confirmed'),
(md5('unknown-members')::uuid,md5('product:2')::uuid,'eligible','confirmed'),
(md5('old-members')::uuid,md5('product:3')::uuid,'eligible','confirmed'),
(md5('rave-members')::uuid,md5('product:4')::uuid,'eligible','unknown'),
(md5('rave-members')::uuid,md5('product:5')::uuid,'ineligible','confirmed');
`;
export function catalogFixtureSQL({existingSupabaseRoles=false}={}){
  if(!existingSupabaseRoles)return fixture;
  const start=fixture.indexOf('create function public.feya_commerce_slugify');
  if(start<0)throw new Error('catalog fixture source drift');
  // Local Supabase already has roles; do not change its default grants.
  return fixture.slice(start);
}
