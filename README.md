# The Last Artificer

You are the sole crafter supplying a town of adventurers. Inspect their gear, roll equipment and set your own prices.

## M5 prototype

With Node 24, run `npm ci`, then `npm run dev`. Run `npm test` for the headless simulation checks and `npm run build` for strict type checking and the static dist folder. Serve dist under any path.

Buy a Cinder blade, exchange the second scroll for Awakening and tap Use. Deliver the magic blade for 22 coins. After adventurers find Sunfire, buy another starter base and spend 16 coins on that orb to craft a rare item. List it at your own price. Reclaim an unsold listing with an empty forge. The merchant offers immediate payment.

This slice uses provisional gameplay values, 13 bases, one work slot, 500 generated buyers and a rotating order. Every five minutes expeditions earn coins, find supplies and grant XP to sufficiently equipped buyers. Reopening the game settles missed events. Saves are local to the browser origin and may change during alpha.

See [design](GAME_DESIGN.md), [crafting](CRAFTING.md), [economy](ECONOMY.md), [simulation](SIMULATION.md), [architecture](ARCHITECTURE.md), [decisions](DECISIONS.md) and [milestones](ROADMAP.md).

Level 3 bases cost 11 coins and require a level 3 adventurer in town. Reserve 5 more coins if you have no starting orb. Inspect the tier, side and numeric range after rolling. If you cannot afford another opening cycle and have no item or listings, the merchant supplies recovery scrolls, accounting for stored starter orbs.

The historical [week-four calibration](reference/COVERAGE.md) is for future loot balancing. The prototype does not fetch prices or expose hidden odds.

Use Adventurers to browse the roster by skill, support, level and equipped items. Open a profile for its socket colors and modifiers. Try listing a ring, then filter by Copper ring to see who equipped it. Characters begin with no enchanted equipment. Inspect Field finds after the first expedition for higher item levels. NPC resale is planned for M6.
