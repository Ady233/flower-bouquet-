// Hired helpers: what is saved, and the rules. No drawing in here, so it can be tested without a browser.
// data.js imports features-data.js, which imports this file, so data.js is only used inside functions.
import * as D from './data.js';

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

export const fresh = () => ({
  gardener: { hired: false, level: 0, pick: 'Common', basket: [] }, // basket: flower ids picked but not yet on the table
  seller: { hired: false, level: 0 },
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

// raw comes from a save or a backup code, so nothing in it is trusted. Always gives back something valid.
const lvl = x => Number.isFinite(x) ? Math.min(TOP, Math.max(0, Math.floor(x))) : 0;
const flowers = a => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object' && typeof x.id === 'string' && (Object.hasOwn(D.BY_ID, x.id) || D.mixParts(x.id)) && (x.src === 'g' || x.src === 's')).slice(0, 40).map(x => ({ id: x.id, src: x.src }));
export const clean = raw => {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const g = raw.gardener && typeof raw.gardener === 'object' ? raw.gardener : {}, s = raw.seller && typeof raw.seller === 'object' ? raw.seller : {};
  const cash = Number(raw.cash);
  return {
    gardener: { hired: g.hired === true, level: lvl(g.level), pick: PICK.includes(g.pick) ? g.pick : 'Common', basket: (Array.isArray(g.basket) ? g.basket : []).filter(id => typeof id === 'string' && Object.hasOwn(D.BY_ID, id)).slice(0, BASKET) },
    seller: { hired: s.hired === true, level: lvl(s.level) },
    stand: (Array.isArray(raw.stand) ? raw.stand : []).slice(0, STAND_MAX).map(m => ({ items: flowers(m?.items), paper: D.PAPERS.some(p => p.id === m?.paper) ? m.paper : 'kraft' })).filter(m => m.items.length),
    cash: Number.isFinite(cash) ? Math.min(1e12, Math.max(0, Math.floor(cash))) : 0
  };
};
