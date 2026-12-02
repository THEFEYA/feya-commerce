# Shoulder Armor / storefront change control — owner instruction 2026-12-02

## Non-negotiable
- Start from the latest main and preserve concurrent Search Release work. No rollback to an older full branch, no global redesign, no data/schema/SEO release changes for a UI request.
- Treat approved hero artwork, hover pairs, editorial portraits, layout, typography, menu, product cards, catalog behavior and other pages as locked. Use exact original assets; never regenerate or replace them. The original masters are archived separately in the owner-approved Library.
- Use small, path-scoped changes on a preview branch. Inspect each changed hunk and verify protected blob hashes; update the freeze manifest only for explicitly authorized paths. Do not equate build success with visual approval.
- Before any production merge: compare latest main again, run existing build/CI and scope tests, and visually check desktop and mobile against the approved preview including header visibility at initial load and scroll, both hero and lower links, filter chips and Clear all, Back and direct query links, full looks, product titles/hover, sale/no-sale price overflow and FAQ. Record actual performance for click-to-results (cold/warm) and do not claim a measurement without it.
- Shoulder Armor must be an immutable collection subset with the Shoulder facet independently enforced; all filters including Gold, Silver, Futuristic, Glam, Warrior, Full Look and Clear all remain within this subset. Never express AND as two OR values in Piece.
- Keep upper and lower look links synchronized. Show exact preset values and a neutral View selection CTA. Preserve price source and use local wrapping only when a sale is present.
- The FAQ scope clarification is a runtime presentation addition to the already approved answer, not a DB or release mutation. Keep the immutable content pack historical; reconcile the clarification into a future governed content revision before removing the presentation helper.
- If live browser or CI verification is unavailable, state that explicitly and keep the work in preview.
