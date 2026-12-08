# F1a hosted preflight — evidence for the three gates without enabling login (2026-12-08)

## Problem (verified in code at 753085b6)
`sharedCustomerPreviewConfig` enables the customer routes only when `FEYA_CUSTOMER_SHARED_ENABLED`
and all three attestations (`..._SCHEMA_VERIFIED`, `..._PROTECTED_VERIFIED`, `..._MAIL_VERIFIED`) are `true`.
Real Gmail delivery and service-role Data API reachability from the hosted runtime therefore could not be
proved through the product path without setting an attestation that had not been earned. The runbook
(master handoff §11.4 step 2) requires a separate, minimal, operator-only proof instead.

## Decision
- `sharedPreviewPolicy.ts`: the exact deployment/credential checks moved unchanged into private
  `sharedPilotSettings`. `sharedCustomerPreviewConfig` behaviour is unchanged (still requires every enable
  and attestation flag). New `sharedPreflightConfig` requires only `FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED=true`
  plus the same exact protected preview, project, mode and complete server credentials.
- `app/api/customer/preflight` (server-only, private no-store/noindex JSON, no logging):
  - `GET` — read-only. (1) server role `HEAD` count on `next_auth.users` over the real Data API;
    (2) `feya_customer_v1` must still answer PGRST106 (not exposed) even to the server role;
    (3) `feya_customer_shared_saved_read_v1` with an absent subject must return `customer_required`
    (proves service EXECUTE and private-table read, writes nothing); (4) Gmail refresh-token exchange only,
    reporting `scope: exact|not_returned` and refusing any broader returned scope. Sends nothing.
  - `POST {"action":"send_test","email":<allowlisted>}` — exact Host + Origin + same-origin required.
    Reserves through the existing durable OTP quota RPC (60 s cooldown, 5/recipient/hour, 30/hour, 100/day),
    sends ONE fixed plain-text message *without any code*, subject `TheFEYA customer mail preflight <ref>`,
    then invalidates the reserved challenge (it never receives a token hash). Response: `ref` only.
- `sharedGmailDelivery.ts`: token exchange and MIME send extracted into `exchangeGmailSendToken` /
  `sendGmailPlainText`; the OTP message, endpoints, `redirect:error`, timeouts and scope refusal are unchanged.

## Rejected alternatives
- Setting an attestation to `true` "to test": forbidden — attestation is evidence, not a switch.
- GitHub Actions job with mail secrets: moves Gmail credentials into another store; rejected.
- Public or bypass-link endpoint: no; Vercel SSO stays the outer gate, no share/bypass link is created for it.
- Sending a real OTP to prove mail: would require enabling login first; rejected.

## Evidence rules
- Preflight `GET` all `ok` + `scope:exact` ⇒ `FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED=true` may be set.
- Anonymous request to the exact deployment URL is challenged by Vercel Authentication (owner private window)
  + project `ssoProtection: all_except_custom_domains` ⇒ `FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED=true`.
- Preflight `POST` returns `ref` AND the owner sees the message with the same `ref` in the approved inbox
  ⇒ `FEYA_CUSTOMER_SHARED_MAIL_VERIFIED=true`. Token exchange alone is not delivery.
- After the closed pilot is enabled, set `FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED=false` again.

## Tests
`tests/search/customerSharedPreflight.test.ts` (6): preflight flag never enables login and every attestation
is still required; exact deployment/credential gates; schema checks are read-only and distinguish
permission-denied/exposed-schema from success; token-only scope outcomes; allowlist-only recipient, shared
quota, no code in body, challenge always invalidated; server-only route, exact Origin for mutation, no
secrets or `console` in responses. Local: customer suites 18/18, `test:search` 1040/1040, `tsc --noEmit` 0,
`check:admin-boundary` PASS. ESLint crashes identically on unmodified files in this sandbox (config
circularity), lint is not part of CI.
