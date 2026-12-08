-- F1a emergency access suspension (manual, scoped). DATA PRESERVED.
-- First disable preview flags and redeploy; remove next_auth from exposed schemas.
-- Execute this as the same migration owner only after confirming exact customer inventory.
begin;
set local lock_timeout='3s';
revoke execute on function public.feya_customer_shared_resolve_v1(text,text) from service_role;
revoke execute on function public.feya_customer_shared_saved_read_v1(text,text) from service_role;
revoke execute on function public.feya_customer_shared_saved_apply_v1(text,text,text,uuid[]) from service_role;
revoke execute on function public.feya_customer_otp_reserve_v1(text) from service_role;
revoke execute on function public.feya_customer_otp_store_v1(text,uuid,text,timestamptz) from service_role;
revoke execute on function public.feya_customer_otp_consume_v1(text,uuid,text) from service_role;
revoke execute on function public.feya_customer_otp_invalidate_v1(text,uuid) from service_role;
revoke usage on schema next_auth, feya_customer_v1 from service_role;
-- Do not delete users, sessions, challenges, identities or saved looks.
commit;
