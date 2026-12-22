import test from "node:test";
import assert from "node:assert/strict";
// Minimal browser stand-ins, installed before the module reads them.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
const param = () => ({
  setValueAtTime() {},
  exponentialRampToValueAtTime(v) {
    assert.ok(v > 0, "exponential ramps need positive targets");
  },
});
let started = 0;
const node = (extra = {}) => ({ connect() {}, gain: param(), frequency: param(), start: () => started++, stop() {}, ...extra });
globalThis.AudioContext = class {
  state = "suspended";
  currentTime = 0;
  sampleRate = 1000;
  destination = {};
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
  createGain = () => node();
  createOscillator = () => node();
  createBiquadFilter = () => node();
  createBufferSource = () => node();
  createBuffer = (_, n) => ({ getChannelData: () => new Float32Array(n) });
};
const { cues, play, soundOn, toggleSound, wake } = await import("../src/sound.ts");
test("sound waits for a tap, limits repeats and remembers being turned off", () => {
  assert.equal(play("hit", 0), false);
  wake();
  let now = 1000;
  for (const cue of Object.keys(cues)) {
    started = 0;
    assert.ok(play(cue, now), cue);
    assert.ok(started > 0, cue);
    assert.equal(play(cue, now + cues[cue].gap - 1), false, cue);
    assert.ok(play(cue, now + cues[cue].gap), cue);
    now += 5000;
  }
  toggleSound();
  assert.equal(soundOn(), false);
  assert.equal(store.get("artificer-sound"), "off");
  assert.equal(play("craft", now), false);
  toggleSound();
  assert.ok(play("craft", now));
});
