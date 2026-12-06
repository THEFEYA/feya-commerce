/** Immutable policy source identities accepted with a REAL buyer order.
 * Git blob hashes pin the exact publicly displayed English text source. Each
 * policy change requires a new reviewed bundle version and refreshed hashes,
 * so older PayPal orders retain meaningful contract evidence forever.
 */
export const CHECKOUT_POLICY_BUNDLE_V1={
  contract:'thefeya_checkout_policy_evidence_v1',
  version:'thefeya-sale-policy-20261206-v8',
  sources:{
    terms:{url:'/terms',file:'app/terms/page.tsx',git_blob_sha1:'e5593774e74dc1a0bbe1fd440e14e4262f99d0bf'},
    shipping:{url:'/shipping',file:'app/shipping-public-v13/page.tsx',git_blob_sha1:'899e87c08456177a71a1c66ffe24d37548ca0a1c'},
    returns:{url:'/returns',file:'app/returns/page.tsx',git_blob_sha1:'7c7c687985e54112e8bdfec3bd1e6aeee1351669'},
    privacy:{url:'/privacy',file:'app/privacy/page.tsx',git_blob_sha1:'2b91f9c1cd7290e840fff91567e9cd7640ef36fb'},
  },
} as const;

/** Transit after dispatch, as displayed in the signed /shipping policy. */
export const SHIPPING_TRANSIT_BUSINESS_DAYS = {
  standard: '10–14',
  express: '6–9',
} as const;
