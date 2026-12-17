// All geometry uses a common 100 × 120 equipment frame.
import { bases, catalogue } from "./items.ts";
import type { Orb } from "./orbs.ts";

const jewel = (x: number, y: number, r: number) =>
  `<g transform="translate(${x} ${y}) scale(${r / 10})"><path d="M0-13 10 0 0 13-10 0Z" fill="var(--stone)" stroke="#ffda87" stroke-width="2"/><path d="M0-10 0 0-7 0Z" fill="white" opacity=".85" stroke="none"/><path d="M0 10 0 0 7 0Z" fill="#12212a" opacity=".6" stroke="none"/></g>`;
const equipment = {
  blade: `<g transform="rotate(32 50 60)"><path d="M50 2 60 22 55 75H45L40 22Z"/><path d="M50 4 58 22 54 73H50Z" fill="#334755" stroke="none"/><path d="M50 21V64" stroke="#ffdc9a"/><path fill="#6e3525" d="M45 78H55V106H45Z"/><path d="M45 84 55 89M45 92 55 97"/><path fill="var(--gold)" d="M22 65 50 73 78 65 71 79 50 83 29 79Z"/>${jewel(50, 76, 8)}${jewel(50, 108, 5)}</g>`,
  wand: `<g transform="rotate(28 50 60)"><path d="M44 37H56L52 114H48Z" fill="#623723"/><path fill="var(--gold)" d="M24 21Q38 48 50 39Q62 48 76 21Q72 49 50 56Q28 49 24 21ZM43 61H57V67H43Z"/>${jewel(50, 22, 15)}${jewel(50, 105, 5)}</g>`,
  shield: `<path d="M50 8 89 24Q89 86 50 111Q11 86 11 24Z" fill="var(--gold)"/><path d="M50 17 81 30Q81 80 50 101Q19 80 19 30Z" fill="#263f48"/><path d="M50 19V98M21 35 50 54 79 35 50 68Z"/>${jewel(50, 53, 14)}`,
  helm: `<path d="M13 85V53A37 37 0 0 1 87 53V85L60 99V67H40V99Z"/><path fill="#101d24" d="M16 52 50 58 84 52 80 64 50 70 20 64Z"/><path fill="var(--gold)" d="M44 15H56L54 77 50 87 46 77Z"/>${jewel(50, 48, 8)}`,
  body: `<path d="M34 15 9 29 16 59 30 49 25 100H75L70 49 84 59 91 29 66 15Q50 46 34 15Z"/><path fill="#523429" d="M30 35 50 46 70 35V70L50 78 30 70Z"/><path d="M30 47 50 60 70 47M27 80H73M50 31V99"/>${jewel(50, 57, 9)}`,
  gloves: `<path fill="#693f30" d="M28 100V78L14 53Q13 42 24 47L31 55V27Q36 18 42 26V15Q48 7 54 15V25Q60 15 66 24V34Q74 23 78 34V66L67 81V100Z"/><path d="M42 25V47M54 25V47M66 33V50M28 82H68V99H28ZM30 49H75L66 69 47 76 34 65Z"/>${jewel(50, 60, 8)}`,
  boots: `<path fill="#623629" d="M27 19H75L66 65 90 84V99H17V78L31 66Z"/><path d="M24 15H78V31H24ZM19 90H88M35 45H64M35 57H64M66 66 51 89H84Z"/>${jewel(49, 24, 7)}`,
  belt: `<path fill="#623629" d="M6 38Q50 47 94 38V76Q50 85 6 76Z"/><path fill="var(--gold)" d="M28 35H72V86H28ZM14 42H20V76H14ZM80 42H86V76H80Z"/>${jewel(50, 60, 15)}`,
  ring: `<path fill-rule="evenodd" fill="var(--gold)" d="M50 31a35 35 0 1 0 .01 0M50 43a23 23 0 1 0 .01 0"/><path d="M17 49 22 25 50 32 78 25 83 49 50 42Z"/>${jewel(50, 30, 16)}`,
  amulet: `<path fill="none" stroke-width="4" stroke-dasharray="4 2" d="M14 12Q50 100 86 12"/><path fill="var(--gold)" d="M50 45 74 78 50 111 26 78Z"/>${jewel(50, 78, 16)}`,
};
export function icon(i: number) {
  const high = catalogue[bases[i]].level > 1;
  const id = "metal" + i;
  return `<svg aria-hidden="true" viewBox="0 0 100 120" style="--gold:url(#g${i});--stone:${high ? "#fa7950" : "#45e6d3"}" fill="url(#${id})" stroke="#f4ce88" stroke-linejoin="round" stroke-width="1.8">
 <defs><linearGradient id="${id}" x2="1" y2=".45"><stop stop-color="#364452"/><stop offset=".4" stop-color="${high ? "#ffbb7e" : "#edf9ff"}"/><stop offset=".57" stop-color="#74858f"/><stop offset="1" stop-color="#24313d"/></linearGradient>
 <linearGradient id="g${i}" x2=".8" y2="1"><stop stop-color="#7a4022"/><stop offset=".43" stop-color="#ffdf95"/><stop offset=".63" stop-color="#ba7935"/><stop offset="1" stop-color="#66331c"/></linearGradient></defs>${equipment[catalogue[bases[i]].slot]}</svg>`;
}
const stones: Record<Orb["id"], [string, string]> = {
  awaken: ["#5ce1d7", "✦"],
  add: ["#7ca9ff", "+"],
  reroll: ["#be93ff", "↻"],
  elevate: ["#f3bc68", "△"],
  ignite: ["#ff7540", "☼"],
  reforge: ["#75bbfd", "≈"],
  extend: ["#ebbd48", "♕"],
  remove: ["#b399e6", "◐"],
  polish: ["#edafb2", "◇"],
};
export function orbIcon(id: Orb["id"]) {
  const [color, mark] = stones[id];
  return `<span class="stone" aria-hidden="true" style="--hue:${color}">${mark}</span>`;
}
