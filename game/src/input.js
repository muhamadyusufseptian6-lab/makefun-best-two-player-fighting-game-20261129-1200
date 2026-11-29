// Input manager: raw key events become per-player semantic verbs.
// One manager owns both players so the two keyboards never fight each other.
// `pressed` is edge-triggered (true only on the frame the key went down);
// `held` stays true while the key is down. The autopilot (shots.js) drives
// the same verbs through `inject`, so staged screenshots play real inputs.
import { KEYS } from './config.js';

const VERBS = ['left', 'right', 'jump', 'block', 'jab', 'sweep'];

export function makeInput() {
  const down = new Set();
  const pressedQueue = new Set();
  const injected = { p1: {}, p2: {} };
  let attached = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    const gameKey =
      Object.values(KEYS.p1).includes(event.code) ||
      Object.values(KEYS.p2).includes(event.code);
    if (gameKey) event.preventDefault();
    if (!down.has(event.code)) pressedQueue.add(event.code);
    down.add(event.code);
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function attach() {
    if (attached) return;
    attached = true;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => down.clear());
  }

  function verbsFor(player, pressed) {
    const map = KEYS[player];
    const out = {};
    for (const verb of VERBS) {
      const code = map[verb];
      out[verb] = pressed ? pressedQueue.has(code) : down.has(code);
    }
    // Injected verbs (autopilot) override the keyboard.
    const inj = injected[player];
    for (const verb of VERBS) {
      if (inj[verb] !== undefined) out[verb] = inj[verb];
    }
    return out;
  }

  return {
    attach,
    /** Edge-triggered verbs for this frame (clears the queue). */
    pressed(player) {
      return verbsFor(player, true);
    },
    /** Held verbs for this frame. */
    held(player) {
      return verbsFor(player, false);
    },
    /** End of frame: forget which keys were pressed this frame. */
    endFrame() {
      pressedQueue.clear();
      injected.p1 = {};
      injected.p2 = {};
    },
    /** Autopilot drives a player for one frame: { left, right, jump, block, jab, sweep }. */
    inject(player, verbs) {
      injected[player] = { ...verbs };
    },
    /** True while any game key is held (used to start audio on first input). */
    anyKeyDown() {
      return down.size > 0;
    },
  };
}
