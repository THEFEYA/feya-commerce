# F1a — provider-side closed pilot guard (2026-12-07)
Status: implementation prepared; not deployed to Supabase, not enabled, not verified against a real provider.

The Next.js email allowlist alone cannot prevent callers of the independent provider's public Auth API from creating users. Prepare a private, default-deny Before User Created Postgres hook in the separate customer-auth project. The hook is not a customer RPC; only supabase_auth_admin can execute/read it. Never apply the bootstrap to the existing commerce project. No real addresses are committed.

Before enabling:
1. Confirm a separate empty project and cost/quota with owner; do not attach existing commerce Auth.
2. Disable anonymous, OAuth and phone signups; use email OTP with verified email and restricted delivery. Configure production-grade SMTP before any public release.
3. Apply pilot_signup_guard.sql and saved_looks_bootstrap.sql to the separate project only; add explicitly approved addresses in the private allowlist. Keep feya_customer_pilot outside exposed API schemas.
4. Register the Before User Created hook for feya_customer_pilot.before_user_created in Auth Hooks. Verify directly via provider that unapproved email signup is denied and approved addresses can complete OTP. Check hook permissions and zero unexpected users. Hook only restricts new creation, not existing sessions, identity changes or all abuse; restrict pilot accounts, test revocation, provider configuration, rate limits and data isolation.
5. Confirm deployment protection independently; set only branch-scoped FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED=true after collecting evidence. This flag is an operator attestation, not automatic detection. Keep FEYA_CUSTOMER_PREVIEW_ENABLED=false until all gates pass.
6. Verify two distinct users, saved looks isolation, logout, rejection of unknown identities and no changes to guest checkout, main production or catalog. Rollback: disable branch flag and revoke pilot sessions, not delete commerce data.

References: https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook ; https://supabase.com/docs/guides/auth/auth-smtp ; https://supabase.com/docs/guides/platform/billing-on-supabase .
