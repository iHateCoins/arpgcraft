# Development guide

Read M14.md first. It holds the ownership, active-time and recruitment rules.

**Save policy during development**

Never factor compatibility with earlier saves or backups into development decisions. Change the save format freely and assume a fresh start when needed. Skip migrations and cross-version compatibility tests. Keep saving and loading reliable within the current build. This supersedes earlier compatibility guidance.

Read DECISIONS.md and ROADMAP.md before changing systems. Keep prototype tuning separate from approved rules. Update the relevant design record when a decision changes.

Keep the engine free of UI, storage and wall-clock dependencies. Pass seeded randomness and timestamps through simulation state. Exercise ownership, spending, replay and recovery in headless tests. Run npm test and npm run build. Run npm run balance after changing skills, supports, items, drops, enemies or upgrade prices, and update BALANCE.md. Check touch flows at narrow portrait widths when changing UI.

Use original names and assets. Keep modifier odds out of player views. No crafting bench or deterministic affix picker.

The human Artificer alone can modify gear. Keep discovery generation separate from orb use. Keep the same item identity through every craft.
