# M20.2 · Normal campaign balance

The larger seeded run reached a median first victory on attempt 19 across 300 workshops. The spread across all 14 skills was 12.75 percentage points with 400 attempts per skill and all upgrades owned. Both pass the targets of 16–24 attempts and a maximum spread of 15 points. The smaller default check gave 18.5 attempts and 15 points.

| Skill | Fully upgraded win rate (rounded) |
| --- | --- |
| Shadow step | 25.0% |
| Ash arc | 22.0% |
| Sun wheel | 21.8% |
| Flame volley | 18.8% |
| Starfall | 18.5% |
| Cleave | 18.0% |
| Rune cleave | 18.0% |
| Ember sweep | 18.0% |
| Twin strike | 18.0% |
| Shield bash | 17.5% |
| Piercing shot | 16.5% |
| Storm palm | 16.0% |
| Spirit call | 15.0% |
| Coal storm | 12.3% |

## Progression

A separate run across 60 workshops starting evenly across the six classes had 60 wins and 1,200 deaths. The automated player takes the first recruit, equips and crafts gear, and invests in research. These results describe the simulator. Real players may choose other recruits or spend differently.

| Stop | Deaths across all regions |
| --- | --- |
| 1 · Normal | 4 |
| 2 · Normal | 7 |
| 3 · Elite | 29 |
| 4 · Normal | 88 |
| 5 · Normal | 42 |
| 6 · Region boss | 1,030 |

Bosses caused 85.8% of losses. The later packs have higher life and damage than the opening packs. Stop four saw more losses than stop five despite lower base stats. Monitor how the transition out of the first Elite feels. These are counts, not death rates conditional on reaching a stop. New Game+ has separate hazards and has not been tuned in this pass.

## Reproduce with Node 24

```sh
npm run balance
npm run balance -- 400 300
node tools/trials.mjs 60 50 | node tools/routes.mjs
```

## M21 · The Borderlands

npm run balance with 400 runs per skill and 160 workshops:

```
Campaign wins with all upgrades · 400 runs per skill
  Starfall        26.5%
  Shadow step     25.3%
  Storm palm      22.3%
  Ash arc         22.0%
  Rune cleave     19.5%
  Cleave          18.0%
  Ember sweep     17.5%
  Sun wheel       17.0%
  Twin strike     15.8%
  Spirit call     15.5%
  Piercing shot   15.0%
  Coal storm      14.0%
  Shield bash     14.0%
  Flame volley    13.5%
PASS  Skill spread 13.0 points, limit 15
PASS  Median first win on attempt 17, target 16–24
PASS  Weakest skill wins 13.5%, strongest 26.5%
```

Later bosses gained 5% life and 4% damage to offset the new supports and accessories. Act 1 clears on a fresh workshop rose from 7% to 15% for the scripted player. With all research about 99% still clear it, short of the goal of one death in ten at Gorath.
