// Hired helpers: what is saved, and the rules. No drawing in here, so it can be tested without a browser.
// data.js imports features-data.js, which imports this file, so data.js is only used inside functions.
import * as D from './data.js';
import * as DECOR from './f-decor-data.js';

export const GARDENER_COST = 8000, SELLER_COST = 15000;
// The price of each upgrade, by the level it upgrades from. Three upgrades in all, so the top level is 3.
export const GARDENER_UP = [5000, 20000, 80000], SELLER_UP = [8000, 30000, 100000], TOP = 3;
// Seconds between flowers picked (gardener) and between bouquets sold (seller), by level 0 to 3.
export const GARDENER_EVERY = [14, 11, 8, 6], SELLER_EVERY = [75, 60, 45, 30];
// What the gardener may pick. Epic and legendary flowers always stay for the player.
export const PICK = ['Common', 'Uncommon', 'Rare', 'Anything'];
export const PICK_RARITY = { Common: [0], Uncommon: [1], Rare: [2], Anything: [0, 1, 2] };
export const BASKET = 5;       // flowers the gardener carries before going in
export const STAND_MAX = 3;    // bouquets on the seller's stand
export const SELL_MARKUP = 1.15; // the stand pays a little more than the cashier
export const NEAR = 3;         // the gardener never picks a flower this close to the player (metres)
export const SHIFT_SECS = 6;   // how long the gardener is inside putting the flowers on the table

// The florist: one order at a time, chosen by the player. Costs and times by level 0 to 3.
export const FLORIST_COST = 20000;
export const FLORIST_UP = [12000, 40000, 100000];
export const FLORIST_EVERY = [8, 6, 4, 2.5]; // seconds for each flower
export const FILL_KINDS = 3;                 // a bouquet that is too small is filled with the cheapest of this many kinds
export const FLORIST_KINDS = ['customer', 'online', 'wedding'];

export const fresh = () => ({
  gardener: { hired: false, level: 0, pick: 'Common', basket: [] }, // basket: flower ids picked but not yet on the table
  seller: { hired: false, level: 0 },
  florist: { hired: false, level: 0, job: null, items: [], paid: 0, got: 0 }, // job: the order being done; items: flowers collected so far
  stand: [], // { items: [{ id, src }], paper } bouquets waiting to be sold
  cash: 0    // money the seller has taken, waiting for the player to collect it
});

// What the next upgrade costs, or null at the top level.
export const upCost = (list, level) => level < TOP ? list[level] : null;
export const everyFor = (list, level) => list[Math.min(TOP, Math.max(0, level | 0))];

// Can the gardener pick this flower under the player's choice?
export const pickable = (flower, choice) => (PICK_RARITY[choice] || PICK_RARITY.Common).includes(D.BY_ID[flower.id].rarity);

// Pick a random flower the choice allows. far(g) says whether it is too close to the player to take.
// With way(g), the metres to walk to it, it's one of the 3 nearest, so the gardener doesn't cross the whole garden each time.
// Returns the index in garden, or -1 when there is none. rnd is passed in so tests can make it the same every time.
export function chooseFlower(garden, choice, far, rnd = Math.random, way = null) {
  const ok = garden.map((g, i) => i).filter(i => pickable(garden[i], choice) && !far(garden[i]));
  if (way) { ok.sort((a, b) => way(garden[a]) - way(garden[b])); ok.length = Math.min(3, ok.length); }
  return ok.length ? ok[Math.floor(rnd() * ok.length) % ok.length] : -1;
}

// What the gardener walks around in the garden: [x, z, radius] each.
export const gardenObstacles = () => [...D.TREES, D.POND, D.FOUNTAIN, D.GAZEBO, D.BLANKET, D.HIVES];
// Walking. obstacles are [x, z, radius] circles (the pond, the trees and so on). A straight line is clear when it
// never gets closer than .3 m to any of them. The route goes straight when it can, otherwise round one circle.
export function clearLine(ax, az, bx, bz, obstacles) {
  return obstacles.every(([cx, cz, r]) => {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L));
    const px = ax + dx * u - cx, pz = az + dz * u - cz;
    return px * px + pz * pz >= (r + .3) * (r + .3);
  });
}
// Points to walk through, ending at b. One detour through a point round an obstacle is enough: the circles are few and spread out.
export function route(ax, az, bx, bz, obstacles) {
  if (clearLine(ax, az, bx, bz, obstacles)) return [[bx, bz]];
  let best = null, bestLen = Infinity;
  for (const [cx, cz, r] of obstacles) for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, wx = cx + Math.cos(a) * (r + 1.1), wz = cz + Math.sin(a) * (r + 1.1);
    if (!clearLine(ax, az, wx, wz, obstacles) || !clearLine(wx, wz, bx, bz, obstacles)) continue;
    const len = Math.hypot(wx - ax, wz - az) + Math.hypot(bx - wx, bz - wz);
    if (len < bestLen) { bestLen = len; best = [wx, wz]; }
  }
  return best ? [best, [bx, bz]] : [[bx, bz]];
}

// Room left on the table for loose flowers.
export const tableRoom = len => Math.max(0, D.TABLE_MAX - len);

// The price a passer-by pays for a bouquet on the stand.
export const sellPrice = items => Math.round(D.bouquet(items).price * SELL_MARKUP);

// --- the florist's walking ---
// A grid of .2 m cells over the shop and the pavement in front of it. Shelves, the workbench, the decor and the
// wedding things are blocked, with .3 m round each, so the florist never walks through them. The decor counts
// even when it is switched off, so the way stays clear whatever the player has bought.
const CELL = .2, MARGIN = .3, X0 = -13, Z0 = -9.8, NX = 131, NZ = 156;
const BOXES = [
  ...DECOR.FIXED.filter(b => !b.name.startsWith('way in')), // the doorway itself is walked through
  ...DECOR.FURNITURE.flatMap(f => f.rects),
  { x0: 3.6, x1: 5.4, z0: 13.4, z1: 13.8 },  // the wedding arch
  { x0: 7.6, x1: 8.8, z0: 13.1, z1: 14.1 },  // the wedding table
  { x0: 5.9, x1: 6.5, z0: 12.3, z1: 12.9 },  // the planner
  { x0: -7.5, x1: -5.3, z0: 12.4, z1: 13.2 } // the seller's stand on the pavement
];
// Round things: the two lamps on the pavement, and the round rug in the shop (it has no rectangle).
const RINGS = [[-8.5, 17.2, .5], [8.5, 17.2, .5], ...DECOR.FURNITURE.filter(f => f.round).map(f => [f.round.x, f.round.z, f.round.r])];
// Is a place the florist may stand at? The shop is closed on three sides: the walls, and the front except the door.
const open = (x, z) => {
  if (z > 9.8 && z < 10.2) return Math.abs(x) <= 2;
  if (z <= 9.8) return Math.abs(x) <= 11.6;
  return Math.abs(x) <= 13;
};
export function florBlocked(x, z) {
  if (!open(x, z)) return true;
  if (BOXES.some(b => x > b.x0 - MARGIN && x < b.x1 + MARGIN && z > b.z0 - MARGIN && z < b.z1 + MARGIN)) return true;
  return RINGS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + MARGIN);
}
const BLOCK = new Uint8Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) BLOCK[j * NX + i] = florBlocked(X0 + i * CELL, Z0 + j * CELL) ? 1 : 0;
const cellOf = (x, z) => Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / CELL))) * NX + Math.min(NX - 1, Math.max(0, Math.round((x - X0) / CELL)));
// Is the straight line from a to b clear? Checked every .1 m.
const seeFree = (ax, az, bx, bz) => {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .1));
  for (let k = 0; k <= n; k++) if (florBlocked(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false;
  return true;
};
// Points to walk through from (ax, az) towards (bx, bz). When the place itself is taken (a customer stands there),
// it goes to the nearest place the florist can reach. Only the turns are kept.
export function florRoute(ax, az, bx, bz) {
  const start = cellOf(ax, az), prev = new Int32Array(BLOCK.length).fill(-1), seen = new Uint8Array(BLOCK.length), queue = new Int32Array(BLOCK.length);
  let qh = 0, qt = 0, best = start, bestD = Infinity;
  seen[start] = 1; queue[qt++] = start;
  while (qh < qt) {
    const c = queue[qh++], i = c % NX, j = (c - i) / NX;
    if (!BLOCK[c]) { const d = Math.hypot(X0 + i * CELL - bx, Z0 + j * CELL - bz); if (d < bestD) { bestD = d; best = c; } }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue;
      const n = nj * NX + ni;
      if (seen[n] || BLOCK[n]) continue;
      seen[n] = 1; prev[n] = c; queue[qt++] = n;
    }
  }
  const cells = [];
  for (let c = best; c !== -1 && c !== start; c = prev[c]) cells.push(c);
  cells.reverse();
  const pts = cells.map(c => { const i = c % NX, j = (c - i) / NX; return [X0 + i * CELL, Z0 + j * CELL]; });
  const out = [];
  let from = [ax, az], k = 0;
  while (k < pts.length) {
    let m = pts.length - 1;
    while (m > k && !seeFree(from[0], from[1], pts[m][0], pts[m][1])) m--;
    out.push(pts[m]); from = pts[m]; k = m + 1;
  }
  return out;
}

// --- the florist's order ---
// How many flowers the bouquet needs in all: every line, or the size when that is more.
export const florNeed = job => Math.max(job.size, job.lines.reduce((s, l) => s + l.n, 0));
// Cheapest flowers of the open floors (not the daisy) for filling a bouquet that is too small.
export const fillKinds = (floors, D2 = D) => D2.FLOWERS.filter(f => f.floor <= floors && f.id !== 'daisy').sort((a, b) => a.value - b.value).slice(0, FILL_KINDS);
// The flower the florist takes next for an order: { from: index in the table } or { id } to buy, or null when the bouquet is done.
// A line first: the table (the cheapest matching flower, never a mixed one unless the line asks for it), else the shop.
// Then, when every line is met and there are too few flowers, the cheapest kinds from the shop. The table is never used for that.
export function florNext(job, items, table, floors, D2 = D) {
  const missing = D2.orderMissing(job.lines, items);
  if (missing.length) {
    const l = missing[0];
    let at = -1;
    table.forEach((t, i) => {
      const f = D2.BY_ID[t.id];
      const ok = l.id ? t.id === l.id : f?.color === l.color && !D2.mixParts(t.id) && !D2.treatParts(t.id);
      if (ok && (at < 0 || f.value < D2.BY_ID[table[at].id].value)) at = i;
    });
    if (at >= 0) return { from: at };
    if (l.id) return { id: l.id };
    const cheapest = D2.ofColor(l.color, floors)[0];
    return cheapest ? { id: cheapest.id } : null;
  }
  if (items.length < florNeed(job)) { const kinds = fillKinds(floors, D2); return { id: kinds[items.length % kinds.length].id }; }
  return null;
}
// One flower for the order. st = { items, table, money }. Gives back the same fields after it, plus
// done (nothing left to take), short (the money it still needs, when there is not enough) and paid (what it cost).
export function florTake(job, st, floors, D2 = D) {
  const want = florNext(job, st.items, st.table, floors, D2);
  if (!want) return { ...st, done: true, short: 0, paid: 0 };
  if (want.from !== undefined) {
    const table = st.table.slice(), [x] = table.splice(want.from, 1);
    return { items: [...st.items, x], table, money: st.money, done: false, short: 0, paid: 0 };
  }
  const price = D2.shopPrice(want.id);
  if (st.money < price) return { ...st, done: false, short: price - st.money, paid: 0 };
  return { items: [...st.items, { id: want.id, src: 's' }], table: st.table, money: st.money - price, done: false, short: 0, paid: price };
}
// Stop, or the order was done by someone else: everything collected goes back. The table first, then the hand,
// and what fits in neither stays in the florist's hands until there is room. Nothing is lost.
export function florStop(items, table, hand, D2 = D) {
  const t = table.slice(), h = hand.slice(), left = [];
  for (const x of items) { if (t.length < D2.TABLE_MAX) t.push(x); else if (h.length < D2.HAND_MAX) h.push(x); else left.push(x); }
  return { table: t, hand: h, left };
}
// The order in the list that is the same as the job: same kind, same place in the list, same lines. null when it's gone.
export const florFind = (list, job) => list.find(j => j.kind === job.kind && j.i === job.i && JSON.stringify(j.lines) === JSON.stringify(job.lines)) || null;

// raw comes from a save or a backup code, so nothing in it is trusted. Always gives back something valid.
const lvl = x => Number.isFinite(x) ? Math.min(TOP, Math.max(0, Math.floor(x))) : 0;
const flowers = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object' && typeof x.id === 'string' && D.BY_ID[x.id] && (x.src === 'g' || x.src === 's')).slice(0, 40).map(x => ({ id: x.id, src: x.src }));
// One order line: { id, n } for a flower or { color, n } for any of a colour. Same key order as the game's own orders.
const line = l => {
  if (!l || typeof l !== 'object' || !Number.isInteger(l.n) || l.n < 1 || l.n > 9) return null;
  if (l.id !== undefined) return typeof l.id === 'string' && D.BY_ID[l.id] ? { id: l.id, n: l.n } : null;
  return D.FLOWERS.some(f => f.color === l.color) ? { color: l.color, n: l.n } : null;
};
const cleanJob = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const ok = FLORIST_KINDS.includes(raw.kind) && (raw.i === 0 || raw.i === 1) && Array.isArray(raw.lines) && raw.lines.length >= 1 && raw.lines.length <= 5;
  const lines = ok ? raw.lines.map(line) : [];
  if (!ok || lines.some(l => !l) || !Number.isInteger(raw.size) || raw.size < 3 || raw.size > 12) return null;
  const count = (x, lo, hi) => Number.isInteger(x) ? Math.min(hi, Math.max(lo, x)) : lo;
  return {
    kind: raw.kind, i: raw.i, title: typeof raw.title === 'string' ? raw.title.slice(0, 60) : raw.kind,
    lines, size: raw.size, paper: D.PAPERS.some(p => p.id === raw.paper) ? raw.paper : null,
    total: count(raw.total, 1, 5), done: count(raw.done, 0, 5) // a wedding has several bouquets: how many there are, and how many are done
  };
};
const cleanFlorist = raw => {
  const f = raw && typeof raw === 'object' ? raw : {}, paid = Number(f.paid), got = Number(f.got);
  return {
    hired: f.hired === true, level: lvl(f.level), job: cleanJob(f.job), items: flowers(f.items),
    paid: Number.isFinite(paid) ? Math.min(1e12, Math.max(0, Math.floor(paid))) : 0, got: Number.isFinite(got) ? Math.min(1e12, Math.max(0, Math.floor(got))) : 0
  };
};

export const clean = raw => {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const g = raw.gardener && typeof raw.gardener === 'object' ? raw.gardener : {}, s = raw.seller && typeof raw.seller === 'object' ? raw.seller : {};
  const cash = Number(raw.cash);
  return {
    gardener: { hired: g.hired === true, level: lvl(g.level), pick: PICK.includes(g.pick) ? g.pick : 'Common', basket: (Array.isArray(g.basket) ? g.basket : []).filter(id => typeof id === 'string' && Object.hasOwn(D.BY_ID, id)).slice(0, BASKET) },
    seller: { hired: s.hired === true, level: lvl(s.level) },
    florist: cleanFlorist(raw.florist),
    stand: (Array.isArray(raw.stand) ? raw.stand : []).slice(0, STAND_MAX).map(m => ({ items: flowers(m?.items), paper: D.PAPERS.some(p => p.id === m?.paper) ? m.paper : 'kraft' })).filter(m => m.items.length),
    cash: Number.isFinite(cash) ? Math.min(1e12, Math.max(0, Math.floor(cash))) : 0
  };
};
