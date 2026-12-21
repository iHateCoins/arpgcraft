# Normal campaign trials · M18.11

These are seeded simulations, not player outcomes. All policies take the first recruit, craft and compare equipment automatically and sell surplus gear. None learns from deaths or makes use of every crafting option. The trials use active combat time and omit workshop time.

| Trial | Result |
| --- | --- |
| Basic enchantment, 300 fresh starts | 14 reached Gorath, none won |
| Prepared gear, 300 fresh starts | 184 reached Gorath, 13 won (4.3% overall). Median winning combat lasted 16.2 seconds. |
| Defensive gear, 120 fresh starts | 9 beat Gorath (7.5%), none beat the Iron Widow |
| All upgrades, 120 starts | 106 beat Gorath, 66 beat the Widow, 26 cleared all 60 zones |
| Investing between fights, 36 workshops | 22 beat Gorath within five attempts. Median first campaign clear on attempt 22, range 8–35. Nine different skills won. |
| Continuing after retirement, 12 workshops | All 71 nodes purchased in 15–35 attempts, median 29.5 |

The five-attempt result depends on purchase order. A simpler seven-upgrade strategy in the 300-seed Den test won by attempt five in 147 cases. The tree finishes sooner than the initial 60–100 run estimate. Check human completion times and class gaps before making end ranks more expensive. Fresh Sorcerers, Monks and Battlemages need attention in particular. The prepared, fully upgraded policy still stockpiles glyphs late in a run.

## Reproduction

Run with Node 22.18+ or 24. The campaign tool writes one JSON record per attempt with checkpoint inventories and a count of zones cleared. The first-offer class distribution is balanced in batches of six for the first attempt. Subsequent drafts are unrestricted.

```sh
node tools/den.mjs 300
node tools/trials.mjs 120 > fresh.jsonl
node tools/trials.mjs 36 40 > progression.jsonl
node tools/trials.mjs 12 100 tree > completion.jsonl
```

The first two numeric arguments select workshop count and attempt limit. Single attempts compare six policies on identical seeds. Repeated attempts buy permanent upgrades with earned gold until the first victory. The optional tree mode retires winners and continues at normal difficulty until all upgrades are owned.

## M19 difficulty progression

Run `node tools/legacy.mjs 12 80` to start twelve fully upgraded workshops on Normal and always recruit the first candidate at the highest available difficulty. The limit is 80 total attempts per workshop across all four difficulties. Each retirement saves and reloads the Hall. All twelve cleared NG+1, eleven cleared NG+2 and seven cleared NG+3. These are cumulative counts, not individual win chances.

Each tier adds 6% enemy life, 4% hit damage and 10% battle gold relative to Normal, rounded to whole numbers. Regional elements replace the damage type of every fourth attack. NG+2 empowers every fifth boss attack and NG+3 adds a damage surge below a quarter enemy life. These tuning choices are provisional.
