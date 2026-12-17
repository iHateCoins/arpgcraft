# Development guide

Read DECISIONS.md and ROADMAP.md before changing systems. Keep prototype tuning separate from approved rules. Update the relevant design record when a decision changes.

Keep the engine free of UI, storage and wall-clock dependencies. Pass seeded randomness and timestamps through simulation state. Exercise ownership, spending, replay and recovery in headless tests. Run npm test and npm run build. Check touch flows at narrow portrait widths when changing UI.

Use original names and assets. Keep market valuation, demand scores and modifier odds out of player views. No direct NPC interaction, crafting bench or deterministic affix picker.
