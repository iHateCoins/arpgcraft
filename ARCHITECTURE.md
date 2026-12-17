# Architecture

TypeScript and Vite. src/game.ts owns serializable state and transitions. Call advance before an action. It settles missed shopping opportunities in order, skipping repeated idle rounds only while equipment and budgets cannot change. Invalidate that shortcut when adding income or other events. src/main.ts handles timers, rendering and browser persistence. Node tests import the same engine.

M0 uses a single versioned localStorage key. Move larger worlds to transactional IndexedDB snapshots and a simulation worker. Add migration checks, backup export, offline assets and GitHub Pages delivery. No live external data dependency. Keep internal diagnostics separate from displayed information. Client-side hidden values remain inspectable in source.

M4 uses a separate seeded roster generator and Mulberry32 crafting stream. This isolates future crafting draws from changes in population size. M3 saves are expanded to 500 profiles on load. The previous names, gear, levels, balances and active listings remain. Future draws differ from M3. src/characters.ts owns character rules, src/directory.ts renders a paged public view. The idle pass in src/game.ts covers all shopping groups. M5 must break idle skips at progression and income events.
