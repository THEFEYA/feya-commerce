import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {COLLECTION_EDITORIAL_ART} from '../../config/collectionEditorialArt.ts';
import {COLLECTION_LOOK_PRESETS} from '../../config/collectionLookPresets.ts';
import {collectionEditAnchor} from '../../lib/collectionEditTiles.ts';
import {isMensRaveProduct,MENS_RAVE_FAQ} from '../../lib/mensRaveLook.ts';

test('Men’s Rave keeps the six exclusions distinct from similarly named festival costumes',()=>{
  const excluded=['4da73818-2f50-43de-b326-8b2c63b17983','e51e0a66-8358-41f9-bd51-2ab4833b24b3',
    '13300fb8-c39d-476f-9485-75747c4e6599','85752f94-b2d7-465e-ace2-40bb77977461',
    'b0b2a75c-f301-45d6-857c-dd6575862619','3a006050-ab78-4b4d-9964-ed8c9f32e923'];
  assert.ok(excluded.every(id=>!isMensRaveProduct(id)));
  assert.ok(['0395cb11-424f-407f-a849-7ee3b617ab57','e2d129b4-eb97-4ab4-ad6b-dfaef040b5fa'].every(isMensRaveProduct));
});

test('the two looks use their original filters and gallery pairs with the supplied hero',()=>{
  const art=COLLECTION_EDITORIAL_ART['mens-rave-outfits'];
  const pack=JSON.parse(readFileSync('docs/search/mens-rave-outfits-content-20261130.json','utf8'));
  const shown=pack.modules.map((m:{heading:string})=>collectionEditAnchor(m.heading)).filter((id:string)=>!art.hiddenLooks?.includes(id));
  const desert='edit-desert-warrior-looks-for-dusty-festivals',harness='edit-harnesses-to-layer-or-to-start-small';
  assert.deepEqual(shown,[desert,harness]);
  assert.deepEqual(COLLECTION_LOOK_PRESETS['mens-rave-outfits'],{[desert]:{persona:['Warrior']},[harness]:{piece:['Harness']}});
  for(const id of shown){assert.ok(!art.looks?.[id]?.image);assert.ok(!art.looks?.[id]?.hover);}
  assert.equal(art.portrait?.src,'/editorial/mens-rave/festival-dancer.webp');
  assert.equal(new Set(MENS_RAVE_FAQ.map(item=>item.q)).size,4);
});
