import assert from 'node:assert/strict';
import test from 'node:test';
import { buildStorefrontFacets } from '../../lib/storefrontFacets.ts';

test('arm-region aliases normalize into compact owner-approved DNA facets', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p1',
    parent_components_json: ['Arms', 'Shoulders'],
    child_components_json: ['shoulder_piece', 'bracelet', 'arm cuff', 'glove'],
    component_groups_json: ['arms','upper_body'],
    sellable_component_values_json: ['arms','shoulders'],
    canonical_color_label: 'Gold',
  });

  assert.deepEqual(facets.parts, ['Arms']);
  assert.ok(facets.subtypes.includes('Shoulder'));
  assert.ok(facets.subtypes.includes('Bracelet / Cuff'));
  assert.ok(facets.subtypes.includes('Glove'));
  assert.ok(!facets.subtypes.includes('Shoulder Armor'));
  assert.ok(!facets.subtypes.includes('Forearm Piece'));
  assert.deepEqual(facets.colors, ['Gold']);
});

test('leg armor and leg cover wording collapse into Leg Covers while garter stays distinct', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p2',
    parent_components_json: ['Legs'],
    child_components_json: ['leg armor', 'leg covers', 'garters'],
    component_groups_json: ['legs'],
    sellable_component_values_json: ['legs'],
    canonical_color_label: 'Silver',
  });

  assert.deepEqual(facets.parts, ['Legs']);
  assert.ok(facets.subtypes.includes('Leg Covers'));
  assert.ok(facets.subtypes.includes('Garter'));
  assert.ok(!facets.subtypes.includes('Leg Armor'));
});

test('legacy Backpiece and Cape/Tunic never become launch special facets', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p3',
    parent_components_json: ['Backpiece', 'Cape / Tunic', 'Wings', 'Spine', 'Tail'],
    child_components_json: ['wings', 'spine', 'tail'],
    component_groups_json: ['back'],
    sellable_component_values_json: ['wings','spine','tail'],
    canonical_color_label: null,
  });

  assert.ok(facets.parts.includes('Special'));
  assert.ok(facets.subtypes.includes('Wings'));
  assert.ok(facets.subtypes.includes('Spine'));
  assert.ok(facets.subtypes.includes('Tail'));
  assert.ok(!facets.subtypes.includes('Backpiece'));
  assert.ok(!facets.subtypes.includes('Cape / Tunic'));
});

test('the owner-reviewed Gold Spine + Tail accessory appears in both piece filters', () => {
  const snapshot = {
    canonical_product_id: 'd17c17b6-76dd-429d-bf5c-ccd432cd1e0f',
    source_draft_id: '8b8570c7-dff2-4ddc-8b63-4af9c732f858',
    child_components_json: ['bra top', 'shoulder_piece'],
    component_groups_json: ['bundle', 'composite', 'upper_body'],
    component_values_json: ['harness', 'spine', 'tail'],
    sellable_component_values_json: [],
  };
  const facets = buildStorefrontFacets(snapshot);
  assert.deepEqual(facets.parts, ['Arms', 'Special']);
  assert.deepEqual(facets.subtypes, ['Full Look', 'Shoulder', 'Tail', 'Spine']);

  for (const unreviewed of [
    {...snapshot, canonical_product_id: 'other'},
    {...snapshot, source_draft_id: 'different-draft'},
    {...snapshot, component_values_json: ['spine']},
  ]) {
    const result = buildStorefrontFacets(unreviewed);
    assert.deepEqual(result.parts, ['Arms']);
    assert.deepEqual(result.subtypes, ['Full Look', 'Shoulder']);
  }

  const manuallyReviewed = buildStorefrontFacets({...snapshot, sellable_component_values_json: ['tail']});
  assert.deepEqual(manuallyReviewed.subtypes, ['Full Look', 'Shoulder', 'Tail']);
});

test('the gold fringe skirt keeps its individual skirt and gains its separately sold top', () => {
  const snapshot = {
    canonical_product_id: '51487104-166f-45e0-a528-d8b27a6258d6',
    source_draft_id: '57f0ff48-ab5f-49ac-a184-33be4bb718c9',
    child_components_json: ['skirt', 'top'],
    component_groups_json: ['bundle', 'lower_body', 'upper_body'],
    component_values_json: ['skirt', 'top'],
    sellable_component_values_json: [],
  };
  const reviewed = buildStorefrontFacets(snapshot);
  assert.deepEqual(reviewed.parts, ['Upper Body', 'Lower Body']);
  assert.deepEqual(reviewed.subtypes, ['Full Look', 'Top', 'Skirt']);

  for (const change of [
    {canonical_product_id: 'another-product'},
    {source_draft_id: 'another-draft'},
    {component_values_json: ['top']},
    {sellable_component_values_json: ['top']},
  ]) {
    assert.ok(!buildStorefrontFacets({...snapshot, ...change}).subtypes.includes('Skirt'));
  }
});

test('reviewed pieces use the purchase option on the specific draft and respect later source changes', () => {
  const snapshot = {
    canonical_product_id: '40384eea-fd82-40f4-98e7-804383c42796',
    source_draft_id: '8b121a9f-e21e-4977-aa19-e5d497421332',
    component_values_json: ['bra', 'harness', 'skirt'],
    sellable_component_values_json: [],
  };
  const facets = buildStorefrontFacets(snapshot);
  assert.deepEqual(facets.parts, ['Upper Body', 'Lower Body']);
  assert.deepEqual(facets.subtypes, ['Bra', 'Skirt']);
  assert.deepEqual(buildStorefrontFacets({...snapshot, source_draft_id: 'new-draft'}).subtypes, []);
  assert.deepEqual(buildStorefrontFacets({...snapshot, sellable_component_values_json: ['harness']}).subtypes, ['Harness']);
  assert.deepEqual(snapshot.sellable_component_values_json, []);

  const silver = {
    canonical_product_id: 'e46d7064-6d80-42db-b321-beb8bbdccc69',
    source_draft_id: '4d2ccdb7-f44f-4da2-9676-55861feb843a',
    component_values_json: ['harness', 'skirt'],
    sellable_component_values_json: ['skirt'],
  };
  assert.deepEqual(buildStorefrontFacets(silver).subtypes, ['Top', 'Skirt']);
  assert.deepEqual(buildStorefrontFacets({...silver, canonical_product_id: 'another-product'}).subtypes, ['Skirt']);
});

test('search-only component aliases do not create sellable shopper categories', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p4',
    parent_components_json: ['Top','Skirt'],
    child_components_json: ['top','skirt'],
    component_groups_json: ['bundle','upper_body','lower_body'],
    component_values_json: ['top','skirt','harness'],
    sellable_component_values_json: ['top','skirt'],
  });

  assert.ok(facets.parts.includes('Upper Body'));
  assert.ok(facets.parts.includes('Lower Body'));
  assert.ok(facets.subtypes.includes('Top'));
  assert.ok(facets.subtypes.includes('Skirt'));
  assert.ok(facets.subtypes.includes('Full Look'));
  assert.ok(!facets.subtypes.includes('Harness'));
});

test('sellable component axes restore the complete public product family tree', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p5',
    child_components_json: ['bracelet','glove','leg covers','garters','horns','crown'],
    sellable_component_values_json: ['bodysuit','top','bra','corset','harness','shoulders','arms','skirt','belt','panties','legs','mask','headpiece','choker','wings','tail','spine'],
  });

  for (const part of ['Full Body','Upper Body','Arms','Lower Body','Legs','Head & Face','Special']) {
    assert.ok(facets.parts.includes(part), part);
  }

  for (const subtype of [
    'Bodysuit','Top','Bra','Corset','Harness','Shoulder','Bracelet / Cuff','Glove',
    'Skirt','Belt','Panties / Bottom','Leg Covers','Garter','Mask','Headpiece',
    'Horns','Crown','Choker / Collar','Wings','Tail','Spine',
  ]) {
    assert.ok(facets.subtypes.includes(subtype), subtype);
  }
});

test('approved event tree includes Rave children and excludes Stage from event axis', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p6',
    event_values_json: ['festival','rave','burning man','edm','edc','coachella','halloween','pride','cosplay','stage','drag'],
    persona_values_json: ['showgirl','drag queen','go go dancer','pole dancer'],
  });

  assert.deepEqual(facets.events, ['Festival','Rave','Burning Man','Halloween','Pride','Cosplay']);
  assert.deepEqual(facets.performance, ['Stage & Fashion','Showgirl','Drag Queen']);
  assert.deepEqual(facets.dance, ['Go-Go Dancer','Pole Dancer']);
  assert.ok(!facets.events.includes('Stage'));
});

test('Style and Persona remain distinct DNA axes and restore the full approved catalog vocabulary', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p7',
    style_values_json: ['glam','futuristic','cosmic','sci fi','cyberpunk','post apocalyptic','fantasy','goth','punk','burlesque','classic'],
    persona_values_json: ['warrior','warrior princess','queen','robot','witch','maleficent','alien','demon','goddess','angel','cleopatra','bunny'],
  });

  assert.deepEqual(
    facets.styles,
    ['Glam','Futuristic','Sci-Fi','Cyberpunk','Post-Apocalyptic','Fantasy','Goth','Punk','Burlesque','Classic'],
  );
  assert.deepEqual(
    facets.personas,
    ['Warrior','Queen','Robot','Witch','Maleficent','Alien','Demon','Goddess','Angel','Cleopatra','Bunny'],
  );
  assert.ok(!facets.styles.includes('Warrior'));
  assert.ok(!facets.styles.includes('Goddess'));
});

test('audience, material and visual-effect facets stay separate', () => {
  const facets = buildStorefrontFacets({
    canonical_product_id: 'p8',
    audience_values_json: ['women','men','couples','drag'],
    material_values_json: ['vegan leather','leather','fabric','acrylic','mirror','metallic','holographic','gold'],
    canonical_color_label: 'Gold',
  });

  assert.deepEqual(facets.audience, ['Women','Men','Couples']);
  assert.deepEqual(facets.materials, ['Vegan Leather','Natural Leather','Fabric / Textile','Acrylic / Mirror Plastic']);
  assert.deepEqual(facets.effects, ['Mirror','Metallic','Iridescent']);
  assert.deepEqual(facets.colors, ['Gold']);
});

test('SEO owner memberships remain a separate evidence layer from shopper labels', () => {
  const facets = buildStorefrontFacets(
    {
      canonical_product_id: 'p9',
      child_components_json: ['shoulder_piece'],
      sellable_component_values_json: ['shoulders'],
      canonical_color_label: 'Gold',
    },
    ['SHOULDER_ARMOR','FESTIVAL_OUTFITS','RAVE_OUTFITS','BURNING_MAN_OUTFITS','PERFORMANCE_COSTUMES'],
  );

  assert.deepEqual(facets.parts, ['Arms']);
  assert.ok(facets.subtypes.includes('Shoulder'));
  assert.deepEqual(facets.events, ['Festival','Rave','Burning Man']);
  assert.deepEqual(facets.performance, ['Stage & Fashion']);
});

test('reviewed leg accessories preserve the original bundle and previous draft boundaries', () => {
  const snapshot = {
    canonical_product_id: '2a39f8ec-b5c3-403c-8f1a-7e10bb0ab829',
    source_draft_id: '37c47867-283a-4d72-b918-d9fae1532196',
    component_groups_json: ['bundle', 'head'],
    child_components_json: ['crown'],
    sellable_component_values_json: ['bodysuit', 'headpiece'],
  };
  const facets = buildStorefrontFacets(snapshot);
  assert.deepEqual(facets.parts, ['Full Body', 'Legs', 'Head & Face']);
  assert.deepEqual(facets.subtypes, ['Bodysuit', 'Leg Covers', 'Garter', 'Headpiece', 'Crown']);
  assert.deepEqual(buildStorefrontFacets({...snapshot, source_draft_id: 'later-draft'}).subtypes,
    ['Bodysuit', 'Headpiece', 'Crown']);
  assert.deepEqual(snapshot.child_components_json, ['crown']);
});

test('the separately orderable hood and pants have their existing head and lower-body destinations', () => {
  const snapshot = {
    canonical_product_id: '7bf47f01-8114-4e8f-ba96-632f0fdd8d7d',
    source_draft_id: '9b168a32-9633-4413-b781-942e29b89995',
    sellable_component_values_json: ['arms', 'mask'],
  };
  const facets = buildStorefrontFacets(snapshot);
  assert.ok(facets.parts.includes('Lower Body'));
  assert.deepEqual(facets.subtypes, ['Mask', 'Headpiece']);
  const revised = buildStorefrontFacets({...snapshot, sellable_component_values_json: ['mask']});
  assert.deepEqual(revised.parts, ['Head & Face']);
  assert.deepEqual(revised.subtypes, ['Mask']);
});
