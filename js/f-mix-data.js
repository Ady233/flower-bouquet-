// Mixing flowers: the beds in the greenhouse, the growing and the names the player gives. Pure code, no drawing, so the tests can check it.
// The shape and colours of a mixed flower are in data.js (mixId, mixParts, BY_ID). See FEATURES.md.
import * as D from './data.js';

export const BEDS = 6;                        // the beds in the greenhouse. All are free to use: nothing there costs money.
export const FLOWERS_PER_PLANT = 4;           // one plant gives this many flowers, one after another
export const MAX_FOUND = 300;                 // most picks counted for one kind, and most kinds kept
export const NAME_MAX = 32; // the longest name the game suggests

// Seconds for one flower. Common parents 90, then 120, 150 and 180 for higher rarity.
export const growSeconds = id => 90 + 30 * Math.min(3, D.BY_ID[id]?.rarity ?? 0);

export const fresh = () => ({ plants: Array(BEDS).fill(null), found: {}, names: {} });

// The first empty bed, or -1 when every bed is full.
export const firstFree = plants => { for (let i = 0; i < BEDS; i++) if (!plants[i]) return i; return -1; };

// Only normal flowers can be mixed: not the daisy, and not a mixed one.
export const mixable = id => typeof id === 'string' && id !== 'daisy' && D.FLOWERS.some(f => f.id === id);

// Which flowers the player may use: bought or picked, never unpaid.
export const usable = x => !!x && mixable(x.id) && (x.src === 'g' || x.src === 's');

// Why two flowers can't be mixed, or null when they can.
export function mixProblem(a, b) {
  if (!a || !b) return 'Pick two flowers';
  if (!mixable(a) || !mixable(b)) return 'Only normal flowers can be mixed';
  if (a === b) return 'Two of the same kind can’t be mixed';
  return null;
}

// Each kind the player has, in hand or on the table, with how many. Kinds keep the order of the flower book.
export function available(hand, table) {
  const count = new Map();
  for (const x of [...hand, ...table]) if (usable(x)) count.set(x.id, (count.get(x.id) || 0) + 1);
  return D.FLOWERS.filter(f => count.has(f.id)).map(f => ({ id: f.id, n: count.get(f.id) }));
}

// Takes one flower of each kind: from the hand first, then from the table. Returns the new hand and table, or null when one is missing.
export function takeTwo(hand, table, a, b) {
  const h = hand.slice(), t = table.slice();
  for (const id of [a, b]) {
    const i = h.findIndex(x => x.id === id && usable(x));
    if (i >= 0) { h.splice(i, 1); continue; }
    const j = t.findIndex(x => x.id === id && usable(x));
    if (j < 0) return null;
    t.splice(j, 1);
  }
  return { hand: h, table: t };
}

export const newPlant = id => ({ id, left: FLOWERS_PER_PLANT, t: growSeconds(id), ready: false });

// Moves a growing plant on by `secs` (already multiplied by the weather). It stops at ready and waits to be picked,
// so a long step never skips a flower. Returns true on the step it became ready.
export function advance(p, secs) {
  if (!p || p.ready) return false;
  p.t -= secs;
  if (p.t > 0) return false;
  p.t = 0; p.ready = true;
  return true;
}

// Takes one flower off a ready plant. Returns the plant, or null when it was the last one.
export function picked(p) {
  p.left--;
  if (p.left <= 0) return null;
  p.t = growSeconds(p.id); p.ready = false;
  return p;
}

// Counts one more pick of a kind, capped.
export const countUp = (found, id) => Math.min(MAX_FOUND, (found[id] || 0) + 1);

// 'Ready in 1:20' style clock.
export function clock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// A name the player typed: letters of any language, digits, spaces and . ! ' ’ -. Never < > & or quotes, as names go into the page.
const BAD = /[^\p{L}\p{M}\p{N} .!'’-]/gu;
export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.replace(BAD, '').replace(/ +/g, ' ').trim();
  return Array.from(s).slice(0, NAME_MAX).join('').trim();
}

const whole = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : null;

function cleanPlant(p) {
  if (!p || typeof p !== 'object' || !D.mixParts(p.id)) return null;
  const left = whole(p.left, 1, FLOWERS_PER_PLANT);
  if (left === null) return null;
  let ready = p.ready === true, t = 0;
  if (!ready) {
    t = typeof p.t === 'number' && Number.isFinite(p.t) ? Math.min(growSeconds(p.id), Math.max(0, p.t)) : growSeconds(p.id);
    if (t <= 0) { ready = true; t = 0; }
  }
  return { id: p.id, left, t, ready };
}

// Turns an untrusted save into a valid one. Unknown ids, bad numbers and bad names are dropped.
// Old saves had pots. Their plants keep their beds, the rest of the beds are empty, and the old pot count is ignored.
export function clean(raw) {
  if (!raw || typeof raw !== 'object') return fresh();
  const plants = Array.from({ length: BEDS }, (_, i) => cleanPlant(raw.plants?.[i]));
  const found = {}, names = {};
  let n = 0;
  if (raw.found && typeof raw.found === 'object') for (const id of Object.keys(raw.found)) {
    const c = whole(raw.found[id], 1, MAX_FOUND);
    if (c === null || !D.mixParts(id) || n >= MAX_FOUND) continue;
    found[id] = c; n++;
  }
  n = 0;
  if (raw.names && typeof raw.names === 'object') for (const id of Object.keys(raw.names)) {
    const name = cleanName(raw.names[id]);
    if (!name || !D.mixParts(id) || n >= MAX_FOUND) continue;
    names[id] = name; n++;
  }
  return { plants, found, names };
}
