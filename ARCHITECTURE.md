# Architecture

TypeScript and Vite. src/game.ts owns serializable state and transitions. Call advance before an action. It settles missed shopping opportunities in order, skipping repeated idle rounds only while equipment and budgets cannot change. Invalidate that shortcut when adding income or other events. src/main.ts handles timers, rendering and browser persistence. Node tests import the same engine.

M0 uses a single versioned localStorage key. Move larger worlds to transactional IndexedDB snapshots and a simulation worker. Add migration checks, backup export, offline assets and GitHub Pages delivery. No live external data dependency. Keep internal diagnostics separate from displayed information. Client-side hidden values remain inspectable in source.
