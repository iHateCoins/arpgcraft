import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sources from "../reference/sources.json" with { type: "json" };

export const names = [
  "Scroll of Wisdom",
  "Orb of Transmutation",
  "Orb of Augmentation",
  "Orb of Alteration",
  "Orb of Chance",
  "Orb of Alchemy",
  "Orb of Scouring",
  "Blessed Orb",
  "Regal Orb",
  "Orb of Annulment",
  "Exalted Orb",
  "Divine Orb",
  "Fracturing Orb",
  "Mirror of Kalandra",
  "Vaal Orb",
  "Armourer's Scrap",
  "Blacksmith's Whetstone",
  "Orb of Binding",
  "Ancient Orb",
  "Sacred Orb",
  "Eldritch Chaos Orb",
  "Eldritch Orb of Annulment",
  "Eldritch Exalted Orb",
  "Orb of Conflict",
];
export function quantile(values, p) {
  if (!values.length) return null;
  const v = values.toSorted((a, b) => a - b);
  const i = (v.length - 1) * p,
    j = Math.floor(i);
  return Number((v[j] + (v[Math.ceil(i)] - v[j]) * (i - j)).toPrecision(13));
}
export function week(csv, league, launch) {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  if (header !== "League;Date;Get;Pay;Value;Confidence")
    throw Error("Unexpected archive format");
  const dates = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.parse(launch) + (21 + i) * 86400000)
      .toISOString()
      .slice(0, 10),
  );
  const bins = Object.fromEntries(names.map((n) => [n, dates.map(() => [])]));
  let rejected = 0;
  for (const row of rows) {
    const [id, date, get, pay, value, confidence] = row.split(";");
    if (id !== league) throw Error("Unexpected league " + id);
    const i = dates.indexOf(date);
    if (i < 0 || pay !== "Chaos Orb" || !Object.hasOwn(bins, get)) continue;
    if (
      !["Medium", "High"].includes(confidence) ||
      !Number.isFinite(+value) ||
      +value <= 0
    ) {
      rejected++;
      continue;
    }
    bins[get][i].push(+value);
  }
  const series = {};
  for (const [name, days] of Object.entries(bins)) {
    const daily = days.map((v) => quantile(v, 0.5));
    const valid = daily.filter((x) => x !== null);
    series[name] = {
      median: valid.length >= 5 ? quantile(valid, 0.5) : null,
      missing: dates.filter((_, i) => daily[i] === null),
    };
  }
  return { dates, rejected, series };
}
export function summarize(weeks) {
  const result = { "Chaos Orb": { unit: 1, weight: 1 } };
  for (const name of names) {
    const values = Object.values(weeks)
      .map((w) => w.series[name].median)
      .filter((x) => x !== null);
    const median = quantile(values, 0.5);
    result[name] = {
      leagues: values.length,
      q1: quantile(values, 0.25),
      median,
      q3: quantile(values, 0.75),
      weight: values.length >= 6 ? Number((1 / median).toPrecision(8)) : null,
    };
  }
  return result;
}
if (import.meta.main) {
  const weeks = {};
  for (const [name, s] of Object.entries(sources)) {
    const bytes = readFileSync(
      join(process.argv[2] ?? "archives", name + ".csv"),
    );
    if (createHash("sha256").update(bytes).digest("hex") !== s.sha256)
      throw Error("Archive hash mismatch: " + name);
    weeks[name] = week(bytes.toString(), name, s.launch);
  }
  const summary = summarize(weeks);
  writeFileSync(
    "reference/weights.json",
    JSON.stringify(summary, null, 2) + "\n",
  );
  const lines = [
    "# Week four coverage",
    "",
    "Prices are direct chaos per unit. Each row lists the league median and excluded days. A dash indicates insufficient coverage.",
    "",
  ];
  for (const [name, w] of Object.entries(weeks)) {
    lines.push(
      "## " + name + " · " + w.dates[0] + " through " + w.dates[6],
      "",
      w.rejected + " low-confidence or invalid quotes excluded.",
      "",
      "| Currency | Median | Missing dates |",
      "| --- | ---: | --- |",
    );
    for (const [currency, r] of Object.entries(w.series))
      lines.push(
        "| " +
          currency +
          " | " +
          (r.median ?? "—") +
          " | " +
          (r.missing.join(", ") || "None") +
          " |",
      );
    lines.push("");
  }
  writeFileSync("reference/COVERAGE.md", lines.join("\n"));
}
