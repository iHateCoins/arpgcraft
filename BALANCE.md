# M20.1 · Default salvage

With the new default filter, npm run balance passed both targets. Across 120 workshops the median first victory came on attempt 21. With 200 fully upgraded trials per skill, win rates ranged from 13.5% to 27.5%, a 14 point spread. Monitor this spread in larger samples. Previous results below use the M20 filter.

# M20 · Campaign balance

Normal difficulty passed both targets. The expanded check used 300 fresh workshops and 400 fully upgraded attempts per skill.

| Measure | Target | Result |
| --- | --- | --- |
| Median first win | Around 20 attempts (16–24) | 21 |
| Highest minus lowest win rate | At most 15 percentage points | 5.0 points |

The default check gave a median of 20 across 120 workshops and a 9.5 point spread at 200 runs per skill. These are fixed-seed simulations. The automated player takes the first recruit and the safer path at each fork. It buys research as it earns gold. The skill comparison assigns the requested skill with random legal links and all research unlocked.

## Campaign wins with full research

| Skill | Win rate |
| --- | --- |
| Sun wheel | 19.5% |
| Shadow step | 19.3% |
| Rune cleave | 17.5% |
| Ash arc | 16.8% |
| Cleave | 16.3% |
| Starfall | 16.3% |
| Ember sweep | 16.3% |
| Piercing shot | 16.0% |
| Coal storm | 15.5% |
| Shield bash | 15.5% |
| Twin strike | 15.3% |
| Storm palm | 15.3% |
| Flame volley | 14.8% |
| Spirit call | 14.5% |

## Route comparison

Each policy used the same 100 additional seeds across each of 14 skills, for 1,400 attempts per policy. The defense policy takes the alternative when every incoming damage type has sufficient protection (over 30% Guard or at least 30% elemental resistance).

| Policy | Campaign wins | Deaths outside bosses | Share of losses outside bosses |
| --- | --- | --- | --- |
| Hunt or Forge camp | 14.57% | 76 of 1196 | 6.4% |
| Elite whenever offered | 12.93% | 69 of 1219 | 5.7% |
| Choose by defenses | 15.50% | 97 of 1183 | 8.2% |

Bosses still account for most losses. In a separate check of 500 untrained first recruits using the preparation strategy, 195 reached Gorath and 22 defeated him. This makes the early approach substantially more dangerous for fresh workshops. Watch the first few runs in playtesting. The simulator does not value every crafting option or learn from earlier failures. New Game+ needs separate tuning.

## Reproduce

Run with Node 24. The balance check fails if either target is missed or if the lowest or highest rate leaves the 5–60% range. The route comparison flags a difference of more than 15 percentage points between policies.

```sh
npm run balance
npm run balance -- 400 300
node tools/routes.mjs 100
node tools/den.mjs 500
```
