import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {StorefrontProduct} from '../../lib/types.ts';
import {defaultShopFilters,filterShopProducts} from '../../lib/shopCatalogNavigation.ts';
import {BURNING_MAN_OWNER_PORTRAIT,BURNING_MAN_OWNER_ART,BURNING_MAN_OWNER_PRESETS,burningManOwnerProducts,burningManOwnerEntry} from '../../lib/burningManEditorial.ts';

test('Burning Man uses the newly supplied byte-identical alpha portrait and retains the older Home asset',()=>{
 const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
 assert.match(page,/if\(burningManOwner\)return \{imageUrl:BURNING_MAN_OWNER_PORTRAIT,imageAlt:'Gold costume and translucent white cape',objectPosition:'50% 100%',cutout:true\}/);
 assert.equal(BURNING_MAN_OWNER_PORTRAIT,'/editorial/home-couture/burning-man-hero-owner-original-v2.webp');
 const bytes=readFileSync('public'+BURNING_MAN_OWNER_PORTRAIT);
 assert.equal(bytes.length,166010);assert.equal(createHash('sha256').update(bytes).digest('hex'),'db28ef449b75557a6f2b14096f52cae579ccbc518074a725f24571a44d7c19e2');
 assert.ok(bytes.includes(Buffer.from('ALPH')));
 const old=readFileSync('public/editorial/home-couture/burning-man-card-cutout-v2.webp');
 assert.equal(createHash('sha256').update(old).digest('hex'),'a76dd062c2ac4d34b08f13c7ac1acf25fa716fea8610ee620f23c9ce66bfa04c');
 assert.match(page,/burningManOwner\?burningManOwnerProducts\(releaseProducts\):releaseProducts/);
 assert.ok(page.includes("!['skirt','skirts'].includes(label.trim().toLowerCase())"));
});
const p=(id:string,listing:string,audience:string,personas:string[],styles:string[],events=['Burning Man'])=>({canonical_product_id:id,product_slug:'native-'+listing,card_title:listing,primary_image_url:'https://example.com/'+listing+'.jpg',facets:{events,audience:[audience],personas,styles}} as unknown as StorefrontProduct);
const sample=[
 p('d2a3b40c-fd74-4e25-93f5-cfce92b2d88b','4337230946','Women',['Alien'],['Futuristic','Post-Apocalyptic']),
 p('3ba4ec57-7b0f-41ea-911d-5988b5088f1b','4496005817','Men',[],['Glam','Post-Apocalyptic']),
 p('457416ed-92b3-4450-a5b0-ff4e27ee11a2','4321539799','Women',[],['Glam']),
 p('a83b1b51-79be-4cae-a943-661060a34080','1810806419','Women',['Warrior'],['Post-Apocalyptic']),
 p('ce899f23-b983-4ede-ae81-3348757b1c15','1842725537','Women',['Warrior'],['Futuristic']),
 p('8b321ebd-25ab-4d9b-ba30-2cfc3ba18094','4356540547','Men',['Warrior'],['Futuristic']),
 p('b6e0171f-4d42-4d71-88b1-ee0d4e0e109e','4348580005','Men',['Warrior'],['Post-Apocalyptic']),
 p('f44cb59b-1632-4c86-b376-8afd205a6e63','4352690758','Men',['Warrior'],['Glam']),
 p('5cd806f8-8aaa-4b6e-ae6a-4acc716677a2','4341603545','Women',['Goddess'],['Glam']),
 p('a6a81b75-c4a2-4b64-a2a9-48a221b08dc1','4475237455','Women',[],['Futuristic']),
 p('3ec78c4d-7cdb-4628-aa3b-083acefcbe45','4377579894','Women',[],['Glam']),
 p('f012a88f-44db-4e17-ba57-7f60bb7b5719','4488185754','Couples',[],['Glam']),
 p('fefd1c3e-2fd1-47c9-970f-c30962c1a737','4488971627','Couples',['Warrior'],['Futuristic']),
];
test('Burning Man owner corrections keep the same membership, correct only two post-apocalyptic cards and permit the chosen female warrior',()=>{
 const out=burningManOwnerProducts(sample);
 assert.deepEqual(out.map(p=>p.canonical_product_id),sample.map(p=>p.canonical_product_id));
 assert.ok(sample[0].facets!.styles.includes('Post-Apocalyptic'));
 assert.ok(!out[0].facets!.styles.includes('Post-Apocalyptic'));assert.ok(!out[1].facets!.styles.includes('Post-Apocalyptic'));
 assert.deepEqual(out[0].facets!.styles,['Futuristic']);assert.deepEqual(out[1].facets!.styles,['Glam']);
 assert.deepEqual(out[2].facets!.personas,['Warrior']);assert.equal(out[3],sample[3]);
 for(const [key,expected] of [
  ['edit-desert-warrior-armor',['4321539799','1810806419','1842725537']],
  ['edit-mens-desert-armor',['4356540547','4348580005','4352690758']],
  ['edit-couple-costumes',['4488185754','4488971627']],
 ] as const){
  const f={...defaultShopFilters(),...BURNING_MAN_OWNER_PRESETS[key]};
  assert.deepEqual(filterShopProducts(out,f).map(x=>x.card_title),expected);
 }
 const glam=filterShopProducts(out,{...defaultShopFilters(),...BURNING_MAN_OWNER_PRESETS['edit-goddess-and-skirt-sets']});
 assert.ok(glam.some(p=>p.card_title==='4475237455'));assert.ok(glam.some(p=>p.card_title==='4377579894'));
 assert.ok(!glam.some(p=>p.card_title==='1810806419'));
});
test('Burning Man exact owner art and mini-card identities, diagonal upper order and stable lower anchors',()=>{
 const expected=[
 ['edit-desert-warrior-armor',['1842725537','4321539799','1810806419']],
 ['edit-goddess-and-skirt-sets',['4341603545','4475237455','4377579894']],
 ['edit-mens-desert-armor',['4356540547','4348580005','4352690758']],
 ['edit-couple-costumes',['4488971627','4488185754']],
 ] as const;
 for(const [id,list] of expected){const entry={id,heading:id,body:'copy',imageUrl:null,imageAlt:'',objectPosition:'50% 20%',picks:[]};const actual=burningManOwnerEntry(entry,sample);assert.equal(actual.id,id);assert.deepEqual(actual.picks.map(p=>p.label),list);}
 assert.deepEqual(BURNING_MAN_OWNER_ART.heroOrder,['edit-desert-warrior-armor','edit-goddess-and-skirt-sets','edit-couple-costumes','edit-mens-desert-armor']);
 const pair=BURNING_MAN_OWNER_ART.looks!['edit-couple-costumes'];
 assert.equal(pair.image?.productId,'f012a88f-44db-4e17-ba57-7f60bb7b5719');assert.equal(pair.lowerImage?.which,'secondary');assert.ok(pair.lowerImage!.shiftX!<0);assert.equal(pair.includePortraitCard,true);
 assert.ok(BURNING_MAN_OWNER_ART.looks!['edit-desert-warrior-armor'].lowerImage!.shiftX!<0);
});

test('Final Burning Man crop and image corrections remain route-local and leave all four product picks intact',()=>{
 const w=BURNING_MAN_OWNER_ART.looks!['edit-desert-warrior-armor'];
 assert.equal(w.image?.productId,'ce899f23-b983-4ede-ae81-3348757b1c15');
 assert.equal(w.hover?.productId,'3cffa988-7f84-4fbf-b6e2-67a6164f7dc2');
 assert.equal(w.hover?.which,'secondary');
 assert.equal(w.lowerImage?.productId,w.image?.productId);
 assert.equal(w.lowerImage?.zoom,1.24);
 assert.equal(w.lowerImage?.shiftX,-10);
 assert.equal(w.lowerImage?.position,'72% 32%');
 const g=BURNING_MAN_OWNER_ART.looks!['edit-goddess-and-skirt-sets'];
 assert.equal(g.image?.productId,'5cd806f8-8aaa-4b6e-ae6a-4acc716677a2');
 assert.equal(g.lowerImage?.productId,'481ca9fa-1100-439d-b52b-80caadba52a9');
 const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
 assert.ok(page.includes("relatedLinks.filter(link=>!burningManOwner||link.href!=='/collections/costume-headpieces')"));
 assert.ok(page.includes("burningManOwner?' '+burningManArtStyles.scope:''"));
 const css=readFileSync('app/collections/[slug]/burningManOwnerArt.module.css','utf8');
 assert.match(css,/\.scope :global\(section\[data-testid="collection-template-looks"\]/);
 assert.match(css,/mask-image:linear-gradient\(90deg,[^;]*transparent 90%\)/);
});
