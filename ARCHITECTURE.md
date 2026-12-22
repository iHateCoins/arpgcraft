# Architecture

TypeScript and Vite. No runtime dependencies. Node tests import the same engine that runs in the browser.

| Layer | Files |
| --- | --- |
| Run state and transitions | `src/run.ts` |
| Fights, 100 ms per tick | `src/combat.ts` |
| Zones, bosses and difficulty tiers | `src/campaign.ts` |
| Classes, skills, supports and stat totals | `src/characters.ts`, `src/links.ts` |
| Items, modifiers, glyphs and drops | `src/items.ts`, `src/affixes.ts`, `src/orbs.ts`, `src/loot.ts` |
| Permanent upgrades | `src/tree.ts` |
| Discoveries and achievements | `src/journal.ts`, `src/pages.ts` |
| Screens, saving and timers | `src/expedition.ts` |
| Partial views | `src/journalView.ts`, `src/rules.ts`, `src/side.ts`, `src/skillView.ts`, `src/treeView.ts`, `src/projectiles.ts`, `src/art.ts` |
| Synthesized effects | `src/sound.ts` |

The engine never reads the clock, the DOM or storage. `advanceRun` receives active time from the interface. Two seeded streams live in the saved workshop: `seed` for combat, crafting and recruits, and `lootSeed` for drops. Adding a draw to either stream changes every later result for the same seed.

`readRun` validates a save before it replaces the workshop. The whole workshop is one JSON value in localStorage.

`tools/` holds seeded simulations that play the real engine. `tools/outfit.mjs` is the shared automatic player.
