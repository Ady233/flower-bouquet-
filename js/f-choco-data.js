// The mini chocolate factory in the windmill: the cocoa and milk mix, the batches, the tray and the hand-over. Pure code, no drawing, so the tests can check it. See FEATURES.md.
import * as D from './data.js';

export const PARTS = 10;                         // a batch uses this many parts: cocoa beans and milk together
export const BATCH = 6;                          // chocolates that one batch makes
export const STEP = 5;                           // the slider moves in steps of this many percent
export const SECONDS = 60;                       // a whole batch, in seconds of play
export const STEPS = ['Roasting', 'Grinding', 'Mixing', 'Moulding']; // each one takes a quarter of the time
// The shapes, as in D.SHAPES. Written out here, not read from data.js: data.js loads this file, so it can't be read at load time.
export const SHAPES = ['heart', 'bar', 'truffle', 'flower'];
export const MADE_MAX = 1e9;

export const fresh = () => ({ cocoa: 70, shape: 'heart', batch: null, tray: null, made: 0, seen: false });

// Rounds any number to the slider's steps, from 0 to 100.
const snap = v => Math.min(100, Math.max(0, Math.round(v / STEP) * STEP));
export const cocoaOf = v => typeof v === 'number' && Number.isFinite(v) ? snap(v) : fresh().cocoa;

// Cocoa beans and milk out of the 10 parts. 0 % cocoa is 10 milk, 100 % is 10 beans.
export const beansFor = cocoa => Math.round(snap(cocoa) / 100 * PARTS);
export const milkFor = cocoa => PARTS - beansFor(cocoa);

// white below 30 %, milk from 30 % to 55 %, dark from 60 % (the border is in data.js).
export const kindFor = cocoa => D.chocoKind(snap(cocoa));
export const kindName = cocoa => D.CHOCO[kindFor(cocoa)].name;
export const mixText = cocoa => `${snap(cocoa)} % cocoa, ${100 - snap(cocoa)} % milk`;

// The sweet this mix and shape make, for example 'choco.dark.heart'.
export const chocoId = (cocoa, shape) => `choco.${kindFor(cocoa)}.${SHAPES.includes(shape) ? shape : SHAPES[0]}`;

// What a batch needs, and whether the farm store has it.
export function needs(cocoa, farm) {
  const beans = beansFor(cocoa), milk = milkFor(cocoa);
  const b = { need: beans, have: farm.beans, ok: farm.beans >= beans }, m = { need: milk, have: farm.milk, ok: farm.milk >= milk };
  return { beans: b, milk: m, ok: b.ok && m.ok };
}

// Why a new batch can't start now, or null when it can.
export function problem(choco, farm) {
  if (choco.batch) return 'Chocolate is already being made';
  if (choco.tray) return 'Take the chocolates off the tray first';
  if (!needs(choco.cocoa, farm).ok) return 'Get milk and cocoa at your farm';
  return null;
}

// Starts a batch. Changes the save and the farm store in place, and gives back the batch, or null and the reason.
export function startBatch(choco, farm) {
  const bad = problem(choco, farm);
  if (bad) return { ok: false, why: bad };
  const beans = beansFor(choco.cocoa), milk = milkFor(choco.cocoa);
  farm.beans -= beans; farm.milk -= milk;
  choco.batch = { id: chocoId(choco.cocoa, choco.shape), t: SECONDS };
  return { ok: true, batch: choco.batch };
}

// Which step a batch is in, from the seconds it has left: 0 Roasting, 1 Grinding, 2 Mixing, 3 Moulding.
export function stepIndex(left) {
  const done = Math.min(SECONDS, Math.max(0, SECONDS - left));
  return Math.min(STEPS.length - 1, Math.floor(done / (SECONDS / STEPS.length)));
}
export function stepAt(left) {
  const i = stepIndex(left);
  return { i, name: STEPS[i], done: Math.min(SECONDS, Math.max(0, SECONDS - left)) / SECONDS };
}

// Moves the batch on by secs. When it ends, the chocolates go on the tray. Returns true on the step it ended.
export function tick(choco, secs) {
  if (!choco.batch) return false;
  choco.batch.t -= secs;
  if (choco.batch.t > 0) return false;
  choco.tray = { id: choco.batch.id, n: BATCH };
  choco.batch = null;
  choco.made = Math.min(MADE_MAX, choco.made + BATCH);
  return true;
}

// Moves chocolates from the tray into the hand, as many as fit. The first time, it says so with first: true.
export function trayToHand(choco, hand, max) {
  return takeFrom(choco, hand, max);
}
// Puts every chocolate on the tray onto the table, as many as fit.
export function trayToTable(choco, table, max) {
  return takeFrom(choco, table, max);
}
function takeFrom(choco, into, max) {
  if (!choco.tray) return { into, took: 0, first: false };
  const room = Math.max(0, max - into.length), took = Math.min(room, choco.tray.n);
  const items = Array.from({ length: took }, () => ({ id: choco.tray.id, src: 'g' }));
  const next = into.concat(items);
  choco.tray = choco.tray.n - took > 0 ? { id: choco.tray.id, n: choco.tray.n - took } : null;
  const first = took > 0 && !choco.seen;
  if (took > 0) choco.seen = true;
  return { into: next, took, first };
}

// What one of these is called in a sentence: 'dark chocolate hearts'.
export function trayName(tray) {
  const t = D.TREATS[tray.id];
  return !t ? '' : tray.n === 1 ? t.name.toLowerCase() : t.many;
}

// Turns an untrusted save into a valid one. Unknown ids and bad numbers are dropped.
const whole = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : null;
const isChoco = id => typeof id === 'string' && D.treatParts(id)?.[0] === 'choco';

export function clean(raw) {
  const base = fresh();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const cocoa = cocoaOf(raw.cocoa), shape = SHAPES.includes(raw.shape) ? raw.shape : base.shape;
  const made = whole(raw.made, 0, MADE_MAX) ?? 0, seen = raw.seen === true;
  let batch = null, tray = null;
  if (raw.tray && typeof raw.tray === 'object' && isChoco(raw.tray.id)) {
    const n = whole(raw.tray.n, 0, BATCH); // 0 means an empty tray, which is no tray at all
    if (n) tray = { id: raw.tray.id, n };
  }
  if (raw.batch && typeof raw.batch === 'object' && isChoco(raw.batch.id)) {
    const t = typeof raw.batch.t === 'number' && Number.isFinite(raw.batch.t) ? Math.min(SECONDS, Math.max(0, raw.batch.t)) : SECONDS;
    if (t > 0) batch = { id: raw.batch.id, t };
    else if (!tray) tray = { id: raw.batch.id, n: BATCH }; // it had finished: the chocolates are on the tray
  }
  return { cocoa, shape, batch, tray, made, seen };
}
