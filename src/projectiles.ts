import type { Encounter } from "./combat.ts";

type Shot = Encounter["shots"][number];

// Combat advances each shot in place. Keep its visual until that same shot
// leaves play, even when a faster attack has already launched the next one.
const layers = new WeakMap<HTMLElement, Map<Shot, HTMLElement>>();

export function renderShots(layer: HTMLElement, shots: readonly Shot[]) {
  let active = layers.get(layer);
  if (!active) {
    active = new Map();
    layers.set(layer, active);
  }
  for (const [shot, bolt] of active) {
    if (!shots.includes(shot)) {
      bolt.remove();
      active.delete(shot);
    }
  }
  for (const shot of shots) {
    let bolt = active.get(shot);
    if (!bolt) {
      bolt = layer.ownerDocument.createElement("i");
      bolt.className = "bolt";
      if (layer.dataset?.skill === "Flame volley") {
        for (const wing of ["high", "low"]) {
          const arrow = layer.ownerDocument.createElement("b");
          arrow.className = wing;
          bolt.append(arrow);
        }
      }
      layer.append(bolt);
      active.set(shot, bolt);
    }
    if (layer.dataset?.skill === "Flame volley")
      bolt.style.setProperty("--spread", Math.min(17, shot.x * 0.44) + "px");
    bolt.style.left = 25 + shot.x * 0.7 + "%";
  }
}
