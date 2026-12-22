# Campaign balance · M19.5

These are seeded simulations, not player outcomes. The automatic player takes the first recruit, crafts and compares equipment, and sells everything it does not equip. It never learns from deaths, uses regional materials or picks a favorable recruit, so expect careful players to do better.

## Targets

| Target | Limit | Result |
| --- | --- | --- |
| Skills stay close with every upgrade owned | 15 points between best and worst | 5.3 points (12.0–17.3%), 400 runs per skill |
| Median attempts to the first campaign clear | 16–24, aiming for 20 | 19, 300 workshops, middle half 13–24 |

`npm run balance` measures both and exits with an error when either leaves its range. It uses fixed seeds, so an unchanged build always gives the same answer. Run it after any change to skills, supports, items, drops, enemies or upgrade prices. The default sample takes a few minutes. Pass larger samples to confirm a close result, for example `npm run balance -- 400 300`.

With other gearing priorities the spread is 11 points when preparing for bosses and 15 when favoring defense (150 runs per skill).

## How skills are tuned

`skillPower` in `src/characters.ts` holds one hit damage multiplier per skill. It phases in from level 1 to level 15, so starting recruits and the first zones are unaffected. Ward recharges 3% of its maximum every two seconds in combat. Dodge is capped at 75%.

Low damage multipliers belong to skills whose class survives best. Rogues dodge most hits late in a run, so they win longer fights with smaller ones.

## Single attempts and long progressions

| Trial | Result |
| --- | --- |
| Basic enchantment, 120 fresh starts | None beat Gorath |
| Prepared gear, 120 fresh starts | 22 beat Gorath (18%), none beat the Iron Widow |
| Defensive gear, 120 fresh starts | 21 beat Gorath |
| All upgrades, 120 starts | 118 beat Gorath, 69 beat the Widow, 10 cleared all 60 zones. Median winning combat lasted 18 minutes. |
| Continuing after retirement, 12 workshops | All 71 nodes purchased in 16–30 attempts, median 26 |

## What changed since M18.11

Class armor and class-weighted drops in M19.3 made the campaign much easier without a new trial. The median first clear fell from attempt 22 to 9, and fully upgraded wins ranged from 95% (Shadow Step) to 1% (Starfall). M19.5 closes both gaps.

| | M18.11 | M19.4 | M19.5 |
| --- | --- | --- | --- |
| Median first clear | 22 | 9 | 19 |
| All upgrades, wins in 120 | 26 | 49 | 10 |
| Best to worst skill | not measured | 94 points | 5 points |

Boss life and damage after Gorath rose to match. Veyra, previously beaten in 98% of attempts, received the largest increase.

## Reproduction

Run with Node 22.18+ or 24.

```sh
npm run balance
node tools/den.mjs 300
node tools/trials.mjs 120 > fresh.jsonl
node tools/trials.mjs 12 100 tree > completion.jsonl
```

The first two numeric arguments of `trials.mjs` select workshop count and attempt limit. Single attempts compare six policies on identical seeds. The optional tree mode retires winners and continues at normal difficulty until all upgrades are owned.

## Difficulty tiers

Run `node tools/legacy.mjs 12 80` to start twelve fully upgraded workshops on Normal and always recruit the first candidate at the highest available difficulty, with at most 80 total attempts per workshop. All twelve cleared Normal and NG+1, four cleared NG+2 and none cleared NG+3. Before M19.3 the counts were twelve, eleven and seven for the three tiers. NG+ inherits the stronger bosses and has not been retuned.

Each tier adds 6% enemy life, 4% hit damage and 10% battle gold relative to Normal, rounded to whole numbers. Regional elements replace the damage type of every fourth attack. NG+2 empowers every fifth boss attack and NG+3 adds a damage surge below a quarter enemy life. These tuning choices are provisional.
