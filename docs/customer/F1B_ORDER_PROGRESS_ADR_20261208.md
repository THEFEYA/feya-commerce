# ADR F1b — order progress: production and shipping steps (2026-12-08)

**Status:** candidate; customer view live on the review build with sample orders; database install awaits owner "yes".

## Question and verified facts (read-only)
Where can a customer see that the piece is being made and where the parcel is? Facts: no shipment/tracking table exists
(`feya_commerce_delivery_workspace_*` is shipping-rate configuration, not fulfilment); the owner console "Оплата и заказы"
already lists paid orders with buyer/address for production; the approved public Shipping page (V13) tracks parcels through
17TRACK; carriers in shop data: Ukrposhta (primary), Nova Poshta, UPS; DHL named in delivery copy. 0 paid customer orders today.

## Decision
- Manual, owner-recorded steps; no carrier API, no paid service. Customer steps: **Confirmed** (verified payment) →
  **In production** → **Shipped** (carrier + tracking number) → **Delivered**. Paid never implies shipped (§7 acceptance).
- Storage: `feya_customer_v1.order_progress_events` — append-only (update/delete/truncate refused), RLS forced, no grants;
  idempotent per `request_id`; actor = authenticated owner email; tracking number normalised `^[A-Z0-9-]{4,40}$`;
  carrier from a fixed list. No FK into payment tables (eligibility checked by the writer: `paid`/`partially_refunded`
  `customer`/`test` orders only).
- Functions (definer, `search_path=''`, EXECUTE service_role only): `feya_order_progress_record_v1`,
  `feya_order_progress_latest_v1`; customer read `feya_customer_orders_read_v1` gains `progress` = latest step
  (stage, carrier, number, date) — never the actor or history.
- Owner UI: "Статус для клиента" block inside an expanded paid order in the owner console; route
  `/api/admin/order-progress` (flag `FEYA_ORDER_PROGRESS_ENABLED`, owner session, same-origin writes).
- Customer UI: four-step line under each order + "Track parcel" link built only from a valid number to the same 17TRACK
  page as the approved Shipping page; refunded orders show no steps.

## Not in this package (next, separate approval)
Shipping email to the customer (transactional, one per shipment), carrier API status sync, partial shipments, delivery
estimates, admin customer registry.

## Rollback
Flag off (owner controls vanish, routes 404). Database: `order_progress_suspend_candidate_v1.sql` revokes EXECUTE and
restores the F1a-2b customer read; every event is kept. No DROP.

## Tests
PGlite `tests/search-db/customer-order-progress.test.mjs` (closed install, append-only, idempotency, normalisation,
carrier rule, delivered keeps parcel, eligibility, customer sees latest without actor, suspension, ordering after F1a-2b,
atomic abort on unexpected default ACL); unit `tests/search/customerOrderProgress.test.ts`, progress parsing in
`customerAccountData.test.ts`.
