# Economic calibration plan

Benchmark PoE1 softcore trade days 22–28, with launch as day one. Aim for 6–10 comparable leagues. Record sources, patch changes, quote direction and missing observations. Convert each price to chaos per unit. Take daily medians, weekly median per league, then median and quartiles across leagues. Exclude incompatible mechanics with documented reasons.

Start with relative weight = adjustment / price^k, k = 1. Normalize within eligible loot and control total drops separately. Prices already encode demand. Compare consumption, stockouts and achieved rates before adjusting. Preserve raw observations separately from overrides. The M1 snapshot below preserves only derived statistics.

NPCs earn coins and sell found orbs and ordinary bases. Limit offline hoarding through storage and diminishing income. Material purchase transfers coins. Crafting destroys materials. Merchant supply removes gold and vendor payouts create it. Track transfers separately from creation and destruction. Retain an affordable introductory supply.

Prices emerge through trades. The week-four target describes mature scarcity, independent of calendar age. Keep personal sales and costs available without recommending asking prices.

## M1 snapshot

The first reference includes Sanctum, Crucible, Ancestor, Affliction, Necropolis, Settlers, Mercenaries and Keepers. Use post-3.19 regular PoE1 softcore challenge leagues to keep the Divine and Exalted crafting roles comparable. Changes in currency exchange access, league rewards and quality material usage can still move prices. Review quartiles before tuning. Avoid mixing in events, Hardcore or permanent leagues.

The [manifest](reference/sources.json) pins third-party archive copies from Ysadore/PoE_EconomyAnalysis and DScraftPL/ssi with launch dates, revision URLs and SHA-256 hashes. The latter documents [poe.ninja data dumps](https://poe.ninja/poe1/data) as the source. These are mirrored observations, without independent confirmation against the original exports. No raw dumps ship with the game.

From the repository root on Node 24, run `node tools/download.mjs` and then `node tools/reference.mjs`. To reuse local CSVs, pass their directory as the second command's argument. Verify generated files with `git diff -- reference`.

Use calendar dates 21–27 days after launch inclusive. Keep positive High or Medium direct quotes where Pay is Chaos Orb. Reverse quotes can lose precision and encode a different side of the spread. Combine duplicates by daily median. Require five valid days per week and six eligible leagues for a weight. Interpolate quartiles at (n−1)p. See [coverage](reference/COVERAGE.md) for excluded dates and [reference weights](reference/weights.json) for medians, quartiles and reciprocal weights relative to chaos. These are scarcity proxies. Actual drop frequencies will depend on the eligible pool, stack sizes and tuning. Keep the prototype merchant independent until NPC material drops and consumption can be measured together.

## M5 supply

NPCs retain one normal base and a limited pack of 12 + floor(level / 3) orbs. A sale frees storage. Level gains clear up to two units of the first available orb type and let the next trip replace an outdated base. Each trip draws up to 1 + floor(level / 8) orbs from eligible M1 weights. Even stalled adventurers can supply their current band. No new enchanted items enter through expeditions.

Awakening, Echo and Flux retain merchant fallback. Sunfire, Ascension, Tempest, Eclipse, Crown and Prism require discoveries starting at levels 3, 5, 6, 8, 10 and 12 respectively. Fixed-price purchases transfer coins to the supplying adventurer. Field finds feature the highest available item level above the town base for each type. Prices, caps and unlocks remain provisional. Exchange order matching, resale of displaced gear by active owners and NPC contract funding remain M6 work.

## M6 pricing and trade

Use 250 coins per chaos equivalent so the historical 0.02 Transmutation median preserves the five-coin Awakening. Round positive prices to the nearest coin with a one-coin minimum. Reference medians are fixed. The Exchange retains 288 changed samples and displays the latest twelve per orb. Sample on expedition and manual purchases. The first three orbs have merchant fallback. No automatic orders.

Player storefronts begin at five slots and expand permanently to 150. Charge 1% rounded up on listing, with no refund. Collect 5% rounded down on completed storefront sales. Coin transfers between NPCs debit the buyer and credit the seller. Departed sellers' estate proceeds leave circulation. Listings expire after 24 hours for NPCs only. Bound gear has no sale value. The current player disposal action destroys it without salvage output.

The guild opens one five-minute request at a time. Select a real missing slot or a weak one on a full build. Test base, rarity, minimum affix and whole-character improvement including attribute legality. The human can deliver immediately. Requests close on replacement. Creation reserves no funds. Only successful delivery creates reward coins. Review high-tier crafting affordability, contract payouts, material shortages and listing costs during M7.
