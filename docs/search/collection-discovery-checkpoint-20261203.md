# Owner decision — 3 December 2026: collection discovery, not new Search Release

## Scope
Owner requested practical navigation repairs; no new designs or SEO collections now.
The current #312 approved visual release (0f6373c4a4de22218c11382b00fccc0374ce2994) is the exact parent. Production baseline a753ca1b6189d75d39b3a0bde4bd88092866928b. Preserve the approved design assets, CSS, templates, header/footer components, PDPs, Product Truth, prices, filters, payment and performance work. This separate navigation PR is stacked on #312, not a second visual rollout.

- Showgirl: direct existing owner collection from Events & Performance / Performance, Home and both hub presentations.
- Go-Go: direct approved visual discovery collection from the same existing entry points. Keep noindex/nofollow and existing shop canonical; never create a Search Release owner or sitemap entry from a navigation link.
- Stage & Performance already links to the correct owner; unchanged. Fashion / Drag Queen / Pole Dancer remain filters.
- Cyberpunk: direct existing curated owner from Style, Home and both style hub presentations. Broad style facet remains available in Shop.
- Rave Tops: next to Tops & Bras under Shop / Upper Body. Festival Skirts: next to Skirts under Shop / Lower Body. Men's Rave Outfits: Events & Performance / Festival.
- Directory: 17 existing owner destinations plus Go-Go visual discovery, grouped by piece/event/style. Reuse actual existing product images; counts are documented snapshot evidence, not live inventory. No new layout or generated artwork.
- Preview-only /site-review lists ten approved individual collection designs, eight pending owner refinements (Burning Man, Festival Skirts, Headpieces, Masks, Belts, Men's Rave, EDC, Carnival) and three future hub redesigns (Events & Performance, Style, All Collections). Links to actual current preview, with a separate comparison list of 17 already-existing production URLs; Go-Go is not claimed as previously published. No change to public hub styling.

## Demand / next collection policy
A standalone indexable owner requires a distinct commercial search intent, suitable assortment, meaningful unique selection/help, demand/seasonality, competition and overlap assessment, owner review and governed Search Release. Filters remain useful and must not automatically become owners. Visual-only collections can be public without changing search ownership.

Exact Google Ads US English source: commit a7f56bd1be0257c699f1d01cd5f2e2c9476d72f1 research/google-ads-20261124/us_metrics_24m.jsonl.
drag queen outfits and drag queen costumes share the same 24-month series. Nov24–Oct25 sum 39,700; Nov25–Oct26 sum 18,600 (approx -53.1%). Last Dec25 1300, Jan26 1600, Feb26 1600, Sep/Oct26 1900 each; not an observed strong winter peak. Last checked Drag Queen facet 7 items, Stage intersection 3. Keep filter; no separate owner on this evidence. gogo dancer outfits last 12m series 880 average reported by source, annual -46.5%; Go-Go design is approved but SEO HOLD. Robot and Warrior already appear in existing Stage/Cyberpunk/Festival/Shoulder selections; don't create another owner merely because a facet exists. Review commercial intent and real qualified assortment after existing visual work.

## Release gate
Exact-head CI, Vercel Preview and desktop/mobile visual/interaction check required before merging, per docs/SHOULDER_ARMOR_CHANGE_CONTROL.md. Do not claim production until main and thefeya.com verified. This patch changes links/directory content and tests only; no SEO activation, redirects, database or prices. Rollback: revert this scoped navigation commit.
