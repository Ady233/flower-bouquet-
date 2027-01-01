// What the farm keeps in the save, and its rules. No drawing in here, so it can be tested without a browser.
// milk, beans and eggs are the store that the chocolate factory (and later a bakery) uses.
// The animals and trees count seconds of playing, not real time, so a player who is away doesn't lose anything.

export const STORE_MAX = 50;      // of each thing in the store
export const COW_WAIT = 150;      // seconds of playing between two drops of milk from one cow
export const TREE_WAIT = 150;     // seconds of playing until a cocoa tree has ripe pods again
export const HEN_WAIT = 60;       // seconds of playing between two eggs (from any hen)
export const COWS = 4;
export const TREES = 6;
export const NESTS = 4;
export const MILK_PER = 2;        // one milk pick
export const BEANS_PER = 3;       // one cocoa pick

const store = x => Number.isFinite(x) ? Math.min(STORE_MAX, Math.max(0, Math.floor(x))) : 0;
const secs = (x, max, dflt) => Number.isFinite(x) ? Math.min(max, Math.max(0, x)) : dflt;

export const fresh = () => ({
  milk: 0, beans: 0, eggs: 0,
  cows: [0, 0, 0, 0],                                  // seconds until each cow is ready; 0 = ready, the cows start full
  hens: { next: HEN_WAIT, nests: [true, true, false, false] }, // two eggs are waiting at the start
  trees: [0, 0, 0, 0, 0, 0],                           // seconds until each tree has ripe pods; 0 = ripe
  seen: false                                          // has the player come through the gate yet
});

// Turns any save into a valid state. A missing or broken part gets its starting value.
export const clean = raw => {
  const base = fresh(), src = raw && typeof raw === 'object' ? raw : {};
  const cows = Array.from({ length: COWS }, (_, i) => secs(Array.isArray(src.cows) ? src.cows[i] : undefined, COW_WAIT, 0));
  const trees = Array.from({ length: TREES }, (_, i) => secs(Array.isArray(src.trees) ? src.trees[i] : undefined, TREE_WAIT, 0));
  const h = src.hens && typeof src.hens === 'object' ? src.hens : {};
  const nests = Array.isArray(h.nests) ? Array.from({ length: NESTS }, (_, i) => h.nests[i] === true) : base.hens.nests;
  return {
    milk: store(src.milk), beans: store(src.beans), eggs: store(src.eggs),
    cows, trees,
    hens: { next: secs(h.next, HEN_WAIT, HEN_WAIT), nests },
    seen: src.seen === true
  };
};

// Seconds of playing go by. Cows, trees and hens count down; a hen lays in a free nest when her time is up.
// If every nest is full she waits (her timer stays at 0) and lays as soon as one is emptied.
export function tick(f, dt) {
  const step = Math.max(0, dt || 0); // the caller limits dt, so a long frame in the background doesn't skip time
  for (let i = 0; i < f.cows.length; i++) f.cows[i] = Math.max(0, f.cows[i] - step);
  for (let i = 0; i < f.trees.length; i++) f.trees[i] = Math.max(0, f.trees[i] - step);
  f.hens.next -= step;
  let laid = 0;
  while (f.hens.next <= 0) {
    const free = f.hens.nests.indexOf(false);
    if (free < 0) { f.hens.next = 0; break; }
    f.hens.nests[free] = true; laid++; f.hens.next += HEN_WAIT;
  }
  return laid;
}

export const cowReady = (f, i) => f.cows[i] <= 0;
export const treeRipe = (f, i) => f.trees[i] <= 0;
export const eggsWaiting = f => f.hens.nests.filter(Boolean).length;

// Milk from one cow. gain is how much went in the store: 0 when it is full. The cow keeps her milk then.
export function pickMilk(f, i) {
  if (!cowReady(f, i)) return { ok: false, gain: 0, wait: f.cows[i] };
  const gain = Math.min(MILK_PER, STORE_MAX - f.milk);
  if (gain <= 0) return { ok: false, gain: 0, full: true };
  f.milk += gain; f.cows[i] = COW_WAIT;
  return { ok: true, gain };
}

// Ripe pods from one cocoa tree.
export function pickBeans(f, i) {
  if (!treeRipe(f, i)) return { ok: false, gain: 0, wait: f.trees[i] };
  const gain = Math.min(BEANS_PER, STORE_MAX - f.beans);
  if (gain <= 0) return { ok: false, gain: 0, full: true };
  f.beans += gain; f.trees[i] = TREE_WAIT;
  return { ok: true, gain };
}

// Every egg in every nest at once. Nests that can't fit in the store keep their eggs.
export function collectEggs(f) {
  const have = eggsWaiting(f), room = STORE_MAX - f.eggs, gain = Math.min(have, room);
  if (gain <= 0) return { ok: false, gain: 0, full: have > 0 };
  let left = gain;
  f.hens.nests = f.hens.nests.map(n => { if (n && left > 0) { left--; return false; } return n; });
  f.eggs += gain;
  return { ok: true, gain };
}

// m:ss for a number of seconds, e.g. 80 gives 1:20. Rounds up, so 0.2 s left shows 0:01.
export const mmss = s => { const v = Math.max(0, Math.ceil(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
