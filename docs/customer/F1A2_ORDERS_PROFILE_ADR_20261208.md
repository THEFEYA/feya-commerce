# F1a-2 ADR — My orders (verified claim), profile, privacy self-service (2026-12-08)

Status: **PROPOSED — candidate built and tested locally; NOT installed.** Installation requires a separate
explicit owner approval of exactly `supabase/customer-shared/orders_profile_candidate_v1.sql`.

## Requirements covered
CX-004 (link a past guest order only via verified identity + scoped proof), CX-010 (reuse existing receipt
access), CX-011 (history of own orders), CX-012 (detail from immutable snapshot, buyer-safe projection),
CX-013 (payment status from verified state only), CX-007 (name, units), CX-043 (export, verified deletion
request; mandatory finance records retained), CX-003 groundwork (orders remembered by this browser after
payment become an explicit "add to account" offer). Deferred, not dropped: CX-035 address book (needs a
checkout prefill decision — no checkout change in this package), CX-005/006b recovery/email change and
sign-out-everywhere, CX-045/046 admin registry, F1b production/shipping states, language preference
(storefront is English-only today).

## Verified facts (read-only, 2026-12-08)
- Receipt token: `randomBytes(24)` base64url at checkout, only `sha256` stored, `UNIQUE`, one per order.
  No TTL/revocation (existing behaviour, unchanged here). `feya_pay_order_for_buyer_v1` is SECURITY DEFINER,
  owner `postgres`, EXECUTE only `service_role`, returns a buyer-safe summary without email/name/address.
- `service_role` has **no** SELECT on `public.feya_pay_orders_v1`; `postgres` owns it and has BYPASSRLS;
  the table has RLS enabled. Statuses: pending_payment, payment_pending, paid, payment_failed, cancelled,
  refunded, partially_refunded, reversed, needs_review. Kinds: customer, test.
- `CheckoutReturnClient` stores paid receipts in this browser: `feya_checkout_receipts_v1`
  `[{order_number, access_token}]`, max 10.
- Live data: 0 customer paid orders (18 cancelled, 4 pending, 1 test paid). Nothing to migrate.

## Decision
- **Claim = proof of possession + verified identity + email match.** The account offers "Add N orders from
  this browser". The server receives only `{order_number, access_token}` per order, hashes the token, and a
  narrow SECURITY DEFINER function links the order iff: token hash matches, `kind='customer'`, status is a
  completed purchase (`paid`, `partially_refunded`, `refunded`), and `lower(buyer_email)` equals the verified
  session email (taken from the server session, never the request). Every refusal returns the same
  `not_claimable` (no oracle for token/email/order existence). `order_links.order_id` is the primary key:
  one order can belong to one customer only; repeat by the same customer is idempotent.
- **Why SECURITY DEFINER for the two order functions** (deviation from the invoker-only pilot RPCs):
  the alternative is granting `service_role` SELECT on the whole payments table. A definer owned by the
  table owner, `search_path=''`, EXECUTE only for `service_role`, returning fixed fields, is narrower and
  matches the existing `feya_pay_order_for_buyer_v1` pattern. No FK into the payments table (would add RI
  triggers to a payment-critical table); existence is validated inside the function.
- **History/detail projection** is the same field set as the existing buyer receipt plus `refunded_minor`
  and `linked_at`; never `buyer_email`, `buyer_name`, address, raw snapshot, provider IDs or IP hashes.
  Paid amounts are shown from the immutable stored order; repeat purchase is not part of this package.
- **Profile**: `display_name` (optional, 1–80, trimmed, no control chars), `measurement_unit` (`cm`/`in`).
  Editing never touches any order. Invoker RPCs.
- **Privacy**: "Download my data" returns JSON (identity created_at, verified email from session, profile,
  saved product IDs, linked order summaries, privacy request history) and records an `export/completed`
  row. "Request account deletion" records one open `deletion/received` request (unique while open) for an
  operator: financial/order records must be retained per law, so deletion is not automatic.
- New flag `FEYA_CUSTOMER_ACCOUNT_DATA_ENABLED` (branch Preview only) gates all new routes; off ⇒ 404.

## Storage (additive, `feya_customer_v1`, RLS enabled+forced, no anon/authenticated access)
| Object | Purpose |
|---|---|
| `profiles(customer_id PK→identities CASCADE, display_name, measurement_unit, updated_at)` | CX-007 |
| `order_links(order_id PK, customer_id→identities RESTRICT, method, linked_at)` | CX-004/011 ownership |
| `privacy_requests(request_id PK, customer_id→identities RESTRICT, kind, status, created_at, closed_at)` | CX-043 audit |
| `feya_customer_profile_read_v1 / _write_v1` (invoker) | profile |
| `feya_customer_order_claim_v1 / feya_customer_orders_read_v1` (definer, owner postgres) | claim, history |
| `feya_customer_privacy_export_v1 / _deletion_request_v1` (invoker) | privacy |
All six: `search_path=''`, revoked from PUBLIC/anon/authenticated, EXECUTE only `service_role`.

## Contracts / negative tests (PGlite + unit)
anon/authenticated denied on every table/function; wrong token, other email, test order, pending/cancelled
order → identical `not_claimable`; second customer cannot take a linked order; idempotent re-claim;
history returns only own linked orders and never email/name/snapshot; invalid profile input rejected;
one open deletion request; export records an audit row; install aborts atomically on collision or
unexpected ACL; scoped suspension revokes EXECUTE/USAGE without deleting rows.

## Rollback
Flag off + redeploy (routes 404). Emergency: revoke EXECUTE on the six functions from `service_role`.
No DROP/CASCADE; rows preserved. Payment tables untouched.

## Metrics
Claim attempts vs successes (no PII), orders visible per signed-in customer, export/deletion request counts,
support contacts about missing orders. No uplift claims at pilot scale.

## Addendum F1a-2b — orders by verified email (owner decision 2026-12-08 13:25 CET)

**Decision.** A signed-in customer sees, without any action, every paid order (`paid`, `partially_refunded`, `refunded`) whose buyer email equals the email they verified with the six-digit code. Orders already linked by receipt keep showing. Staff `test` orders are included and labelled "Test order".

**Why it is safe.** The email is read inside the definer function from `next_auth.users` (unique, normalised, `emailVerified` set only after a correct code), never taken from the caller. Only the `authjs:otp-v1` issuer maps a subject to that user. Whoever can read that inbox can already sign in; the projection still excludes buyer name, address, email, snapshot and token. An order already linked to a different customer is never shown by email (one order, one customer).

**Why the receipt-only rule was not enough.** The store sends no buyer email with a receipt link; the token lives only in the browser that paid. A customer who paid on a phone could never see the order on a laptop.

**Change.** `create or replace` of `public.feya_customer_orders_read_v1(text,text)` only (owner, grants, definer, `search_path=''` kept and re-verified). Export uses the same read. No table or payment change. Lookup is a sequential scan of the payment table by normalised email — fine at current volume; an expression index on the payment table is a separate payment-owner decision.

**Browser data after sign-in.** The account page now claims browser receipts and moves browser saved looks into the account automatically (no buttons), then shows a one-line notice. Guests are unaffected.

**Files.** `supabase/customer-shared/orders_by_email_candidate_v1.sql`, rollback `orders_by_email_rollback_candidate_v1.sql`, tests in `tests/search-db/customer-orders-profile.test.mjs` (email rule; rollback; suspension).
