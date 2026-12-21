# Design decisions

**M14 onward** — [The roguelite design](M14.md) supersedes the marketplace rules below. The original decisions remain here for M13.1 maintenance.

## Save policy during development

Development builds may invalidate any earlier save or backup. Do not spend development time on backward compatibility, migrations or carrying progress between versions. Historical migration notes describe previous releases only. Saving and loading within a build still matter.

## M19.3 · Arcane Research

Strict armor fit covers head, body, hands and feet. Knight wears plate, Battlemage chain, Sorcerer and Monk cloth, Rogue and Ranger leather. Keep hand restrictions and universal accessories. Remove partial effectiveness, attribute checks and equip levels from expeditions. Preserve crafting levels and the existing 80% class-filtered draw plus 20% unrestricted draw. Recruitment uses skill-specific support pools. Diamonds indicate skills and circles indicate supports. Color belongs to combat effects.

Keep ordinary base and maker discoveries out of the journal. Write in the Artificer’s voice with concrete observations and varied sentence lengths. Avoid stock dramatic endings and bookkeeping language.

## M19.1 · The Artificer’s Journal

The Artificer volunteered for a fabricated conviction to study Attunement and earn an Imperial appointment. Equipment and glyphs bind to their finder. Death severs the bond and leaves gold in the field. Retiring champions take their possessions. The Artificer retains knowledge. The Citadel revelation opens research into living inscriptions. The fate of the ancient civilization and the Empire’s full intentions remain unresolved.

The journal combines achievements and narrative. Discoveries have no economic or combat rewards. Resolve kills at fight settlement, including fatal fights. Count finds only on safe return, before filtering. Include automated salvage and keep item rerolls specific to a single piece. Store identifiers and counts independently of the inventory, supply timestamps from the interface, and preserve read status in backups. Dossiers derive from draft, name and skill without consuming random draws. Use the three existing NG+ tiers for additional observations. No change to difficulty, drop rates or crafting availability.

## M18.6 · Attack timing and character sheet

Fractional attack deadlines retain speed gains between ticks. Tempo multiplies final speed by 1.125. Open Offense & defense for direct DPS, ailments, defenses and excess ratings.

## M18.7 · Equipment foundations

New finds from level 4 gain six grades and competing Vanguard, Watch, Scout and Seeker bases. The forge separates inherent properties, fixed implicits and rolled affixes. Existing saves keep their original equipment.

## M18.8 · Discovery and Reclamation

Invest in quantity, magic find, glyphs, regional finds and unique boss drops. Extraction and Twin Imprint improve dismantling. Unmodified drop and recovery rates stay unchanged.

## M18.9 · Boss preparation and last stands

Gear comparisons include direct DPS and defense changes. Boss previews flag low resistances. Death records preserve final equipment, largest life loss, boss health and purchases tracked from recruitment.

## M18.10 · Combat effects

Flame Volley shows three flaming arrows per shot with impact flashes on struck enemies. Other projectiles, poison, burn, critical hits and incoming boss attacks have distinct cues.

## M18.11 · Campaign balance

Later enemies hit harder. Bosses resist repeated Shield Bash staggers for four seconds. Two-handed fighters and Ward specialists scale with level. Repriced late tree upgrades and reduced additional glyph drops from Gorath onward. Rare equipment and dismantling odds are unchanged. See BALANCE.md for seeded trials.

## M19 · Legacy and New Game+

Retire after The Crownless to preserve a build in the Hall and unlock the next difficulty. Choose Normal or any unlocked tier before hiring. Three New Game+ tiers add seeded regional hazards, boss attacks and bonus gold.

## M18.5 · Provisioning

Reset all inventory on death and retirement. Replace glyphs with the baseline 4/2/2 plus purchased ranks and zero regional materials. Apply the same rule to between-run backups. Active runs retain their current supplies. Each of the seven upgrades grants one glyph per rank for future runs only. The rank caps are 5/3/5/2/2/1/1 in glyph order. Gold prices are playtest values. Prismatic, Nullification and regional supplies remain expedition rewards. Specializations are deferred.

## M18.4 · Run boundaries

- While a champion is in the workshop, allow exclusion edits for future recruits. Keep the current hero and random state unchanged. Generate offers only at initialization and run end. Lock purchases and edits until a recruit is hired.
- Death and confirmed retirement clear all equipment, overflow, gold and the previous haul preview. Never auto-salvage. Keep banked glyphs and regional materials, permanent upgrades, filters, exclusion choices and records. Apply the same inventory rules when opening an older save between runs. Preserve active inventories.

## M18.3 · Gear, gold and magic

- Clear all unspent gold when the adventurer dies or the player confirms retirement. A final victory alone leaves time to invest. Existing balances carry into the update. Track lost workshop gold separately from the fatal haul.
- The Gear grid follows class hand requirements, with two distinct rings, separate daggers for Rogues and one combined weapon space for two-handed builds. Empty slots lead to matching gear. All purchases still go to the stash.
- Magic re-enchantment replaces every roll with a prefix, a suffix or one of each. Prototype tuning gives each layout equal probability and keeps existing family weights within each side. Initial enchantment still gives one modifier.

## M18.2 · Distributing early difficulty

- Keep the opening two zones. Raise pressure from Red Pasture onward. The Fang Alpha replaces the last Bloodfang pack. Gorath has 3,900 life, down from 6,300, with a stronger fire breath and a 25% damage increase in phase two. Guard remains fully effective. Both encounters automatically return three times the damage prevented over each complete cycle. The hero must survive the breath.
- With 300 matched seeds and the same extensive crafting policy, Den arrivals fell from 273 to 153. First wins rose from five to 15. Median fight times fell from 45.2 to 18 seconds for wins and 22 to 12 seconds for losses. The win samples are small. Across six attempts with earned Recruitment purchases, 258 workshops cleared, compared with 259 previously.
- Single-enchantment runs reached the Den only five times in 300 starts. Watch for players struggling to learn the second modifier before Charcoal Ford. Simulations use the first recruit, sell spares and do not directly optimize for the new counterattack.

## M18.1 · First attempts

- Keep fresh victories possible. Neither the number of deaths nor attempt number modifies combat. Gorath tests physical mitigation, Fire Resistance and burst survival. The last Borderlands encounters lead into his attack types. Advanced glyphs appear less often before the Den. Regional bosses also gain health and damage.
- Second support opens two optional gold purchases for future hires. Reinforced lining rewards Maximum Life on equipment. Honed edge rewards primary attributes. Purchases never alter the current champion. Current saves use a separate browser key and copy accessible M18 progress.
- With 300 identical starting seeds per strategy, a single enchantment per normal piece yielded 69 Den arrivals and no wins. More extensive crafting yielded 273 arrivals, five first-attempt Gorath wins and four campaign wins. Buying Recruitment upgrades between attempts gave 117 cumulative Gorath wins by attempt three, 185 by four and 259 by six. These are simulated policies, not player forecasts. All six classes cleared with a fully unlocked tree. The class gap and low attrition after Gorath on exceptional first runs remain open.

## M18 · Campaign tuning

- Six regions of ten zones. Preview destinations 0–5 migrate to 0, 1, 9, 10, 11 and 12. Adjust the living champion’s level accordingly and preserve prior Foundry returns separately from victories.
- Each boss has a distinct attack or recovery mechanic and a 5% chance to drop its ring. Each region supplies a local reroll material. Higher item levels open the existing modifier tiers and set equip requirements.
- Recovery from Resolve has diminishing returns. Two-handed training adds damage as the champion levels. Item counts, combat duration and relative class strength remain playtest targets.
- In 120 deterministic scenarios per policy, two single-enchantment runs, 66 extensively crafted runs and 102 fully upgraded crafted runs reached victory. All policies choose gear using a heuristic and sell spare equipment. The per-zone averages for the latter two sum to roughly 41 and 33 minutes of combat. This is below the proposed 95–129 minutes. Measure actual workshop time before extending fights.
- Recording victory stores the name. M18.4 clears equipment on retirement. Full legacy records and difficulty selection remain M19 work.

## M17 · Preview tuning

- Permanent gold purchases persist across runs. The five branches and 27 nodes are defined in src/tree.ts. Test costs and effects are adjustable. As of M18.4, recruitment purchases apply to future offers. Once hired, a champion keeps all links for life.
- Each skill has its original three choices plus three universal supports after the second link unlock. Allow two exclusion slots per category and require three classes with sufficient compatible supports. Keep generated offers fixed.
- Storage grows from 20 to 40 to 80. Overflow protects rewards and imported gear. Spare starters can be discarded without compensation when fully armed.
- Until the campaign expands, allow a confirmed exit after Lower Foundry. Return equipment, record the name and restart recruitment. M19 retirement and difficulty progression remain separate.

## Marketplace archive

- The Last Artificer is the sole owner and manufacturer. Secondary trade circulates earlier work.
- Independent skill sockets keep replacing equipment manageable.
- Itemized random crafting lets progression unlock materials without bench recipes.
- Observation, storefront listings and contracts replace direct gifting and negotiation by the human player.
- Market research comes from inspecting actual equipment. The forge shows an aggregate median estimate. Keep modifier odds hidden.
- Exceptional gear can outlast its usual level band. Continued production drives the world.
- Week-four softcore trade prices guide scarcity. Numerical examples, clocks, buyer counts and coefficients remain tuning experiments.

## M6 trade review

- NPCs can discover every rarity. Only the player can craft or alter an existing item. NPCs cannot use orbs on gear under any circumstances.
- Town creation and discovery start at two transfers. All sales to another owner, gifts and contract deliveries consume one. A final owner may use the item indefinitely. Replacing a bound item destroys it. Warn a human buyer before binding. Listing, withdrawal and crafting never reset or consume the counter.
- Both sides can buy secondhand gear. NPC trades are infrequent paid exchanges. Use desirability for ordinary disposal and the established 75/15/10 probabilities on departure. Expire unsold NPC listings at a fixed age.
- Player listings persist until withdrawal or sale. Charge a listing fee and sales tax. Offer permanent capacity purchases.
- Buyers choose the largest eligible improvement per coin and shop more often when stalled. Contracts come from a real equipment deficiency and require an equippable improvement. The guild creates the reward on delivery. Do not reserve the slot or NPC coins. Cancel on slot acquisition. Any matching item qualifies immediately.
- Use manual purchases and fixed game prices. The reference dataset guides discovery weights. Keep introductory supplies available. Higher bases require NPC discoveries. Allow market consequences, preserving bankruptcy recovery.
- Expose personal sales, expenditure, transfer and craft records, views, watchlists, currency price and supply history, levels, skills and gear use. Keep exact demand, wallets and individual valuations hidden.

## Equipment language

Use familiar RPG stat names and actual units for every player-facing modifier, including contract thresholds, filters, tier ranges and history. Keep the existing save keys stable. Each stored speed point represents 5% increased attack and cast speed before support bonuses. Critical Strike Rating contributes to average damage and does not represent a literal chance to crit.

## Storefront feedback

Before listing, show personal costs and up to three of the player's actual storefront sales of the same base and rarity, with their rolls. Let the player choose the asking price using the M9.1 appraisal. Show the profit or loss at the player's own asking price, counting the coin equivalent of consumed supplies, all listing fees and sale tax.

Sample comments from real visits only. A shopper who would buy given sufficient funds may watch. Someone who would decline even with sufficient funds can distinguish price from lack of improvement. Incompatible weapon users and underlevel shoppers stay silent. Comments quote the observed price. Sampling uses item identity and shopper name independently of the crafting and expedition random streams.

A price edit costs the same nonrefundable fee as a fresh listing. It keeps item history, listing age and recent comments, and starts fresh view and watch counts. Withdrawal never refunds earlier fees. Only completed sales incur sales tax. The initial tuning keeps five comments per listing, spaces them at least 45 seconds apart and samples about one in forty first visits before eligibility checks.

## M9 workshop and storage

- The workshop opens the forge, market, guild contracts, stash and adventurer directory. Orbs act directly on the forge item.
- Each stash tab holds twenty items in a four-column grid. Currency is separate. Reorganizing or swapping player gear preserves ownership, history and transfers. Locks prevent crafting, sale, delivery and destruction.
- Prototype tuning sets the next tab price at 250 coins per existing equipment tab. Stored gear counts toward bankruptcy recovery. Reserve the last starting scroll for Awakening when the blank base is in storage.

## M9.1 forge appraisal

The gold marker shows the rounded median of affordable whole-coin offers from adventurers who could equip the item and benefit from it. Blank gear and rolls with no paying buyers show zero. Bound items have no scale. Pricing remains manual.

The right edge compares every legal combination of three prefixes and three suffixes at their highest available tier and value for this base and item level, regardless of current rarity. Take the largest median across those combinations. For this theoretical comparison assume sufficient funds and level, retaining builds, equipment and spending preferences. A niche roll can attract a different audience and exceed that benchmark. In that case pin the marker at the right edge and keep the actual estimate visible.

## M9.2 base supply

Town Stock carries the ten Worn bases at item level 1. Worn is the presentation of the starter tier. Preserve underlying base keys and past records for save compatibility. The guild accepts the corresponding field base under the same contract conditions.

Higher-level blank bases come exclusively from adventurer discoveries in Field Finds. Group offers by base and item level, pay the named seller and use one transfer. Forge, Town Stock and Field Finds each open directly from the workshop. Market contains Storefront and Exchange. The Exchange still handles orbs and secondhand equipment.

## M10.1 inventory-driven crafting

Equipment purchases go to the selected stash tab, falling back to the first tab with room. Show capacity and purchase feedback without leaving the shop. Full equipment storage blocks purchases of gear only. Secondhand purchases follow the same rule, including binding on the last transfer.

Currency is separate. Allow manual quantity selection from the Exchange and Currency tab. Check the whole order before spending, pay each supplying adventurer for their units and use merchant fallback for introductory orbs. The opening scrolls can buy the base and Awakening in either order.

The forge shows compatible orbs in color when owned and grayscale when depleted. Tap to spend one owned orb, hold for details. No purchases on the forge screen. After selling, listing or storing, the player explicitly browses the stash to select another piece.

## M11 world progression

- All adventurers earn their own passage. World victories are permanent, and earlier bosses remain available. Each queue preserves arrival order with first clears ahead of repeat attempts. All eligible adventurers participate up to party capacity.
- Each boss has a separate shared cooldown of 24 world hours, including time away. Every winner independently rolls 5% for its account-bound unique. A better copy can replace an existing copy. Relics cannot circulate or be modified and are destroyed on replacement or departure.
- Death costs XP within the current level only. Challengers continue adventuring and can return after improvement. Failed defenses affect shopping and contract requests. The Artificer helps through ordinary trade and contracts.
- Prototype tuning includes six regions, ten party slots, one minute to assemble an initial undersized party and a 12-minute world day. Retry after gaining a level, 10% gear score or 15 resistance points in the relevant element. Region gates constrain levels and field finds. A clear adds two potential field levels within the new cap. Relics aid combat but do not raise the raw gear ceiling for XP.

## M12 adventurer classes

| Class | Damage attributes | Weapon setup | Defenses |
| --- | --- | --- | --- |
| Knight | Strength | Sword and shield | Armour |
| Sorcerer | Intelligence | Wand and spellbook | Ward |
| Battlemage | Intelligence and Strength | Spirit battle axe | Ward and Armour |
| Ranger | Dexterity | Bow and quiver | Dodge |
| Rogue | Dexterity and Strength | Two daggers | Dodge and Armour |
| Monk | Intelligence and Dexterity | War staff | Dodge and Ward |

The Artificer remains the only crafter. New arrivals randomly select a class, then a skill and compatible supports. The active skill identifies the class in saves. Buyers can upgrade either hand separately. The battle axe and staff occupy both hands, so those profiles show nine pieces at full equipment. Rogue upgrades compare both daggers. Coats, robes and jerkins match Armour, Ward and Dodge respectively. M12.1 expands these families to all classes. Other wearable slots are shared.

Prototype assumptions include equal class chances, an unarmed encounter damage penalty, Ward as extra effective health and Dodge as average avoidance. These values need playtesting. M11 characters with gear or campaign milestones retain their skills. Legacy Sorcerer shields are inactive until replaced by a spellbook. Idle, unequipped adventurers can take new classes during migration.

## M12.1 armor effectiveness

Weapons and offhands remain class-specific. Body armor checks item level requirements and compares the base attributes to the wearer's primary attributes. All matched gives 100%, one of two gives 66%, none gives 33%. A single-attribute class receives 100% from a dual base containing its attribute. Affixes never change the match. The original rolls remain intact for later owners. The same match scales the piece’s stats, XP strength and marginal gear score.

Runebound mail pairs Strength and Intelligence, Brigand vest pairs Strength and Dexterity, and Mistweave garb pairs Intelligence and Dexterity. The current generic helms, gloves, boots and accessories remain universal. As a tuning choice, each introductory hybrid shares its corresponding single base’s field drop allocation, and a second piece offsets the lone-item boss penalty in proportion to its match.

## M12.2 glyph names

Use the nine names in CRAFTING.md throughout the game. Keep the existing internal identifiers, crafting rules, art, prices, weights and save format. Translate legacy purchase entries and crafting events only for display.

## M13.1 crafting costs

Set fixed glyph costs according to the value of the crafting action. Keep week-four scarcity weights, merchant fallback, fees and player control over pricing. Track pre-update inventory separately until used, oldest first. Keep the original investment on existing gear and preserve transaction records. The Forge shows the cost attributed to the next use. See ECONOMY.md for experimental prices and benchmarks.

## M14 implementation notes

The initial preview samples three different classes without replacement. The skill and support are random within each class. The first workshop gets four Enchantment, two Enhancement and two Re-enchantment Glyphs. No repeat grant on death. Only the basic three are sold. Stash capacity is temporarily unlimited so deliveries are safe. Starter gear keeps its identity and zero resale value after crafting.

The same forge operates directly on stash and equipped pieces at home. A separate forge slot is unnecessary. Life refills for each deployment and each successful return raises level by one. Combat uses simplified physical hits, critical strikes and mitigation. The later combat pass will expand skill behavior. Run duration targets apply to the full campaign. The three-zone preview stops at the workshop after Gorath.

Use a dedicated localStorage key and a separate JSON format for this slice. Only foreground ticks advance fights. Old towns remain in their original storage. Export before resetting or changing browser origins.

## M14.1 skill clarity

Each skill has an explicit list of compatible supports. Recruitment, imported builds and the combat profile validate the link. Drive requires a Strength class and Depth requires a Ward class. Bulwark scales the wearer's defenses, so it works with a bow or two daggers. Socket colors identify individual gems. Matching colors are optional.

Show weapon readiness and compare the equipped build with a support-free calculation on the same items. The calculation never edits the recruit. A candidate uses a temporary copy of their exact starting kit. M14.1 retains the M14 save format and the one-target fight model. Skills that previously differed only by a flat damage point now have gear-based bonuses. Attack speed rolls still affect hit strength while Tempo also changes the attack interval. Revisit timing and multi-target attacks in M15.

## M15 combat preview

The preview includes the first encounter after Gorath so completed M14 runs can continue. Earlier zones remain linear. A fresh deployment is always manual. Entering the Ember Shaft carries normal death and loot risks.

The engine advances in 100 ms of active play per step. Enemy positions, projectiles, status effects, Ward, battle counters and random state travel with a save. Enemy position determines reach and splash eligibility. Guard reduces physical damage, elemental resistance reduces matching damage and Ward absorbs what gets through before life. Dodge and accuracy are separate rolls. Life recovery ticks every two seconds. Attack speed changes cadence and critical rating affects accuracy and critical chance. Prior one-target tuning in M14.1 is superseded.

The workshop keeps the latest report and fallen heroes retain their reports. Record damage by type, prevented damage, Ward absorption and the last six events. For migrated M14 battles, count prior damage as physical and retain earned loot, enemy progress and remaining combined life and Ward. Older exports lack a full event history. Use the separate artificer-run/2 key and read the old key only when starting without M15 progress.

Experimental tuning in 300 seeded runs per strategy produced 1 Gorath clear with starter gear, 37 with equipped drops and 262 with crafting. Ember Shaft clears were 0, 5 and 190 respectively. Reproduce with node tools/borderlands.mjs. The scripted player uses the first candidate and prefers higher base power. These runs measure one policy and do not predict individual outcomes.

## M16 loot and crafting

On successful return, bank gold, whole glyphs and regional materials. Process only the new haul, in order, with the first enabled matching rule. Conditions within a rule combine. Affix and tier must match the same modifier. Tier 1 is strongest. Class fit compares the base with the current recruit, independent of level. Unmatched, unique, locked and starter gear bypass automatic disposal. The permanent, free filter includes a global pause and individual switches. Preview uses a read-only copy of the last successful drops without inventory identities. Never apply filters to the stash or on death.

The Shop supplies normal level-one Worn equipment at 9 gold, above the maximum 8-gold resale price of a non-unique item. Recovery chances are 10%, 30%, 75% and 100% by rarity. Normal and magic give introductory glyphs, rares can give any glyph and uniques give advanced glyphs. Starter pieces have no payout. The stash stays unlimited in this preview.

Borderlands clears yield 3–5 pieces. Mines clears yield 5–8. Gorath has a 5% chance to drop the unique Fang of Gorath ring within that total. Cinder Salt and Stormglass are exclusive to their own regions. Each clear guarantees at least one local material. Each use replaces a magic item's rolls, drawing up to three eligible candidates per modifier and stopping at the first favored result. Keep the last draw if none match. No deterministic selection. Lower Foundry is an additional Mines encounter for returning champions.

Loot rolls and salvage use a saved random stream separate from combat. Save version 3 copies older saves and does not overwrite them. Tuning remains provisional. In 300 seeded runs per policy, starter equipment, equipping finds and crafting yielded 2, 53 and 268 Gorath clears respectively. Lower Foundry clears were 0, 6 and 179. The benchmark does not spend the new regional materials or automate disposal.
