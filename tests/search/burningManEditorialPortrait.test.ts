import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('Burning Man uses the exact owner-selected V19 carousel alpha image, scoped to this route',()=>{
 const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
 assert.match(page,/if\(candidate\.slug==='burning-man-outfits'\)return \{imageUrl:'\/editorial\/home-couture\/burning-man-card-cutout-v2\.webp',imageAlt:'Gold costume and translucent white cape',objectPosition:'50% 100%',cutout:true\}/);
 const bytes=readFileSync('public/editorial/home-couture/burning-man-card-cutout-v2.webp');
 assert.equal(bytes.length,141250);assert.equal(createHash('sha256').update(bytes).digest('hex'),'a76dd062c2ac4d34b08f13c7ac1acf25fa716fea8610ee620f23c9ce66bfa04c');
 assert.ok(bytes.includes(Buffer.from('ALPH')));
});
