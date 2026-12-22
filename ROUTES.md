# Branching routes · design for review

Status: proposal. Nothing here is built yet.

## Problem

With all upgrades owned, over 99% of deaths happen at bosses. In the M19.4 trials, ordinary zones cost 2–18% of maximum life on average. A full run asks for 54 departures that rarely matter and delivers about 1,070 items, roughly one upgrade per zone.

## Proposal

Each region becomes **five stops and a boss**, 36 stages instead of 60. The first stop is fixed. Before each of the next four, choose one of two routes. Both show their enemies, damage types and reward before departure.

| Route | Fight | Reward |
| --- | --- | --- |
| **Hunt** | A normal pack | The usual haul |
| **Elite** | One or two champions that borrow a weaker form of a boss mechanic | One guaranteed rare item and an advanced glyph |
| **Vein** | A pack with one extra damage type | Three regional materials, fewer items |
| **Forge camp** | A shorter, easier pack | Two basic glyphs, and one free reroll before the next stop |

- Every pair offers two different routes, and at least one is a Hunt or a Forge camp. A weak champion is never forced into an Elite.
- One Elite is always reachable per region. The Fang Alpha becomes the Borderlands Elite.
- Choices are drawn from the run seed and saved, so reloading cannot change them.

## Keeping progression intact

Level, item level, enemy strength and skill scaling all depend on the zone number today. Keep that scale and let the stages of each region sit at depths **1, 3, 5, 7, 9 and 10**. Champions gain two levels per ordinary stop. Modifier tiers, grades and bosses then stay where they are.

| | Now | Proposed |
| --- | --- | --- |
| Stages per run | 60 | 36 |
| Items per full run | about 1,070 | about 650 |
| Gold and glyphs per run | — | Unchanged. Raise each stop by about two thirds. |
| Life lost in ordinary stops | 2–18% | 15–35%, with Elites at 40–60% |
| Median first clear | attempt 19 | Same target, checked with `npm run balance` |

The automatic player needs a route policy. Use three (always safe, always Elite, best fit for current gear) and require that none is more than 15 points better than another.

## Interface

The destination card becomes two cards side by side, stacked below 360 px. Each shows its route icon, enemy, damage types with your matching resistance, and reward. Tap one, then Deploy. The Campaign view shows the path taken and the known stops ahead.

## Saves

Runs in progress cannot be mapped onto the new route. Finish them on the old campaign, or end them with their gold refunded into Research. Research, Hall and Journal carry over. Journal pages tied to the 60 zone names need remapping to the nearest stage.

## Build order

1. Stages, depths and saved route choices in the engine, with tests
2. Vein and Forge camp rewards
3. Elite encounters, one per region
4. Route cards and Campaign view
5. Retune, then update BALANCE.md

## Decisions needed

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | Five stops plus a boss per region, or six? | Five |
| 2 | Can an Elite kill a well-prepared champion? | Yes, rarely. Without real risk the choice is only about rewards. |
| 3 | Show both rewards fully before choosing? | Yes |
| 4 | Runs in progress: finish on the old campaign, or end with a gold refund? | End with a refund. It avoids keeping two campaigns in the code. |
