# Design decisions

## M20.4 · Stash selection

Check individual stash items or select all eligible items and uncheck the bases you want to keep. Tap the gear itself to inspect or craft it. A successful craft clears that item's checkmark. Review the selection and the sale total before committing. Dismantling uses the same recovery rolls and research bonuses as individual actions.

Only marked stash items are processed. Equipped gear, starter gear, Uniques and items arriving from overflow are excluded. Selections clear on leaving the stash or reloading. Automatic loot rules remain independent.

## M20.2 · Fixed campaign

The 36 stops now follow a [fixed sequence](ROUTES.md). Two normal packs lead to an Elite. Two stronger packs follow before the regional boss. The campaign map shows all six stops in order. M20.2 starts a fresh workshop in a separate browser slot.

## M20.1 · Loot filter

New workshops sell unusable Normal gear and dismantle unusable Magic and Rare gear on successful return. Uniques and starter gear stay protected. Each rarity has its own editable rule. Workshops with only the default Normal sale rule can add both dismantle rules in Loot filter. Existing stash items stay untouched.

## M20 · Branching campaign

Each region has a fixed opening, four choices between two paths, then a boss. Both routes display their rewards and enemy damage before departure. Selection locks during combat. A clear advances one stop regardless of route. See [ROUTES.md](ROUTES.md).

Keep the six boss levels and the existing item progression. With fixed gear a level gain must never reduce listed hit damage. A point of Fire Damage must add at least one to that hit. Automated checks cover all 84 legal skill and support pairs at levels 1 through 60.

**M14 onward** — [The roguelite design](M14.md) governs development. The marketplace decisions remain in the [M13.1 snapshot](https://github.com/iHateCoins/arpgcraft/blob/85ec5457939c568a9fa44f81a5ef3759b1b25310/DECISIONS.md).

## Save policy during development

Development builds may invalidate any earlier save or backup. Do not spend development time on backward compatibility, migrations or carrying progress between versions. Historical migration notes describe previous releases only. Saving and loading within a build still matter.

## M19.5 · Balance targets

- Keep all skills within 15 percentage points of each other with every upgrade owned.
- Aim for a median first campaign clear near attempt 20.
- Ward recharges 3% every two seconds in combat. Dodge caps at 75%.
- Tune skills through one hit damage multiplier each, phased in by level 15 so starting recruits keep their full damage.
- Fire Damage adds at least one hit damage per point.
- Modifiers that cannot help the wearer are marked and add nothing to Score.
- Run `npm run balance` after any change that can move combat, drops or prices.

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

## M21 · The Borderlands

Fights are autonomous because the player is the Artificer. Every enemy trait must be known before departure, have at least two answers at the workshop and be explained in the report. Cut any trait that asks for a reaction during a fight. The departure screen states a trait and never recommends gear. Boss entrances, the burning mane and the final blow are spectacle. The simulation waits during an entrance and the result is saved before the final blow plays.

- Stop 2, Burning bites. Fire bites that reach life leave the strongest burn. Answers are Fire Resistance, Life Recovery and Ward.
- Stop 4, Plating. The Iron warg halves the first three hits it takes. Answers are Attack Speed, burn, poison, bleeding and Sunder.
- Stop 5, Rending bites. Physical bites that reach life bleed, stacking to three. Answers are Guard, Life Recovery and Ward.
- Stop 6, Burning mane. Below half life claw and pounce add 40% fire damage and the breath hits 25% harder.
- Rend, Rime and Sunder join the supports. Each skill gains one or two. Chill delays an enemy's own clock and never skips or doubles a blow.
- Belts, rings and amulets come in four varieties with one small fixed bonus. The slot is rolled before the variety, so weapon and armor drops keep their share.
- Packbreaker and Cairnbreaker can drop from the Fang Alpha and Gorath.
- Light classes start with extra life that fades out by level 21.

## M22 · Fight stage

A canvas stage replaces the flat battle box. It reads the simulation after each tick and never writes to it, so results and balance are unchanged. The square battlefield paintings show without squashing. Fighters bend from their single still image at the art's own resolution. Rapid blows share one number and flashes are at least 230ms apart. With reduced motion on, fighters stand still and the shake, sparks and slow-motion are off.

## M23 · The workshop reforged

- Champions are jointed: `tools/rigs.py` cuts each still into body, cape and two parts, writing `src/images/combat/rigs.webp`. `src/moves.ts` holds two poses per move and one to three moves per skill. The simulation is untouched.
- Tabs, the next stop and Deploy live in a dock at the bottom of the screen. The departure review stays.
- `src/atlas.ts` places the 36 stops on the painted realm. Coordinates treat the painting as 800 by 1000.
- A successful craft plays a hammer strike and lights the modifiers that changed. Buttons stay live throughout, so nothing waits on the animation.
- Titles use Grenze Gotisch (OFL, licence in `src/fonts`). Body text stays Georgia.
- All motion respects the reduced motion setting.

## M24 · Icons and finer gear

- Every skill, support and regional material has a painted icon. Finds look veteran from grade III (level 22) and royal from grade V (level 42). Worn gear, early grades, uniques and finds from before grades keep their pictures.
- `art-source/` holds the seven sheets made in ChatGPT. `tools/sheets.py` cuts them into transparent atlases. It recolors belts, rings and amulets for each variety, and gloves and boots for chain and cloth, so the originals never need extra cells.

## M25 · Passage East

- `tools/score.py` composes and performs the whole Act 1 score with no samples or outside recordings, so the game owns it outright. One hymn supplies every theme. The motif D E F A belongs to Attunement, and bosses play it turned over.
- Five loops share one key, tempo and 16-bar round. `src/music.ts` starts them on a common clock and only fades layers, so a scene change never restarts the music. Two short pieces mark a death and a boss kill.
- Music has its own setting (Full, Soft, Off) and follows the Sound switch. Audio stops while the game is out of sight. Far-off layers are released to spare phone memory.
- Acts 2 to 6 borrow this score until they get their own.

### M25.1 · Steady dock

- The page never scrolls. `.scroll` holds everything above the dock and is the only scrolling area, because a fixed bar drifted with the page in the iPhone web app. Use `toTop()` instead of `window.scrollTo`. Redrawing the same view keeps its place.

## M26 · The star chart

- Arcane Research is a page, not a dialog. Each branch is a constellation in `charts` (src/treeView.ts), drawn on a chart 360 wide. Every rank of an upgrade shares one star. Prices, order and effects are unchanged.
- Reading a star and learning it are two separate taps, as before. The dock hides the next stop here to give the sky more room.
- The top bar sits outside the scrolling area. `tools/chart.py` paints the sky and cuts the dragon coin from the first gear sheet.

## M27 · Homecomings

- `src/rooms.css` holds the report, fight panel, recruit cards, market stall and chest.
- The report leads with the outcome, then what came home or what went wrong. Trait and riposte results stay visible. Full numbers sit in Combat breakdown.
- The fight panel is built once and updated in place, so bars glide and drops can land. The pouch redraws only when something drops.
- The stash opens as a chest. The list with every modifier is one tap away, and the choice is remembered in `artificer-stash`.
- The shop marks goods that fill an empty slot. Prices, stock and rules are unchanged.

## M28 · The workbench

- The Glyphs tab sorts glyphs into lanes by the gear they work on. `tests/lanes.mjs` checks the lanes against `accepts`, so a rules change cannot leave the screen wrong.
- One panel explains the chosen supply and lists the gear that can take it. Tapping a piece opens it at the forge. Nothing is recommended, only shown.

## M29 · Side by side

- A stashed find the champion can use opens as a comparison page, best slot first. Worn gear and unusable finds open the item window.
- A full-page forge was built and dropped: too much of a departure. Crafting stays in the familiar item window.
- In that window a glyph is picked, previewed, then struck. It stays in hand for repeated strikes and is put down when the item can no longer take it, so a tapping finger never spends a different glyph. Strikes closer than 220 ms count once.
- `src/outlook.ts` works out each preview, including the odds of a prefix or suffix. `tests/outlook.mjs` checks them against thousands of real strikes.

## M30 · The Hall

- The Hall of Remembrance is a page, not a list in a window: a wall of niches, victors in gold above the fallen, newest first. A battle waits while it is open.
- Each champion has a memorial. The epitaph is the line they gave when hired, which the game already derives from name, skill and draft. Nothing new is saved.
- Older records draw with what they have. Missing lines are left out, never invented.
- One bare niche always waits.
