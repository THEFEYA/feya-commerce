# F1a customer account — isolated authentication pilot

Related issue #7. First slice only, no production activation. Reviewed on 2026-12-07 against 4e9705e53b9e324d1e3c14f84ac0bad301bb28be.

Decision: use the existing pinned Supabase JS/SSR SDK against a distinct dedicated managed Auth project. Better Auth was considered: it supports OTP but adds a dependency, database adapter/schema and mail/rate-limit maintenance. Do not expose the legacy commerce Auth role. The managed option reduces initial implementation surface. No new project has been provisioned and no price or billing commitment has been made. Real provider/SMTP tests are outstanding. References: https://supabase.com/docs/guides/auth/auth-smtp , https://supabase.com/docs/reference/javascript/auth-signinwithotp , https://better-auth.com/docs/plugins/email-otp .

The private review branch displays the Account design and existing local saved list. Only exact branch customer/f1-isolated-auth-20261207 on Vercel Preview may enable the session endpoint, and only with all server variables set:
- FEYA_CUSTOMER_PREVIEW_ENABLED=true
- FEYA_CUSTOMER_AUTH_URL (dedicated hosted project; cannot be the commerce project)
- FEYA_CUSTOMER_AUTH_PUBLISHABLE_KEY (publishable, never secret)
- FEYA_CUSTOMER_PREVIEW_EMAILS (small authorized pilot addresses)
- existing NEXT_PUBLIC_SUPABASE_URL remains the original commerce URL.

Use a separately provisioned/verified project, no production commerce data copy, configure custom SMTP, email confirmation, six-digit OTP email template, provider rate limits, secure redirects and no anonymous sign-in. Verify no admin privilege from the dedicated identity. No credentials in issue comments or client bundles. The endpoint sends no email without explicit pilot configuration. No new subscriptions automatically. Do not attach this branch to a public unprotected review environment with active auth.

Security: distinct cookie name, HttpOnly Secure SameSite=Strict, /api/customer path, same-origin POST and bounded request, remote getUser from isolated issuer, verified email and pilot allowlist, provider session logout. Never forward identity tokens to the commerce Data API. This is not a full security or session-lifetime certification; actual provider tests, cookie refresh/revocation, abuse controls and two-user negative tests are still required before public launch. No production enablement path is included.

Next: prove actual OTP for authorized two test users in an isolated environment, then add wishlist persistence with row ownership, then explicit verified order claims using existing receipt projections, then manual fulfillment tracking. Maintain guest checkout. No fictional order data, discounts, marketing, loyalty or BixGrow work.
