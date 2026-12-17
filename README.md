# The Last Artificer

You are the sole crafter supplying a town of adventurers. Inspect their gear, roll equipment and set your own prices.

## M0 prototype

With Node 24, run `npm ci`, then `npm run dev`. Run `npm test` for the headless simulation checks and `npm run build` for strict type checking and the static dist folder. Serve dist under any path.

Try a Cinder blade and awaken it with the second scroll. Deliver the opening contract for 22 coins. On the next item, add a modifier or reroll, then list it. Reclaim an unsold listing with an empty forge. The merchant offers immediate payment.

This slice uses placeholder values, three bases, one work slot, 18 fixed buyers and a rotating order. Buyers spend finite budgets and can eventually run out. Only storefront settlement and order rotation advance offline. Saves are local to the browser origin and may change during alpha.

See [design](GAME_DESIGN.md), [crafting](CRAFTING.md), [economy](ECONOMY.md), [simulation](SIMULATION.md), [architecture](ARCHITECTURE.md), [decisions](DECISIONS.md) and [milestones](ROADMAP.md).
