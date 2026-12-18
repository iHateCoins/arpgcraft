# The Last Artificer

You are the sole crafter supplying a town of adventurers. Inspect their gear, roll equipment and set your own prices.

## M7 prototype

With Node 24, run `npm ci`, then `npm run dev`. Run `npm test` for the headless simulation checks and `npm run build` for strict type checking and the static dist folder. Serve dist under any path.

Inspect the guild request, buy a starter base with one scroll, then exchange the second scroll for Awakening and tap Use. Deliver a qualifying roll or sell to the merchant. Save enough to pay the listing fee. Check the Exchange for orbs and secondhand gear. Purchases require a free forge slot for equipment. Open the item history to check remaining transfers.

This slice uses provisional gameplay values, 13 bases, one work slot, 500 generated buyers and a rotating order. Every five minutes expeditions earn coins, find supplies and grant XP to sufficiently equipped buyers. Reopening the game settles missed events. Saves are local to the browser origin and may change during alpha.

See [design](GAME_DESIGN.md), [crafting](CRAFTING.md), [economy](ECONOMY.md), [simulation](SIMULATION.md), [architecture](ARCHITECTURE.md), [decisions](DECISIONS.md) and [milestones](ROADMAP.md).

Only introductory bases are unlimited. For higher levels, look under Field finds. Reserve 5 more coins if you have no starting orb. Inspect the tier, side and numeric range after rolling. If you cannot afford another opening cycle and have no item or listings, the merchant supplies recovery scrolls, accounting for stored starter orbs.

The historical [week-four calibration](reference/COVERAGE.md) sets relative orb weights and fixed unit prices. The prototype does not fetch prices or expose hidden odds.

Use Adventurers to browse the roster by skill, support, level and equipped items. Open a profile for its socket colors and modifiers. Try listing a ring, then filter by Copper ring to see who equipped it. Characters begin with no enchanted equipment. Inspect Field finds after the first expedition for higher item levels. A purchase can close a guild order before you deliver. Only you can craft.

Run `node tools/balance.mjs` with Node 24.2+ for the five-seed [production and pause trials](SIMULATION.md#m7-production-and-pause-trials). Equipment art and orb marks live in src/art.ts. The forge seal responds to a successful orb use once, respects reduced motion and has no idle animation.

### M7.3 storefront

Enter an asking price to preview proceeds and profit after all fees. Compare up to three recent personal sales of that base and rarity. In Storefront, read shoppers' comments at the prices they saw. Change price charges another listing fee. Open Recent sales to see the buyer, equipment replaced and profit breakdown. Earlier saves retain their ledger, with detailed receipts starting at M7.3.
