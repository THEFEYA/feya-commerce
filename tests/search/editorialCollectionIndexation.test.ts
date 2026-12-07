import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

// The explicit editorial routes must follow the same active-release authority
// as the dynamic collection template. Never index query variants merely
// because their base collection is approved.
test('approved editorial collection roots use their own canonical and release-gated indexation',()=>{
 for(const [slug,constant] of [['go-go-dancer-outfits','GO_GO_PREVIEW_PATH'],['cosplay-costumes','COSPLAY_PREVIEW_PATH']]){
  const page=readFileSync('app/collections/'+slug+'/page.tsx','utf8');
  assert.ok(page.includes('export async function generateMetadata'));
  assert.ok(page.includes('alternates:{canonical:path}'));
  assert.ok(page.includes('path==='+constant+'?await releaseRobotsForPath(path):{index:false,follow:true}'));
  assert.ok(!page.includes("canonical:'/shop?"));
 }
 const sitemap=readFileSync('app/sitemap.ts','utf8');
 assert.ok(sitemap.includes('readActiveSearchReleaseIndexItems'));
});
