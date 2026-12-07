import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCheckoutQuoteRequest, parseCheckoutRequest, checkoutErrorMessage, CheckoutRequestError} from '../../lib/payments/checkoutRequest.ts';
import {checkoutRequestFingerprint} from '../../lib/payments/orderSnapshot.ts';
import {lineA, validCheckoutBody} from './fixtures.ts';

test('valid checkout request is normalised', () => {
  const r = parseCheckoutRequest(validCheckoutBody());
  assert.equal(r.buyer.email, 'ann@example.com');
  assert.equal(r.address.country, 'DE');
  assert.equal(r.address.region, null);
  assert.equal(r.address.line2, null);
  assert.equal(r.lines.length, 1);
  assert.equal(r.gift_message, null);
});

test('money or unknown fields in the request are rejected, not trusted', () => {
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({total_minor: 1})), /checkout_request_invalid/);
  assert.throws(() => parseCheckoutRequest({...validCheckoutBody(), amount: '1.00'}), /checkout_request_invalid/);
});

test('terms, contact and address are required', () => {
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({accepted_terms: false})), /checkout_terms_required/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({buyer: {first_name: 'A', last_name: 'B', email: 'nope', phone: '+4915123'}})), /checkout_email_invalid/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({buyer: {first_name: 'A', last_name: 'B', email: 'a@b.co', phone: 'call me'}})), /checkout_phone_invalid/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({address: {country: 'DE', city: '', postal_code: '1', line1: 'x'}})), /checkout_field_required/);
});

test('US/CA/AU require a valid state; blocked or unknown countries refused', () => {
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({address: {country: 'US', region: '', city: 'Austin', postal_code: '73301', line1: '1 Main St'}})), /checkout_region_required/);
  assert.equal(parseCheckoutRequest(validCheckoutBody({address: {country: 'US', region: 'TX', city: 'Austin', postal_code: '73301', line1: '1 Main St'}})).address.region, 'TX');
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({address: {country: 'RU', city: 'City', postal_code: '101000', line1: 'x'}})), /checkout_country_unavailable/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({address: {country: 'ZZ', city: 'x', postal_code: '1', line1: 'x'}})), /checkout_country_unavailable/);
});

test('Hong Kong accepts a district without a postal code and keeps legacy requests retryable', () => {
  const address = {country: 'HK', region: 'Kowloon', city: 'Kowloon Bay', line1: 'Test Road'};
  const parse = (fields: Record<string, unknown>) => parseCheckoutRequest(validCheckoutBody({address: fields}));
  const request = parse(address);
  assert.deepEqual(request.address, {...address, postal_code: null, line2: null});
  for (const blank of ['', '  ', null]) {
    assert.equal(checkoutRequestFingerprint(parse({...address, postal_code: blank})), checkoutRequestFingerprint(request));
  }
  assert.equal(parse({...address, region: null}).address.region, null);
  assert.equal(parse({...address, postal_code: 'legacy-value'}).address.postal_code, 'legacy-value');
  assert.throws(() => parse({...address, city: ''}), (error: unknown) =>
    error instanceof CheckoutRequestError && error.field === 'address.city');
  assert.throws(() => parse({...address, postal_code: {}}), /checkout_field_invalid/);
  for (const [country, region] of [['US','TX'], ['CA','ON'], ['AU','NSW'], ['GB',''], ['DE',''], ['CN','']]) {
    assert.throws(() => parse({...address, country, region}), (error: unknown) =>
      error instanceof CheckoutRequestError && error.field === 'address.postal_code');
  }
});

test('line validation: duplicates, quantities, ids', () => {
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({lines: [lineA(), lineA()]})), /checkout_lines_invalid/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({lines: [lineA({quantity: 0})]})), /checkout_line_quantity_invalid/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({lines: [lineA({configuration_id: 'not-a-uuid'})]})), /checkout_option_unavailable/);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({lines: []})), /checkout_lines_invalid/);
});

test('gift message only kept with gift card; control characters refused', () => {
  assert.equal(parseCheckoutRequest(validCheckoutBody({gift_card: true, gift_message: 'Happy birthday!\nLove'})).gift_message, 'Happy birthday!\nLove');
  assert.equal(parseCheckoutRequest(validCheckoutBody({gift_card: false, gift_message: 'ignored'})).gift_message, null);
  assert.throws(() => parseCheckoutRequest(validCheckoutBody({note: 'bad\u0000'})), /checkout_field_invalid/);
});

test('quote request needs no personal data', () => {
  const q = parseCheckoutQuoteRequest({lines: [lineA()], method: 'express', gift_card: true, gift_box: false, country: 'AU'});
  assert.equal(q.country, 'AU');
  assert.equal(parseCheckoutQuoteRequest({lines: [lineA()], method: 'standard'}).country, '');
  assert.throws(() => parseCheckoutQuoteRequest({lines: [lineA()], method: 'standard', email: 'x@y.z'}), /checkout_request_invalid/);
});

test('idempotency fingerprint ignores the key but not the content', () => {
  const a = parseCheckoutRequest(validCheckoutBody());
  const b = parseCheckoutRequest(validCheckoutBody({idempotency_key: '1b1f2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d'}));
  const c = parseCheckoutRequest(validCheckoutBody({method: 'express'}));
  assert.equal(checkoutRequestFingerprint(a), checkoutRequestFingerprint(b));
  assert.notEqual(checkoutRequestFingerprint(a), checkoutRequestFingerprint(c));
});

test('every error code has buyer-friendly English text', () => {
  assert.match(checkoutErrorMessage('checkout_terms_required'), /terms/);
  assert.match(checkoutErrorMessage('something_new'), /temporarily unavailable/);
});


test('paired outfit data is preserved and changes the immutable order fingerprint', () => {
  const fits = {women: {size: 'S', color: 'Gold'}, men: {size: 'XL', color: 'Silver'}};
  const make = (paired_selection: unknown) => validCheckoutBody({lines: [lineA({
    wearer: null, size: 'S', color: 'Gold', paired_selection,
  })]});
  const parsed = parseCheckoutRequest(make(fits));
  assert.deepEqual(parsed.lines[0].paired_selection, fits);
  assert.notEqual(checkoutRequestFingerprint(parsed),
    checkoutRequestFingerprint(parseCheckoutRequest(make({...fits, men: {size: 'L', color: 'Silver'}}))));
  assert.throws(() => parseCheckoutRequest(make({women: fits.women})), /checkout_paired_selection_invalid/);
  assert.throws(() => parseCheckoutQuoteRequest({lines: [lineA({paired_selection: {women: fits.women}})], method: 'standard'}), /checkout_paired_selection_invalid/);
});

test('Ukraine selects Nova Poshta only and +380 contacts work independently of destination', () => {
  const address = {country:'UA', city:'Kyiv', postal_code:'01001', line1:'Nova Poshta branch 1'};
  const buyer = {first_name:'Test', last_name:'Buyer', email:'test@example.com', phone:'+380 67 000 0000'};
  const request = parseCheckoutRequest(validCheckoutBody({address, buyer, method:'nova_poshta'}));
  assert.equal(request.method, 'nova_poshta');
  assert.equal(parseCheckoutRequest(validCheckoutBody({buyer})).buyer.phone, buyer.phone);
  const quote = {lines:[lineA()], gift_box:false, gift_card:false, country:'UA', method:'nova_poshta'};
  assert.equal(parseCheckoutQuoteRequest(quote).method, 'nova_poshta');
  for (const method of ['standard','express']) {
    assert.throws(() => parseCheckoutQuoteRequest({...quote,method}), /checkout_method_invalid/);
    assert.throws(() => parseCheckoutRequest(validCheckoutBody({address,buyer,method})), /checkout_method_invalid/);
  }
  for (const country of ['', 'DE', 'AU']) {
    assert.throws(() => parseCheckoutQuoteRequest({...quote,country}), /checkout_method_invalid/);
  }
});

test('Japanese and Gulf addresses preserve the required last-mile delivery information', () => {
  const parse = (address: Record<string, unknown>) =>
    parseCheckoutRequest(validCheckoutBody({address: {line1:'Test building', city:'Test city', ...address}})).address;
  assert.equal(parse({country:'JP', region:'Tokyo', postal_code:'100-0001'}).region, 'Tokyo');
  assert.equal(parse({country:'JP', region:'Osaka', postal_code:'5300001'}).postal_code, '5300001');
  assert.throws(() => parse({country:'JP', region:'Tokyo', postal_code:'12345'}), /checkout_postal_invalid/);
  assert.throws(() => parse({country:'JP', postal_code:'1000001'}), /checkout_region_required/);
  assert.equal(parse({country:'AE', region:'Dubai'}).postal_code, null);
  assert.throws(() => parse({country:'AE', region:'Invalid'}), /checkout_region_required/);
  assert.equal(parse({country:'SA', postal_code:'12345', short_address:'abcd1234', line2:'Unit 12'}).line2, 'ABCD1234, Unit 12');
  assert.throws(() => parse({country:'SA', postal_code:'12345'}), /checkout_short_address_required/);
  assert.throws(() => parse({country:'SA', postal_code:'12', short_address:'ABCD1234'}), /checkout_postal_invalid/);
  assert.equal(parse({country:'IT', postal_code:'00100', line2:'Unit 12', short_address:'ABCD1234'}).line2, 'Unit 12');
});
