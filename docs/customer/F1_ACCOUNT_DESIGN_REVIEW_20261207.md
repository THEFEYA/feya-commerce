# F1a Account design review — 2026-12-07

Owner requested the new customer interface match the modern, approved TheFEYA couture storefront, not a generic dashboard. Design is part of every feature acceptance gate, not a separate future cleanup. Continue issue #7 / PR #396, never merge without approval.

## Design decision
- Reference: existing home-couture CSS, About Studio and Size Guide, original existing approved About stage trio editorial artwork. No new generated imagery or dependencies. Champagne gold, warm graphite, Cormorant display, Manrope controls, editorial split hero, task navigation and dedicated saved-look area.
- Guest-first access, explicit test-only disabled state, OTP fields, verified profile, local and private saved lists, real support and size-guide links. No fictional orders, status, offers or membership. Existing APIs and isolation flags untouched. Preview-only header uses existing couture logo; production fallback unchanged.
- Scoped CSS module, image responsive sizes, keyboard-visible focus, 44px+ controls, reduced-motion support; no global styling changes. Visual acceptance requires real desktop/mobile screenshots (320/390/768/1440 widths), text contrast, focus/keyboard, no overflow, loading/error/guest/signed-in states, and owner review. Build READY is not visual or functional acceptance.

## Unchanged functional gates
- Separate Auth project, approved costs/allowlisted identities, branch-only configuration, protected preview and email delivery. Do not execute customer SQL in commerce. Real independent two-user OTP, session, row-ownership and cross-device proof before activation. Existing saved list import is explicit; direct signed-in PDP saving remains follow-up.
- Next: complete isolated proof, then verified order ownership/receipt projection and F1b manufacturing & tracking, preserve guest checkout. F2–F5, BixGrow and financial modeling deferred; 111 requirement register retained.
