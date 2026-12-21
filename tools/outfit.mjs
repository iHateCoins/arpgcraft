import * as r from "../src/run.ts";
import { catalogue } from "../src/items.ts";
export function outfit(w, z, policy) {
  const enhance = (it) => {
    if (!it.mods.length) {
      if (policy === "enchant" || !r.craft(w, it.id, 4)) {
        if (!w.stock[0]) r.buy(w, 0);
        r.craft(w, it.id, 0);
      }
    }
    if (policy !== "enchant") {
      if (!w.stock[1]) r.buy(w, 1);
      r.craft(w, it.id, 1);
      r.craft(w, it.id, 3);
      r.craft(w, it.id, 6);
    }
  };
  const score = (v) => {
    if (!v) return -1;
    const damage =
      z.pattern.reduce(
        (s, k) => s + (k === "physical" ? v.reduction : 1 - v.resist[k] / 100),
        0,
      ) / z.pattern.length;
    const survival = (v.hp + v.ward + v.regen * 8) / (1 - v.dodge) / damage;
    if (policy === "offense") return v.dps ** 2 * survival;
    if (policy === "defense") return v.dps * survival ** 2;
    if (policy === "boss") {
      const boss = r.zones[z.region * 10 + 9];
      const pressure = boss.pattern.reduce(
        (sum, k, i) =>
          sum +
          (k === "physical" ? v.reduction : 1 - v.resist[k] / 100) *
            (i === 2 ? 2 : 1),
        0,
      );
      return (v.dps * survival) / (pressure + 0.25);
    }
    return (
      (((v.attack * (1 + v.crit) * v.accuracy) / v.interval) *
        (v.hp + v.ward + Math.min(z.hit * 0.7, v.regen) * 14)) /
      damage /
      (1 - v.dodge)
    );
  };
  for (const it of w.hero.gear) enhance(it);
  for (const it of [...w.stash]) {
    const slot = catalogue[it.base].slot;
    const ids = [
      undefined,
      ...w.hero.gear
        .filter((g) => catalogue[g.base].slot === slot)
        .map((g) => g.id),
    ];
    const valid = ids.filter((id) => r.preview(w, it.id, id));
    if (valid.length) {
      enhance(it);
      let best = score(r.profile(w.hero)),
        choice;
      for (const id of valid) {
        const value = score(r.preview(w, it.id, id));
        if (value > best || id === undefined) {
          best = value;
          choice = { id };
        }
      }
      if (choice) r.equip(w, it.id, choice.id);
    }
  }
  for (const it of [...w.stash]) r.sell(w, it.id);
  if (policy === "invest")
    for (const id of [
      "link2",
      "lining",
      "purse",
      "edge",
      "link3",
      "link4",
      "link5",
    ])
      r.invest(w, id);
}
