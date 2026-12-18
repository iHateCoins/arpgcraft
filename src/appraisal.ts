import { priceLimit, upgrade, type Buyer } from "./characters.ts";
import { families, pool, required, type Item, type Mod } from "./items.ts";

function bid(b: Buyer, item: Item) {
  const change = upgrade(b, item, 0, true);
  return change ? Math.floor(priceLimit(b, change.gain)) : 0;
}

function median(values: number[]) {
  if (!values.length) return 0;
  values.sort((a, b) => a - b);
  const mid = values.length >> 1;
  return Math.round((values[mid] + values[(values.length - 1) >> 1]) / 2);
}

function combinations(mods: Mod[], size: number): Mod[][] {
  if (!size) return [[]];
  return mods.flatMap((mod, i) =>
    combinations(mods.slice(i + 1), size - 1).map((rest) => [mod, ...rest]),
  );
}

// All available families share the same tier ladder. Use the best legal
// roll per family and enumerate three different prefixes and three suffixes.
// Never restrict the benchmark to the current rarity or current affixes.
export function* perfectRolls(item: Item) {
  const base: Item = {
    base: item.base,
    level: item.level,
    spent: 0,
    rare: true,
    mods: [],
  };
  const best = new Map<Mod["stat"], Mod>();
  for (const { stat, tier, max } of pool(base, "rare")) {
    if (max > (best.get(stat)?.value ?? 0))
      best.set(stat, { stat, tier, value: max });
  }
  const side = (name: "Prefix" | "Suffix") =>
    combinations(
      [...best.values()].filter((m) => families[m.stat].side === name),
      3,
    );
  const suffixes = side("Suffix");
  for (const prefixes of side("Prefix"))
    for (const suffix of suffixes)
      yield { ...base, mods: [...prefixes, ...suffix] };
}

export function estimatedMedian(item: Item, buyers: Buyer[]) {
  if (!item.mods.length) return 0; // Blank bases cannot be listed.
  return median(buyers.map((b) => bid(b, item)).filter((n) => n > 0));
}

export function bestMedian(item: Item, buyers: Buyer[]) {
  let best = 0;
  // Theoretical market: same builds, supports, thrift and existing gear,
  // with sufficient funds and level to consider the highest available tier.
  let reference: Buyer[] | undefined;
  for (const roll of perfectRolls(item)) {
    const level = required(roll);
    reference ??= buyers.map((b) => ({
      ...b,
      level: Math.max(b.level, level),
      coins: Infinity,
    }));
    best = Math.max(best, estimatedMedian(roll, reference));
  }
  return best;
}
