# Population design

Start everyone at levels 1–5. Test 500 characters before fixing scale. Assign build, primary skills and compatible supports. Each independent linked socket group has colors, exactly one active skill and only supports in remaining sockets.

Compare the full character before and after each purchase. Check level and attribute eligibility, skill scaling, damage, survival, sustain and other gear requirements. Buy only affordable improvements. A wasted modifier occupies useful space. Reward complementary rolls through actual build performance.

A fully magic level 3 set can still stall. Exceptional low gear can carry several extra levels. Target dozens of full set equivalents over a lifetime without mandatory replacement counts. Equipment enables XP. Purchases never grant levels. Model simpler farming when stuck. With crafting stopped, trade redistributes gear until progression plateaus.

Resell displaced gear. Allow early quitting and retirement after time at maximum level. Replace exits immediately at level 1. Test 75% item destruction, 15% liquidation and 10% suitable lower-level gifts. Remove remaining personal currency. Limit turnover during prolonged stagnation. Contracts should reserve funds and prevent double acquisition.

## M4 implementation

The seeded roster contains 500 level 1–5 adventurers. Each has one independent two-to-four socket group with an active skill followed by distinct compatible supports. Color follows the socketed skill. Six primary skills determine weapon eligibility. Drive scales Strength, Keen scales Critical Strike Rating, Tempo scales Attack and Cast Speed, Depth scales Maximum Mana, Cinders scales Fire Damage and Bulwark scales Armour.

A buyer can equip a weapon, shield, helm, body piece, gloves, boots, belt, amulet and two rings. Untouched weapon and shield slots have baseline power. Compare a candidate against the entire loadout, including capped sustain, multiplicative damage and attribute dependencies. A higher base requires five points of its governing attribute from other sources. Never use its own roll to meet its requirement. Try both substitutions for a full pair of rings.

Every 15 seconds a group of 25 considers affordable upgrades, prioritizing improvement per coin. Each buyer can purchase once per visit. A full rotation takes five minutes. Store displaced pieces with their owner's name until M6 resale. Stop processing idle cycles only while stats and wallets are static.

Profiles show colored links and equipment. Level, skill and support filters apply to the individual. Base, modifier and rarity must match the same equipped item. No private evaluations or wallets appear. The six skill sets and coefficients are provisional. Gear progression, independent income and turnover are still M5 work.

## M5 expeditions

Every five minutes, each buyer earns diminishing income up to a target of 40 + 10 × level. Sales can take a wallet above that target. Compare the equipped build with the same character in ordinary gear. Readiness combines offensive and defensive gains geometrically with a capped contribution from sustain. The threshold rises with level. Only ready characters gain XP. One expedition grants at most one level. Gear stays equipped. The displayed states are Farming, Advancing and Veteran.

As provisional tuning, a level gain below 100 carries a 1% chance of quitting. At 100, veterans shop for another day before retirement. An exit removes wallet and raw finds, processes both equipped and displaced crafted items, then creates a new level-one character. Each crafted item independently has a 75% destruction chance, a 15% estate sale chance and a 10% gift chance. Gifts must improve an eligible lower character, otherwise they join the estate sale. The sale expires after 24 hours and its proceeds leave circulation.

### Controlled supply experiment

Run `node tools/plateau.mjs`. Give the same 500-character seed a single batch of rare items on town bases priced at two coins. No restocking. Day 1, 7 and 30 produced identical levels within each scenario.

| Initial items | Mean level | Highest level | Level gains | Quits |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 3.018 | 5 | 0 | 0 |
| 500 | 5.204 | 16 | 1137 | 13 |
| 1000 | 8.658 | 17 | 2953 | 24 |

This measures the equipment ceiling under generous supply. Prices, production effort, time to cap and lifetime equipment turnover need separate M7 trials. In particular, measure whether the best items can carry builds too far and whether high-level characters discover enough rare currency before their packs fill. Retirement and endgame tests use constructed gear.

## M6 independent loot

These rules supersede the original player-only enchanted equipment supply assumption. NPCs cannot craft. Discovery uses eligible bases at the current level with no skill or equipment filter. Normal finds supply bases. Evaluate rolled equipment as a free upgrade only after creation. Self-equipping uses no transfer. Displaced equipment can be destroyed, offered or gifted. Bound items always leave circulation upon replacement.

The initial 89% normal experiment yielded 908 direct upgrades from 10,193 drops across seeds 1–5. The provisional distribution is now 98.9% normal, 1% magic, 0.09% rare and 0.01% unique. Emberfall is an initial fixed-affix unique template. Each seed starts with 500 low-level adventurers and no crafted supply. Run `node tools/acquisition.mjs` to reproduce the new day-one result of 88 direct upgrades out of 9,091 equipment discoveries and five NPC purchases. The earlier M5 table is historical. M7 needs longer trials with actual production, purchases and realistic prices.

Expeditions draw gear while filling a pack or replacing a missing or outdated base. Adventure storage limits still constrain discovery. Stalled characters visit the storefront every rotation, advancing characters every other rotation. A rotating minority also inspects secondary offers. Rank all affordable eligible offers seen on a visit by improvement per coin.

## M7 production and pause trials

Run `node tools/balance.mjs` on Node 24.2+ for seeds 1–5. Each town starts with 500 adventurers and two player scrolls. Active shops make up to five items every ten minutes for twelve batches per day. They withdraw and vendor leftovers before restocking and clear the last batch after overnight settlement. Every purchase, craft, listing and withdrawal uses the game actions. Scripted prices are experimental controls. No contracts, expansion, injected capital or access to private buyer valuations.

The generalist cycles through all ten town bases. The specialist only makes Cinder blades. Both use Awakening and ask 16 coins. The Sunfire shop starts as a generalist and buys Sunfire when available with enough left for the fee. Its rare asking price is 40 plus one per item level above one. The field shop follows that policy and switches to the highest available discovery of the same type whenever it has 60 coins before purchase.

Five-seed means after seven days, with 30 days off and one additional production day. Levels count cumulative level gains across the town, including characters who later left. Sales exclude the merchant. Coins include merchant proceeds and deduct purchases, fees and tax. Peak is the mean of the highest character level per town at the end of the pause.

| Shop | Crafted | Store sales | Coins | Levels gained | Peak | Gains during pause | Gains on restart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Idle | 0 | 0 | 0 | 3.4 | 5.4 | 0 | — |
| Generalist | 406.4 | 389.4 | 1969.4 | 62.8 | 6.2 | 0 | 12.8 |
| Blade specialist | 403.2 | 263.4 | 1520.6 | 36.6 | 5.6 | 0 | 2.8 |
| Town Sunfire | 384 | 369.2 | 2417.8 | 607.6 | 14.8 | 0 | 109 |
| Field finds | 382.4 | 373.6 | 2133.2 | 825 | 27 | 0 | 149 |

Before tuning, level-one Sunfire production yielded peaks of 40–54. Combat multipliers let early gear carry a few characters too far. Readiness now caps effective power at 2 plus 0.55 times total rolled values and base power above starter quality. Required power is 1.5 times level plus 0.15 times level squared. Build performance still gates advancement. Raising the printed item level alone has no effect. Move the shopping queue by 37 positions every two circuits so regular batches reach different buyers. The final town Sunfire peaks were 14–15, versus 24–29 with field finds. Day-one acquisition now gives 91 direct upgrades from 9,092 discoveries and five NPC purchases in the same seeds.

These are early-game tuning experiments. The field shop ends with less cash than town Sunfire despite more progression. The blade shop can exhaust local upgrades. One specialist seed had zero gains on restart. Sunfire supply averaged 313.8 remaining in the town Sunfire trial. These runs do not establish sustained supply of late currencies, time to retirement or full equipment replacements per lifetime. Pack limits and overnight settlement contribute to the flat pause. No rescue demand or automatic repricing was added.

## M11 world progression checks

In a one-day simulation without the Artificer, seeds 1 through 20 all remained in the Borderlands. Early trials had allowed a lone lucky item to carry a boss fight, so fighters with just one equipped piece now contribute 68% of their usual strength against bosses. This is provisional.

For seed 1, the two-day field strategy in tools/balance.mjs made 82 items, sold 70 and gained 105 levels across the town. Cumulative gains reached 109 after seven days away and stayed at 109 through day 30 of the pause. Resuming production added 125 levels in the following day. This is a regression scenario, not a forecast of ordinary playtime. The six-region test uses prepared high rolls to check reachability. Late-game play speed still needs human testing.
