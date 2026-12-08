-- F1a-2 scoped emergency suspension. Preserves ALL rows; no DROP/CASCADE; payment tables untouched.
-- Disable FEYA_CUSTOMER_ACCOUNT_DATA_ENABLED and redeploy first. Re-enable only after explicit review.
begin;
set local lock_timeout='3s';
revoke execute on function public.feya_customer_profile_read_v1(text,text),public.feya_customer_profile_write_v1(text,text,text,text),
 public.feya_customer_order_claim_v1(text,text,text,text),public.feya_customer_orders_read_v1(text,text),
 public.feya_customer_privacy_export_v1(text,text),public.feya_customer_privacy_deletion_request_v1(text,text)
 from service_role;
commit;
