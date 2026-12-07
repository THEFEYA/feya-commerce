import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('brand entity markup is on the About page only, invisible and limited to verified facts',()=>{
  const layout=readFileSync('app/about/layout.tsx','utf8');
  const root=readFileSync('app/layout.tsx','utf8');
  const component=readFileSync('components/OrganizationJsonLd.tsx','utf8');
  const profiles=readFileSync('config/socialProfiles.ts','utf8');
  assert.ok(layout.includes('<OrganizationJsonLd/>'));
  // Root layout must not add schema to PDPs/collections: runtime tests pin those schema sets exactly.
  assert.ok(!root.includes('OrganizationJsonLd'));
  assert.match(component,/'@type':'Organization'/);
  assert.match(component,/name:'TheFEYA'/);
  assert.match(component,/url:`\$\{origin\}\/icon\.png`,width:512,height:512/);
  assert.match(component,/sameAs:\[\.\.\.FEYA_SOCIAL_PROFILES\.map/);
  assert.match(component,/https:\/\/www\.etsy\.com\/shop\/TheFEYA/);
  for(const profile of ['instagram.com/feyaportupeya','facebook.com/feyaportupeya','pinterest.com/TheFEYAshop'])assert.ok(profiles.includes(profile),profile);
  // No ratings, reviews or postal address: those need separate, verifiable sources.
  const body=component.slice(component.indexOf('export function organizationJsonLd'),component.indexOf('export function OrganizationJsonLd'));
  assert.doesNotMatch(body,/aggregateRating|review|address/i);
  assert.match(component,/replace\(\/<\/g/);
});
