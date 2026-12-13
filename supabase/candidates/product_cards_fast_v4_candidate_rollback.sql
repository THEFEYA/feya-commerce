-- Only after the app is confirmed to read V3 exclusively. No CASCADE.
-- Review / isolated test only; never remove existing collection snapshot objects.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '5s';
DROP VIEW IF EXISTS public.feya_storefront_product_cards_fast_v4_candidate RESTRICT;
COMMIT;
