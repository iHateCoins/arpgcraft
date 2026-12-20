# Development guide

For roguelite work, read M14.md first. Its ownership, active-time and recruitment rules supersede the marketplace-specific instructions below. Preserve M13.1 saves separately.

Read DECISIONS.md and ROADMAP.md before changing systems. Keep prototype tuning separate from approved rules. Update the relevant design record when a decision changes.

Keep the engine free of UI, storage and wall-clock dependencies. Pass seeded randomness and timestamps through simulation state. Exercise ownership, spending, replay and recovery in headless tests. Run npm test and npm run build. Check touch flows at narrow portrait widths when changing UI.

Use original names and assets. Keep market valuation, demand scores and modifier odds out of player views. No direct NPC interaction, crafting bench or deterministic affix picker.

The human Artificer alone can modify gear. Keep discovery generation independent of the finder and separate from orb use. Keep the same identity and remaining ownership transfers through every craft. Charge real coins for each ordinary NPC purchase. Run node tools/acquisition.mjs when adjusting loot or trading.
