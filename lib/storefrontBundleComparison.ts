import {optionKey} from './storefront.ts';
import {resolveMinimumSeparatePurchaseTotal} from './storefrontPriceComparison.ts';
import {sellableOfferCoupleIncludedGroups} from './storefrontSellableOffer.ts';
import type {StorefrontSellableOfferTruth} from './storefrontSellableOffer.ts';
import {selectedOptionPrice} from './storefrontSizePrice.ts';
import type {StorefrontConfiguration} from './types.ts';

type BundleSelection = {
  offer: StorefrontSellableOfferTruth;
  options: StorefrontConfiguration[];
  selected?: StorefrontConfiguration | null;
  size?: string;
  womenSize?: string;
  menSize?: string;
};

type PurchaseCandidate = {price: number; memberCodes: string[]; individual: boolean};

function pieceKey(label: string) {
  const name = label.trim().toLowerCase();
  // Both labels are used for the same standalone garters in the approved selector.
  return name === 'leg garters' ? 'garters' : name;
}

function compare(fullPrice: number, separateTotal: number, cheapest: number, basis: 'pieces' | 'options' | 'outfits') {
  const fullMinor = Math.round(fullPrice * 100);
  const savingMinor = Math.round(separateTotal * 100) - fullMinor;
  return {separateTotal, savings: Math.max(0, savingMinor) / 100, bestValue: fullMinor < Math.round(cheapest * 100), basis};
}

/** Compare the selected set with the same items at their independently payable prices. */
export function compareStorefrontBundle({offer, options, selected, size, womenSize, menSize}: BundleSelection) {
  if (!selected || offer.status !== 'ready') return null;
  const full = offer.aggregate_options.find(row => row.is_full_set && row.configuration_id === optionKey(selected));
  const price = selectedOptionPrice(selected, size);
  if (!full || price == null || price <= 0) return null;
  const priced = new Map(options.map((row, i) => [optionKey(row, i), row]));

  // The partners can both own a choker, for example. Price each partner's
  // separately sold outfit once, with its own selected size.
  const partnerGroups = sellableOfferCoupleIncludedGroups(offer);
  const partnerRows = partnerGroups.length
    ? offer.aggregate_options.filter(row => partnerGroups.some(group => group.code === row.code))
    : offer.atomic_options.filter(row => /^(women|men)s?_outfit$/.test(row.code) && full.member_codes.includes(row.code));
  if (partnerRows.length === 2) {
    const partnerCodes = new Set(partnerRows.flatMap(row => row.is_aggregate ? row.member_codes : [row.code]));
    if (full.member_codes.length !== partnerCodes.size || !full.member_codes.every(code => partnerCodes.has(code))) return null;
    let cents = 0;
    for (const partner of partnerRows) {
      const partnerSize = partner.code.startsWith('women') ? womenSize : menSize;
      const amount = selectedOptionPrice(priced.get(partner.configuration_id || ''), partnerSize || size);
      if (amount == null || amount <= 0) return null;
      cents += Math.round(amount * 100);
    }
    return compare(price, cents / 100, cents / 100, 'outfits');
  }

  // A physical label can occur under two catalog codes. Conversely, a pair
  // and a single leg cover can share one code but are different purchases.
  const labels = full.member_labels.map(pieceKey);
  if (!labels.length || labels.length !== full.member_codes.length || labels.some(label => !label)) return null;
  const target = new Set(labels);
  if (target.size < 2) return null;
  const labelByCode = new Map(full.member_codes.map((code, index) => [code, labels[index]]));
  const ambiguous = new Set(offer.atomic_options.filter((row, i, rows) =>
    rows.some((other, j) => i !== j && other.code === row.code && other.label !== row.label)).map(row => row.code));
  function member(code: string, label: string) {
    const name = pieceKey(label);
    if (target.has(name)) return name;
    return ambiguous.has(code) ? undefined : labelByCode.get(code);
  }

  const candidates: PurchaseCandidate[] = [];
  for (const row of [...offer.atomic_options, ...offer.aggregate_options]) {
    if (row.is_full_set) continue;
    const amount = selectedOptionPrice(priced.get(row.configuration_id || ''), size);
    if (amount == null || amount <= 0) continue;
    const coverage = row.is_aggregate
      ? row.member_codes.map((code, i) => member(code, row.member_labels[i] || ''))
      : [member(row.code, row.label)];
    if (!coverage.length || !coverage.every((label): label is string => label !== undefined)) continue;
    const memberCodes = [...new Set(coverage)];
    candidates.push({price: amount, memberCodes, individual: !row.is_aggregate});
  }
  const total = (rows: typeof candidates) => resolveMinimumSeparatePurchaseTotal({targetMemberCodes: [...target], candidates: rows});
  const cheapest = total(candidates);
  if (cheapest == null) return null;
  const individual = total(candidates.filter(row => row.individual));
  if (individual != null) return compare(price, individual, cheapest, 'pieces');
  const grouped = total(candidates.filter(row => row.memberCodes.length < target.size));
  return grouped == null ? null : compare(price, grouped, cheapest, 'options');
}
