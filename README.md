# The Last Artificer

## M19.4 · Skills and supports

Inspect a recruit or tap the skill link in the workshop or during a fight. The skill card shows hit values, critical damage, expected direct DPS, range, secondary hits and ailments. Expand Damage and timing for scaling and caps. Each support shows its contribution with all other links held constant. Expand Compatible skills or Other compatible supports to plan future recruitment.

## M19.3 · Arcane Research

Start a fresh workshop. Knights wear plate, Battlemages wear chain, Rangers and Rogues wear leather, and Monks and Sorcerers wear cloth. The four armor slots follow the same rule. Weapons and offhands still depend on class. Belts, amulets and rings suit everyone. Item level determines crafting potential. The loot filter distinguishes usable and unusable gear.

Recruitment shows a diamond for the skill and circles for its supports. The journal keeps unique discoveries and leaves maker descriptions on the items themselves.

## M19.2 · Combat art

Six painted battlefields, class sprites and individual creatures now appear through the campaign. Combat art lives in `src/images/combat/`, with sprite assignments in `src/side.ts` and styling in `src/combat-art.css`.

## M19.1 · Artificer’s Journal

Open Journal in the header to read discoveries, track achievements, review workshop records or replay the prologue. New workshops see the skippable opening once. Recruit cards open a prisoner record. The campaign route holds field notes. Boss reports link to new findings.

M19.1 uses a separate local save and copies an earlier workshop on first launch at the same origin. When opening a different standalone file, export a backup from the old build and import it through the new menu. Known milestones receive credit as earlier records. Missing lifetime counts begin here. Keep backups before switching builds.

## M19 · Legacy and New Game+

Retire after The Crownless to preserve a build in the Hall and unlock the next difficulty. Choose Normal or any unlocked tier before hiring. Three New Game+ tiers add seeded regional hazards, boss attacks and bonus gold.

## M18.11 · Campaign balance

Later enemies hit harder. Bosses resist repeated Shield Bash staggers for four seconds. Two-handed fighters and Ward specialists scale with level. Repriced late tree upgrades and reduced additional glyph drops from Gorath onward. Rare equipment and dismantling odds are unchanged. See BALANCE.md for seeded trials.

## M18.10 · Combat effects

Flame Volley shows three flaming arrows per shot with impact flashes on struck enemies. Other projectiles, poison, burn, critical hits and incoming boss attacks have distinct cues.

## M18.9 · Boss preparation and last stands

Gear comparisons include direct DPS and defense changes. Boss previews flag low resistances. Death records preserve final equipment, largest life loss, boss health and purchases tracked from recruitment.

## M18.8 · Discovery and Reclamation

Invest in quantity, magic find, glyphs, regional finds and unique boss drops. Extraction and Twin Imprint improve dismantling. Unmodified drop and recovery rates stay unchanged.

## M18.7 · Equipment foundations

New finds from level 4 gain six grades and competing Vanguard, Watch, Scout and Seeker bases. The forge separates inherent properties, fixed implicits and rolled affixes. Existing saves keep their original equipment.

## M18.6 · Attack timing and character sheet

Fractional attack deadlines retain speed gains between ticks. Tempo multiplies final speed by 1.125. Open Offense & defense for direct DPS, ailments, defenses and excess ratings.

## M18.5 · Provisioning

The Last Artificer is a single-player crafting roguelite for phones. Choose a champion, forge their gear and send them through 60 zones. Every expedition lasts one life. The Artificer tree shapes future runs.

Open **Artificer tree → Kit** to preview the next run. Each champion starts with 4 Enchantment, 2 Enhancement and 2 Re-enchantment Glyphs. Spend gold while a champion is home to add starting glyphs for future runs. All supplies expire on death or confirmed retirement.

The production site comes from the root of the `gh-pages` branch. Run `npm ci`, `npm test` and `npm run build` on Node 24, then publish only the contents of `dist/` with a `.nojekyll` file. Run `node tools/standalone.mjs` after building for a single-file copy.

## M18.4 · Locked recruits and temporary equipment

After hiring a champion, open **Artificer tree → Recruits → Exclusions** in the workshop. Save your choices for the next group. The tree is read-only while choosing between the three recruits. Each group stays fixed across reloads.

Death or confirmed retirement clears worn gear, stash, overflow and unspent gold without salvage. Permanent upgrades, exclusion settings, loot rules and the Hall remain. The M18.4 save slot copies earlier progress on first launch. Active runs keep their equipment. Between-run backups start with empty storage and zero gold.

## M18.3 · Equipment and run gold

Gear shows every slot for your class. Tap a filled slot to inspect or craft. Tap an empty slot to see matching stash items or buy a Worn piece for the stash. Two-handed weapons use both hands. Rogues have two separate dagger slots.

Gold lasts until death or confirmed retirement. Spend it on permanent tree upgrades or supplies between zones. The final victory allows one last workshop visit. Existing saves keep their current balance until the run ends.

A Re-enchantment Glyph replaces all modifiers on a magic item with a prefix, a suffix or one of each. An Enhancement Glyph fills the missing side on a single-modifier magic item.

## M18.2.1 · Ranged combat

Each projectile has its own graphic, including overlapping shots from fast attacks. This visual fix shares the M18.2 save format and keeps combat timing and damage unchanged.

## M18.2 · Fang Pass and the Wolf Den

The Fang Alpha and Gorath attack in a repeating sequence of claw, pounce and fire breath. Each point of damage prevented by Guard, Fire Resistance, Ward, Dodge or stagger charges three damage for an automatic riposte. Survive the breath to release it. Gorath hits 25% harder at half life and below.

The fight highlights the next attack and tracks charged and delivered riposte damage. The gear comparison estimates the change in a typical opening cycle before Ward, Dodge and stagger. **Prepare for Gorath** shows both phases. Run `node tools/den.mjs 300` to compare zone deaths, first attempts, repeated attempts and fight durations.

### Learning the Borderlands

Look for the gold-edged prompt under the next destination on the Gear tab. Tap it to inspect a relevant piece, compare finds or review your build.

Death destroys all gear and the current haul. The recap shows how much life Gorath had left and what stayed at home. Purchase permanent upgrades while your champion is alive. Second support opens Reinforced lining, which scales with Maximum Life on gear. Honed edge scales with the class’s primary attributes. Both apply only to future hires.

Run `node tools/opening.mjs 300` to compare first attempts and repeated attempts with earned purchases. The simulation recruits the first candidate, scores gear for the next zone and sells spares. Human players can save spares, choose a different recruit or spend their gold differently.

### Road to the Crownless

Open **Campaign** below the destination to scout the 60 zones. Each region ends with one boss. Review the damage types and the boss mechanic before deploying. Each zone still needs a manual departure. On return, tap the item count to inspect larger deliveries.

| Region | Boss | Regional material |
| --- | --- | --- |
| Borderlands | Gorath | Cinder Salt |
| Forgotten Mines | The Iron Widow | Stormglass |
| Hollow Woods | Veyra the Pale | Pale Resin |
| Fallen Keep | The Hollow King | Royal Iron |
| Ashen Wastes | Mordren | Heartcoal |
| Shattered Citadel | The Crownless | Star Dust |

Each boss can drop a unique ring. Later finds unlock higher modifier tiers and require the displayed item level to equip. Use the loot filter as deliveries grow. After The Crownless, **Record victory and recruit again** records the final build in the Hall, clears inventory and lets you choose any unlocked tier for the next draft. Older victories unlock NG+1 and keep their original name-only entries.

### The Artificer tree

Open **Artificer tree** at recruitment or in the workshop. Choose a branch and tap any node to see its effect, prerequisite and fixed gold price. Confirming a purchase spends gold permanently. The tree survives death.

Recruitment unlocks up to five distinct supports. Aegis adds Ward, Mending restores life and Surety guarantees accuracy. Living champions keep their original links. During a run, open **Recruitment → Exclusions** to change unlocked filters. Leave at least three classes with complete builds.

The stash starts at 20 spaces and grows to 40 and 80 through Prosperity. Extra loot and older saves use overflow. Tap an overflow item to swap it with the oldest stash item or free a space to collect automatically. Spare starter gear can be discarded while the champion has a complete weapon set.

### Loot and the Lower Foundry

Open **Loot filter** under Gear or Stash. Add a Keep rule for a favorite base above a Sell rule for normal equipment. Preview checks your last successful haul or sample drops until you clear a zone. The first enabled match wins. Rules apply automatically to future successful returns only. Pause the filter or disable individual rules at any time. Uniques and unmatched items are kept.

Shop sends normal Worn gear straight to your stash. Select stored equipment to sell it or dismantle it for a chance at one whole glyph. Starter kits yield neither. Use Cinder Salt from the Borderlands or Stormglass from the Mines to reroll all modifiers on eligible magic items. Each material favors certain rolls without guaranteeing them.

After Ember Shaft, the Lower Foundry awaits. Review Guard and fire and lightning resistances before deploying.

After Gorath, equip your champion for a first encounter in the Forgotten Mines. Fire, lightning and cold bypass armour. Expand Resistances at the workshop, check the incoming damage types before deploying and open Last battle to see what got through. Ward absorbs damage before life and replenishes between zones. Damage over time, secondary hits, dodges, healing and interrupted attacks appear in the combat breakdown.

M19 shares the M18.6–M18.11 browser save. On first launch at the same origin it can copy an existing M14–M18.5 save. Otherwise use the menu to import an M14–M19 JSON backup. Preview progress moves to the corresponding zone and level. A Lower Foundry clear starts at Tarnished Rails. Imported M18.1 battles finish under the previous tuning. M14 fights in progress carry over the surviving champion, enemy health, previous haul and progress into the pack system.

Tap a recruit to see required weapons, skill behavior and the effect of each support. Tap the linked names beside the information symbol at home or in battle to compare the current build with the same gear without each support in turn. Combat pauses while the details are open. Expand Details at the forge to see the same comparison for equipped gear. M14 saves and backups still work.

Your workshop survives. Each champion has one life. Pick one of three recruits, tap an equipped item under Gear and use an Enchantment Glyph. Each champion starts with the required Worn weapons and offhand. You can craft in place. Stash items let you compare equipment before swapping.

Deploy when ready. The fight plays automatically and pauses when hidden or in the menu. A clear banks your loot and raises your level. Spend as long as you like preparing for the next zone. A death destroys worn and stored gear and the current haul. Unspent gold is lost. Supplies reset to the starting kit. The Hall and permanent tree upgrades survive.

The menu can export a backup before a full reset. Reset clears the entire current workshop, including its history. Keep one active tab per save. Browser storage can be cleared or isolated by origin or file path.

With Node 24, run `npm ci` and `npm run dev`. Run `npm test` for engine checks, `npm run build` to type-check and build, then `node tools/standalone.mjs` for a self-contained HTML copy. Run `node tools/borderlands.mjs` to compare starter gear, equipping loot and crafting across 300 seeded runs per strategy.

See [the design](M14.md) and [roadmap](ROADMAP.md). Run `node tools/campaign.mjs 120` to compare single enchantments, further crafting and full tree investment across the campaign. All three policies evaluate upgrades against the next zone and sell surplus items. See [seeded trials](BALANCE.md) for progression tests.

## Archived marketplace prototype · M13.1

The following instructions apply only to the [M13.1 snapshot](https://github.com/iHateCoins/arpgcraft/tree/85ec5457939c568a9fa44f81a5ef3759b1b25310).

The Forge shows how many coins each glyph adds to your investment. Hold a glyph for details. Previously purchased stock is used first at its original cost. Applying a glyph consumes inventory without charging you again.

Weapons and offhands are class-specific. All classes can wear any body armor at the required level. Select a class in Town Stock or Field Finds to see its percentages, or inspect a piece for the complete breakdown.

Choose a class in Town Stock or Field Finds to see its weapon setup, attributes, defenses and compatible bases. Try Ranger for a bow, quiver and jerkin. In Adventurers, combine the Class and Status filters to find recovering buyers. Inspect a profile to see the effects of equipment. See [class rules](DECISIONS.md#m12-adventurer-classes) for all six loadouts.

Open World Map in the workshop to see the current objective. Equip adventurers through contracts or storefront sales. Help them pass the Wolf Den and defeat Gorath with complementary weapons, life and fire resistance. Check a region’s Adventurers list and filter by Recovering to see individual retry goals. Each victory raises the winners’ field supply potential. The first victory and most recent battle record the gear worn, with ✦ marking new player crafts.

M10.1 saves keep existing levels and gear. Each adventurer begins the new campaign in the Borderlands. Use Menu → Export backup before switching browser or origin, then import it from the same menu.

With Node 24, run `npm ci`, then `npm run dev`. Run `npm test` for the headless simulation checks and `npm run build` for strict type checking and the static dist folder. Serve dist under any path.

Open Town Stock and buy a Worn base with one scroll. Tap Browse Stash, open Currency and buy an Enchantment Glyph with your second scroll. Switch back to Equipment, select the base and tap To Forge. Tap the colored glyph to craft. Hold for details. Deliver a qualifying roll or sell to the merchant. Save enough to pay the listing fee.

Town Stock, Field Finds and secondhand purchases go to the active equipment tab or the first tab with room. The shop stays open. Buy glyphs individually or in bulk through Stash → Currency or Market → Exchange. The forge only shows compatible glyphs. Gray means out of stock. Selling, listing or storing an item leaves an empty anvil. Tap Browse Stash to choose the next item.

Read the gold diamond on the forge scale for the current estimated median before fees. A blank base starts at zero. Perfect roll shows the highest theoretical median for this base at its item level. Ask less for a quicker sale or try a higher price if you can wait. The listing and repricing dialogs show the same guide.

Use Stash at the forge to put an item away. Tap the chest in the workshop to retrieve or swap it. Tap the selected item for details. The + button manages tabs. Currency takes no equipment space.

This slice uses provisional gameplay values, 32 bases, one work slot, 500 generated buyers and a rotating order. Every five minutes expeditions earn coins, find supplies and grant XP to sufficiently equipped buyers. Reopening the game settles missed events. Saves are local to the browser origin and may change during alpha.

See [design](GAME_DESIGN.md), [crafting](CRAFTING.md), [economy](ECONOMY.md), [simulation](SIMULATION.md), [architecture](ARCHITECTURE.md), [decisions](DECISIONS.md) and [milestones](ROADMAP.md).

Only introductory bases are unlimited. Look under Field Finds for bases above item level 1. Filter by base or sort by lowest price. Each row groups identical offers and names the adventurer who receives the coins. Reserve 5 more coins if you have no starting glyph. Inspect the tier, side and numeric range after rolling. If you cannot afford another opening cycle and have no usable gear in the forge, stash or listings, the merchant supplies recovery scrolls, accounting for stored starter glyphs.

The historical [week-four calibration](reference/COVERAGE.md) sets relative glyph weights. Unit prices follow the [crafting balance tests](ECONOMY.md). The prototype does not fetch prices or expose hidden odds.

Use Adventurers to browse the roster by skill, support, level and equipped items. Open a profile for its socket colors and modifiers. Try listing a Worn Ring, then filter by Worn Ring to see who equipped it. Characters begin with no enchanted equipment. Inspect Field Finds after the first expedition for higher item levels. A purchase can close a guild order before you deliver. Only you can craft.

Run `node tools/balance.mjs` with Node 24.2+ for the five-seed [production and pause trials](SIMULATION.md#m7-production-and-pause-trials). The artwork lives in src/images with sprite positions in src/art.ts. The anvil responds to a successful glyph use once, respects reduced motion and has no idle animation.

### M7.3 storefront

Enter an asking price to preview proceeds and profit after all fees. Compare up to three recent personal sales of that base and rarity. In Storefront, read shoppers' comments at the prices they saw. Change price charges another listing fee. Open Recent sales to see the buyer, equipment replaced and profit breakdown. Earlier saves retain their ledger, with detailed receipts starting at M7.3.

### Saves and recovery

M8 uses IndexedDB. When first launched in the same browser profile and origin, it migrates an accessible M7.3 save automatically. Different downloaded file paths may have isolated storage. Use a consistent hosted URL when possible.

- Menu → Export backup downloads your current town and history as JSON. Keep a copy outside the browser.
- Import backup asks before replacing your town. Restore checkpoint can reverse the import until the next checkpoint.
- The game keeps one local checkpoint at startup of a new town and refreshes it on the next save after 15 minutes. A confirmed reset clears the previous town and its checkpoint.
- If you see Unsaved, export before leaving. A stale tab cannot overwrite a newer save. Reload the stale tab to resume from the saved copy.

Browser storage remains finite and can be cleared. A checkpoint shares the same browser storage as the town.
