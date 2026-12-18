# Architecture

TypeScript and Vite. src/game.ts owns serializable state and transitions. Call advance before an action. It settles missed shopping opportunities in order, skipping repeated idle rounds only while equipment and budgets cannot change. Invalidate that shortcut when adding income or other events. src/main.ts handles timers, rendering and browser persistence. Node tests import the same engine.

M0 uses a single versioned localStorage key. Move larger worlds to transactional IndexedDB snapshots and a simulation worker. Add migration checks, backup export, offline assets and GitHub Pages delivery. No live external data dependency. Keep internal diagnostics separate from displayed information. Client-side hidden values remain inspectable in source.

M4 uses a separate seeded roster generator and Mulberry32 crafting stream. This isolates future crafting draws from changes in population size. M3 saves are expanded to 500 profiles on load. The previous names, gear, levels, balances and active listings remain. Future draws differ from M3. src/characters.ts owns character rules, src/directory.ts renders a paged public view. The idle pass in src/game.ts covers all shopping groups. M5 must break idle skips at progression and income events.

M5 keeps an independent expedition clock and random stream. Process shops strictly before each expedition, resolve the expedition, then shop at a tied timestamp. Skip repeated expeditions only after a fully unchanged pass and a complete shopping rotation without purchases. Estate expiry also runs after catch-up because only the human can buy estates. Revisit this shortcut when NPC resale or expiring orders can change buyer state. Legacy saves anchor the expedition clock to the prior shopping cursor.

## M6 ownership

src/trade.ts owns identity, transfers, discovery, disposal, listing expiration and contract matching. A live item carries an ID, current owner, transfer balance and timestamped events. For a new drop draw the base, rarity and eligible modifiers before evaluating its finder. applyOrb checks player custody and the game action also requires the active forge item and available stock. Listings hold the actual item. Recheck identity after advancing time before acting on an offer.

M5 did not retain enough data to reconstruct ownership. Migration initializes a labeled legacy event. Give player items, active listings, displaced items and estates one remaining transfer. Mark equipped legacy NPC gear bound. Preserve old displaced pieces as time-limited offers. Previously recorded sales messages remain visible. No reconstructed crafting events.

M6 still persists one localStorage snapshot. Per-item history lasts for the lifetime of that item. Long crafting sessions and accumulated receipts need IndexedDB testing in M10. NPC offers must expire before purchases at tied times. Do not skip expeditions with active NPC offers.

## M8 storage

src/storage.ts serializes writes. Each transaction checks the revision, updates the current world and appends history in pages of 128 entries. Sales, purchases and receipts must remain append-only except during a full replacement. Startup reads them in the same transaction as the world. All history is still loaded into memory. Transaction and purchase lists display 25 entries per page. Live item provenance remains attached to the item.

src/backup.ts checks the format, checksum and basic world structure before import. The checksum detects accidental corruption. A successful replacement saves the previous town as a checkpoint unless explicitly resetting. The old localStorage key is removed only after a successful IndexedDB commit. Failed reads pause gameplay and writes until recovery. Failed writes leave the previous transaction intact and offer export through Menu.

M8 Chromium checks used 320 and 390 pixel touch viewports. A 140-day field simulation produced 7,512 sales records. The old localStorage write exceeded quota. IndexedDB import, reload and re-export retained matching purchases, sales and receipts. Additional checks covered failed writes, corrupted active snapshots, stale tabs and M7.3 migration. Native Safari, browser eviction and offline installation still need device testing.
