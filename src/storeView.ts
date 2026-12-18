import { bonus } from "./affixes.ts";
import { baseName, type Item } from "./items.ts";
import { rarity } from "./orbs.ts";
import { feesPaid, type Receipt } from "./store.ts";
import { fee, tax, type Listing } from "./trade.ts";

export function quote(item: Item, price: number) {
  const fees = feesPaid(item),
    after = price - tax(price);
  const margin = after - item.spent - fees - fee(price);
  return (
    "Fee now · " +
    fee(price) +
    " coins · Tax on sale · " +
    tax(price) +
    "<br>After tax · " +
    after +
    " coins · " +
    (margin < 0 ? "Loss" : "Profit") +
    " · " +
    Math.abs(margin) +
    " coins"
  );
}
export function comparisons(item: Item, sales: Receipt[]) {
  const past = sales
    .filter(
      (s) =>
        s.base === item.base &&
        (!s.itemLevel ||
          baseName({ base: s.base, level: s.itemLevel }) === baseName(item)) &&
        s.rarity === rarity(item),
    )
    .slice(-3)
    .reverse();
  const prior = feesPaid(item);
  return (
    (prior ? "<p>Previous listing fees · " + prior + " coins</p>" : "") +
    (past.length
      ? '<details data-owner="comparisons"><summary>Your recent sales · ' +
        rarity(item) +
        " " +
        baseName(item) +
        "</summary>" +
        past
          .map(
            (s) =>
              "<p><b>" +
              s.price +
              " coins</b> · " +
              new Date(s.time).toLocaleDateString() +
              "<br>" +
              s.mods.map(bonus).join(" · ") +
              "</p>",
          )
          .join("") +
        "</details>"
      : "")
  );
}
export function impressions(l: Listing, now: number) {
  const since =
    l.since ??
    l.item.book?.events
      .slice()
      .reverse()
      .find(([, e]) => e.startsWith("Listed ·"))?.[0];
  const mins = Math.max(0, Math.floor((now - (since ?? now)) / 60000));
  const age =
    mins >= 60
      ? Math.floor(mins / 60) + "h " + (mins % 60) + "m"
      : mins
        ? mins + "m"
        : "<1m";
  return (
    "<p>Listed " +
    age +
    " ago · " +
    (l.seen?.length ?? 0) +
    " viewers · " +
    (l.watch?.length ?? 0) +
    " watching at this price</p>" +
    (l.comments?.length
      ? '<div class="impressions">' +
        l.comments
          .map(
            (n) =>
              "<blockquote>“" +
              n.text +
              "”<footer>" +
              n.buyer +
              " · Lv " +
              n.level +
              " " +
              n.archetype +
              "<br>" +
              n.price +
              " coins · " +
              new Date(n.time).toLocaleString() +
              "</footer></blockquote>",
          )
          .join("") +
        "</div>"
      : "<p>No comments yet.</p>")
  );
}
export function receipts(sales: Receipt[]) {
  if (!sales.length) return "";
  return (
    "<h2>Recent sales</h2>" +
    sales
      .slice(-10)
      .reverse()
      .map(
        (s) =>
          '<details data-owner="sale' +
          s.id +
          '"><summary>' +
          (s.itemLevel
            ? baseName({ base: s.base, level: s.itemLevel })
            : s.base) +
          " · " +
          s.price +
          " coins<br><b>" +
          (s.profit < 0 ? "Loss" : "Profit") +
          " · " +
          Math.abs(s.profit) +
          " coins</b></summary><p>" +
          s.buyer +
          " · Lv " +
          s.level +
          " " +
          s.archetype +
          " · " +
          s.skill +
          "<br>Equipped #" +
          s.id +
          (s.replaced ? " in place of " + s.replaced : "") +
          "<br>" +
          s.mods.map(bonus).join(" · ") +
          "</p><p>Item cost · " +
          s.spent +
          "<br>All listing fees · " +
          s.fees +
          "<br>Sales tax · " +
          s.tax +
          "<br>" +
          new Date(s.time).toLocaleString() +
          "</p></details>",
      )
      .join("")
  );
}
