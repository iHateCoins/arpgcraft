// Compare two deterministic workshop policies using the same initial seeds and recruits.
import * as r from "../src/run.ts";
import { catalogue } from "../src/items.ts";
import { nodes } from "../src/tree.ts";
const trials = Number(process.argv[2] || 60);
for (const policy of ["enchant", "prepare", "master"]) {
  const clears = r.zones.map(() => 0),
    seconds = r.zones.map(() => 0),
    classes = {},
    win = [];
  for (let i = 1; i <= trials; i++) {
    let w = r.startRun(i * 9824181);
    if (policy === "master") {
      w.gold = 5000;
      for (const n of nodes) r.invest(w, n[0]);
      w.gold = 0;
    }
    r.recruit(w, 0);
    const job = r.role(w.hero);
    classes[job] ??= [0, 0];
    classes[job][0]++;
    for (const [j, z] of r.zones.entries()) {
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
            (s, k) =>
              s + (k === "physical" ? v.reduction : 1 - v.resist[k] / 100),
            0,
          ) / z.pattern.length;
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
      if (!r.deploy(w)) throw Error("deploy");
      r.advanceRun(w, 1800000);
      if (w.report.dead) break;
      if (z.boss) w = r.readRun(JSON.stringify(w));
      clears[j]++;
      seconds[j] += w.report.elapsed / 10;
      delete w.report;
      if (j === 59) {
        classes[job][1]++;
        win.push(i);
      }
    }
  }
  console.log(
    policy,
    clears.join(" "),
    classes,
    win.slice(0, 6),
    Math.round(seconds.reduce((s, t, i) => s + t / (clears[i] || 1), 0) / 60),
    "minutes",
  );
}
