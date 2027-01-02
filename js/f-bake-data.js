// The bakery: flour from the wheat field, eggs and milk from the farm, chocolate from the factory, and the batches, the tray and the hand-over.
// Pure code, no drawing, so the tests can check it. See FEATURES.md.
import * as D from './data.js';

export const SORTS = ['muffin', 'cake', 'pastry'];       // the tabs on the page
export const RECIPE = {                                   // what one batch needs, and how many it makes
  muffin: { n: 6, flour: 2, eggs: 2, milk: 2 },
  cake: { n: 4, flour: 3, eggs: 3, milk: 3 },
  pastry: { n: 6, flour: 3, eggs: 1, milk: 2 }
};
export const CHOCO_NEED = 2;                              // the chocolate kinds need this many chocolates, from the hand or the table
export const STEPS = ['Mixing', 'Baking', 'Decorating']; // each one takes a third of the time
export const STEP_SECS = 15;                              // seconds of playing for each step
export const SECONDS = STEPS.length * STEP_SECS;          // a whole batch: 45 seconds of playing
export const PATCHES = 6;                                 // patches of wheat in the field
export const WHEAT_WAIT = 120;                            // seconds of playing until a patch is ripe again
export const FLOUR_PER = 2;                               // one harvest of a ripe patch
export const FLOUR_MAX = 50;                              // flour the bakery can keep
export const MADE_MAX = 1e9;

export const fresh = () => ({
  flour: 4, wheat: Array(PATCHES).fill(0),                // every patch is ripe at the start
  sort: 'muffin', kind: 'vanilla', batch: null, tray: null, made: 0, seen: false
});

// The kinds of one sort as sweet ids: 'muffin.vanilla', ...
export const kindsOf = sort => Object.keys(D.BAKES[sort].kinds).map(k => `${sort}.${k}`);
// The sort of a sweet id from the bakery ('muffin' or 'cake'), or null for anything else, such as a chocolate.
export const sortOf = id => { const p = D.treatParts(id); return p && D.BAKES[p[0]]?.kinds[p[1]] !== undefined ? p[0] : null; };
export const isChoco = id => D.treatParts(id)?.[0] === 'choco';
export const needsChoco = (sort, kind) => kind === 'choco' ? CHOCO_NEED : 0;
// How many of one sort come out of a batch, and what it's called: 'muffins', 'cakes'.
export const batchSize = sort => RECIPE[sort].n;
export const trayName = tray => { const t = D.TREATS[tray.id]; return !t ? '' : tray.n === 1 ? t.name.toLowerCase() : t.many; };

// All chocolates the player has, in the hand and on the table.
export const chocoCount = (hand, table) => [...hand, ...table].filter(x => isChoco(x?.id)).length;

// What one batch needs, and whether the player has it now. Every row has need, have and ok.
export function needs(bake, farm, hand, table, sort = bake.sort, kind = bake.kind) {
  const r = RECIPE[sort], id = `${sort}.${kind}`, choco = needsChoco(sort, kind);
  const row = (need, have) => ({ need, have, ok: have >= need });
  const rows = { flour: row(r.flour, bake.flour), eggs: row(r.eggs, farm.eggs), milk: row(r.milk, farm.milk), choco: row(choco, chocoCount(hand, table)) };
  return { id, ...rows, ok: Object.values(rows).every(x => x.ok) };
}

// Why a new batch can't start now, or null when it can.
export function problem(bake, farm, hand, table, sort = bake.sort, kind = bake.kind) {
  if (bake.batch) return 'Baking is already going on';
  if (bake.tray) return `Take the ${D.BAKES[sortOf(bake.tray.id)].many} off the tray first`;
  const n = needs(bake, farm, hand, table, sort, kind);
  if (!n.flour.ok) return 'Flour: the field outside';
  if (!n.eggs.ok || !n.milk.ok) return 'Eggs and milk: your farm';
  if (!n.choco.ok) return 'Chocolate comes from the factory in the windmill';
  return null;
}

// Starts a batch of the bakery's chosen sort and kind. Takes the flour, eggs and milk from the save and the farm store,
// and the chocolates from the hand first, then from the table. Gives back the new hand and table, or the reason it can't.
export function startBake(bake, farm, hand, table) {
  const bad = problem(bake, farm, hand, table);
  if (bad) return { ok: false, why: bad };
  const { sort, kind } = bake, r = RECIPE[sort], need = needsChoco(sort, kind);
  let h = hand, t = table, left = need;
  if (need) {                                            // chocolates: the hand first, then the table
    const fromHand = takeOut(h, left); h = fromHand.rest; left -= fromHand.took;
    const fromTable = takeOut(t, left); t = fromTable.rest; left -= fromTable.took;
  }
  bake.flour -= r.flour; farm.eggs -= r.eggs; farm.milk -= r.milk;
  bake.batch = { id: `${sort}.${kind}`, t: SECONDS };
  return { ok: true, batch: bake.batch, hand: h, table: t };
}
// Takes up to n chocolates out of a list. Gives back the rest of the list and how many went.
function takeOut(list, n) {
  let took = 0;
  const rest = list.filter(x => { if (took < n && isChoco(x?.id)) { took++; return false; } return true; });
  return { rest, took };
}

// Which step a batch is in, from the seconds it has left: 0 Mixing, 1 Baking, 2 Decorating.
export function stepIndex(left) {
  const done = Math.min(SECONDS, Math.max(0, SECONDS - left));
  return Math.min(STEPS.length - 1, Math.floor(done / STEP_SECS));
}
export function stepAt(left) {
  const i = stepIndex(left);
  return { i, name: STEPS[i], done: Math.min(SECONDS, Math.max(0, SECONDS - left)) / SECONDS };
}

// Moves the batch on by secs. When it ends, the sweets go on the tray. baked is true on the moment Baking is done (the oven rings).
export function tick(bake, secs) {
  if (!bake.batch) return { done: false, baked: false };
  const before = stepIndex(bake.batch.t);
  bake.batch.t -= secs;
  if (bake.batch.t > 0) return { done: false, baked: before === 1 && stepIndex(bake.batch.t) === 2 };
  const id = bake.batch.id, n = batchSize(sortOf(id));
  bake.tray = { id, n };
  bake.batch = null;
  bake.made = Math.min(MADE_MAX, bake.made + n);
  return { done: true, baked: before < 2 };
}

// Moves sweets from the tray into the hand or onto the table, as many as fit.
export const trayToHand = (bake, hand, max) => takeFrom(bake, hand, max);
export const trayToTable = (bake, table, max) => takeFrom(bake, table, max);
function takeFrom(bake, into, max) {
  if (!bake.tray) return { into, took: 0 };
  const room = Math.max(0, max - into.length), took = Math.min(room, bake.tray.n);
  const items = Array.from({ length: took }, () => ({ id: bake.tray.id, src: 'g' }));
  bake.tray = bake.tray.n - took > 0 ? { id: bake.tray.id, n: bake.tray.n - took } : null;
  return { into: into.concat(items), took };
}

// The field: a ripe patch gives flour. It's stubble then and grows again. gain is 0 when the flour is full.
export function harvest(bake, i) {
  if (!(i >= 0 && i < PATCHES)) return { ok: false, gain: 0 };
  if (bake.wheat[i] > 0) return { ok: false, gain: 0, wait: bake.wheat[i] };
  const gain = Math.min(FLOUR_PER, FLOUR_MAX - bake.flour);
  if (gain <= 0) return { ok: false, gain: 0, full: true };
  bake.flour += gain; bake.wheat[i] = WHEAT_WAIT;
  return { ok: true, gain };
}
// Seconds of playing go by: the wheat grows, the batch goes on.
export function growWheat(bake, secs) {
  for (let i = 0; i < PATCHES; i++) bake.wheat[i] = Math.max(0, bake.wheat[i] - secs);
}
// How tall and golden a patch is, from 0 (just cut) to 1 (ripe).
export const ripeness = left => Math.min(1, Math.max(0, 1 - left / WHEAT_WAIT));

// Turns an untrusted save into a valid one. Unknown ids and bad numbers are dropped.
const whole = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : null;

export function clean(raw) {
  const base = fresh();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const flour = whole(raw.flour, 0, FLOUR_MAX) ?? base.flour;
  const wheat = Array.from({ length: PATCHES }, (_, i) => (Array.isArray(raw.wheat) && whole(raw.wheat[i], 0, WHEAT_WAIT)) || 0);
  const sort = SORTS.includes(raw.sort) ? raw.sort : base.sort;
  const kind = typeof raw.kind === 'string' && Object.hasOwn(D.BAKES[sort].kinds, raw.kind) ? raw.kind : Object.keys(D.BAKES[sort].kinds)[0];
  const made = whole(raw.made, 0, MADE_MAX) ?? 0, seen = raw.seen === true;
  let batch = null, tray = null;
  if (raw.tray && typeof raw.tray === 'object' && sortOf(raw.tray.id)) {
    const s = sortOf(raw.tray.id), n = whole(raw.tray.n, 0, batchSize(s)); // 0 means an empty tray, which is no tray at all
    if (n) tray = { id: raw.tray.id, n };
  }
  if (raw.batch && typeof raw.batch === 'object' && sortOf(raw.batch.id)) {
    const t = typeof raw.batch.t === 'number' && Number.isFinite(raw.batch.t) ? Math.min(SECONDS, Math.max(0, raw.batch.t)) : SECONDS;
    if (t > 0) batch = { id: raw.batch.id, t };
    else if (!tray) tray = { id: raw.batch.id, n: batchSize(sortOf(raw.batch.id)) }; // it had finished: the sweets are on the tray
  }
  return { flour, wheat, sort, kind, batch, tray, made, seen };
}
