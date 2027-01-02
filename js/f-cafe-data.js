// The café: what it keeps in the save, the menu, the glass case, the visits, the vases and the money.
// Pure code, no drawing, so the tests can check it. See FEATURES.md.
import * as D from './data.js';

export const COST = 40000;
export const MARKUP = 1.5;                                // a pastry sells for this many times its normal price here
export const CASE_MAX = 30, CHOCO_MAX = 12;               // pastries in the glass case, and chocolates in the jar for hot chocolate
export const DRINKS = {                                   // milk and choco: what one cup needs
  coffee: { name: 'Coffee', price: 30, milk: 0, choco: 0 },
  tea: { name: 'Tea', price: 25, milk: 0, choco: 0 },
  shake: { name: 'Strawberry milk', price: 65, milk: 1, choco: 0 },
  cocoa: { name: 'Hot chocolate', price: 160, milk: 1, choco: 1 }
};
// The tables: x, z and out (1 = on the terrace). The chairs are at x - SEAT and x + SEAT.
export const SEAT = .95, TABLE_R = .6, TABLE_H = .76;
export const TABLES = [
  { x: -4.9, z: -84, out: 0 }, { x: 2.9, z: -84, out: 0 }, { x: -4.9, z: -81.2, out: 0 }, { x: 2.9, z: -81.2, out: 0 },
  { x: -5.6, z: -75, out: 1 }, { x: 3.6, z: -75, out: 1 }
];
export const VASE_MIN = 3, VASE_MAX = 5, VASE_GUESTS = 12; // only an S bouquet fits, and it stays fresh for this many guests
export const STAR_TIP = .1;                                // each star of the bouquet on the table adds this much to the tip
export const QUICK = 30, OKAY = 60, PATIENCE = 110;        // seconds of waiting: a big tip, a small tip, and then they go
export const QUICK_TIP = .2, OKAY_TIP = .1;
export const BREW = 3;                                     // seconds to make one order
export const EAT = 14;                                     // seconds at the table after you serve

export const pastryIds = () => Object.keys(D.BAKES).flatMap(k => Object.keys(D.BAKES[k].kinds).map(s => `${k}.${s}`));
export const isPastry = id => { const p = D.treatParts(id); return !!p && p[0] !== 'choco'; };
const isChoco = id => D.treatParts(id)?.[0] === 'choco';
export const isDrink = id => typeof id === 'string' && Object.hasOwn(DRINKS, id);
export const nameOf = id => isDrink(id) ? DRINKS[id].name : D.TREATS[id].name;
export const priceOf = id => isDrink(id) ? DRINKS[id].price : Math.round(D.TREATS[id].value * MARKUP / 5) * 5;

// off: what you took off the menu. stock: pastries in the case. held: taken out for orders that aren't paid yet, so a reload gives them back.
export const fresh = () => ({ open: false, off: [], stock: {}, choco: 0, held: {}, vases: TABLES.map(() => null), earned: 0, served: 0, gold: false });

export const stockCount = c => Object.values(c.stock).reduce((a, n) => a + n, 0);
export const onMenu = (c, id) => !c.off.includes(id);
export function toggle(c, id) { if (!isDrink(id) && !isPastry(id)) return; c.off = onMenu(c, id) ? [...c.off, id] : c.off.filter(x => x !== id); }

// Puts the pastries (and the chocolates) of a list into the café, as many as fit. Gives back the rest of the list.
export function fill(c, list) {
  let took = 0, choco = 0, n = stockCount(c);
  const rest = list.filter(x => {
    if (isPastry(x?.id) && n < CASE_MAX) { c.stock[x.id] = (c.stock[x.id] || 0) + 1; n++; took++; return false; }
    if (isChoco(x?.id) && c.choco < CHOCO_MAX) { c.choco++; choco++; return false; }
    return true;
  });
  return { rest, took, choco };
}
// Moves the sweets on the bakery's tray into the case.
export function fillTray(c, bake) {
  if (!bake?.tray) return 0;
  const k = Math.min(bake.tray.n, CASE_MAX - stockCount(c)); if (k <= 0) return 0;
  c.stock[bake.tray.id] = (c.stock[bake.tray.id] || 0) + k;
  bake.tray = bake.tray.n > k ? { id: bake.tray.id, n: bake.tray.n - k } : null;
  return k;
}
// Takes up to n of one pastry out of the case, into the hand.
export function takeBack(c, id, hand, max) {
  const k = Math.min(c.stock[id] || 0, Math.max(0, max - hand.length)); if (!k) return { hand, took: 0 };
  c.stock[id] -= k; if (!c.stock[id]) delete c.stock[id];
  return { hand: hand.concat(Array.from({ length: k }, () => ({ id, src: 'g' }))), took: k };
}

// What guests can order right now.
export const pastriesNow = c => Object.keys(c.stock).filter(id => c.stock[id] > 0 && onMenu(c, id));
export const drinksNow = (c, farm) => Object.keys(DRINKS).filter(id => onMenu(c, id) && farm.milk >= DRINKS[id].milk && c.choco >= DRINKS[id].choco);

// Two people or one sit down and order: a pastry each, and mostly a drink. It's put aside for them at once. null when there's nothing to eat.
export function order(c, farm, people, rnd = Math.random) {
  const out = [], pick = l => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
  for (let i = 0; i < people; i++) {
    const p = pastriesNow(c); if (!p.length) break;
    const id = pick(p); c.stock[id]--; if (!c.stock[id]) delete c.stock[id]; out.push(id);
    const d = drinksNow(c, farm); if (d.length && rnd() < .8) { const q = pick(d); farm.milk -= DRINKS[q].milk; c.choco -= DRINKS[q].choco; out.push(q); }
  }
  if (!out.length) return null;
  for (const id of out) c.held[id] = (c.held[id] || 0) + 1;
  return out;
}
const unhold = (c, items) => { for (const id of items) if (c.held[id] > 1) c.held[id]--; else delete c.held[id]; };
// Nobody ate it: everything goes back.
export function giveBack(c, farm, items, milkMax = 1e9) {
  unhold(c, items);
  for (const id of items) if (isDrink(id)) { farm.milk = Math.max(farm.milk, Math.min(milkMax, farm.milk + DRINKS[id].milk)); c.choco = Math.min(CHOCO_MAX, c.choco + DRINKS[id].choco); } else c.stock[id] = (c.stock[id] || 0) + 1;
}
// After a reload the guests are gone: gives back what was put aside for them.
export function settle(c, farm, milkMax) { const l = Object.entries(c.held).flatMap(([id, n]) => Array(n).fill(id)); if (l.length) giveBack(c, farm, l, milkMax); return l.length; }

// The bill: the price, and the tip for being quick and for the flowers on the table.
export function bill(c, table, items, waited) {
  const price = items.reduce((a, id) => a + priceOf(id), 0), v = c.vases[table], stars = v ? D.bouquet(v.items).stars : 0;
  const quick = waited <= QUICK ? QUICK_TIP : waited <= OKAY ? OKAY_TIP : 0, tip = Math.round(price * (quick + stars * STAR_TIP));
  return { price, tip, total: price + tip, quick, stars };
}
// They pay. people = how many guests the flowers were enjoyed by. wilted = the bouquet on the table is over now. gold = the café has just earned its price back.
export function pay(c, table, items, waited, people = 1) {
  const b = bill(c, table, items, waited), v = c.vases[table]; let wilted = false;
  unhold(c, items); c.earned += b.total; c.served += people;
  if (v && (v.left -= people) <= 0) { c.vases[table] = null; wilted = true; }
  const gold = !c.gold && c.earned >= COST; if (gold) c.gold = true;
  return { ...b, wilted, gold };
}

// Why this bouquet can't go in a vase, or null when it fits.
export const vaseProblem = b => !b ? 'Bring a wrapped S bouquet' : b.items.length > VASE_MAX ? `Too big. The vase holds an S bouquet: ${VASE_MIN} to ${VASE_MAX} flowers` : b.items.length < VASE_MIN ? `It needs ${VASE_MIN} flowers or more` : null;
export const putVase = (c, i, b) => { c.vases[i] = { items: b.items, paper: b.paper, left: VASE_GUESTS }; };

// Turns an untrusted save into a valid one. Unknown ids and bad numbers are dropped.
const whole = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : lo;
export function clean(raw) {
  const c = fresh(); if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return c;
  c.open = raw.open === true; c.choco = whole(raw.choco, 0, CHOCO_MAX); c.earned = whole(raw.earned, 0, 1e12); c.served = whole(raw.served, 0, 1e9); c.gold = c.earned >= COST;
  const ids = [...pastryIds(), ...Object.keys(DRINKS)]; if (Array.isArray(raw.off)) c.off = ids.filter(id => raw.off.includes(id));
  let room = CASE_MAX;
  for (const id of pastryIds()) { const n = whole(raw.stock?.[id], 0, room); if (n) { c.stock[id] = n; room -= n; } }
  for (const id of ids) { const n = whole(raw.held?.[id], 0, 12); if (n) c.held[id] = n; }
  c.vases = TABLES.map((_, i) => {
    const v = raw.vases?.[i]; if (!v || !Array.isArray(v.items)) return null;
    const items = v.items.filter(x => x && typeof x.id === 'string' && D.BY_ID[x.id] && (x.src === 'g' || x.src === 's')).slice(0, VASE_MAX).map(x => ({ id: x.id, src: x.src, ...(D.goodSpot(x.at) ? { at: [...x.at] } : {}) })), left = whole(v.left, 0, VASE_GUESTS);
    return items.length >= VASE_MIN && left ? { items, paper: D.PAPERS.some(p => p.id === v.paper) ? v.paper : 'kraft', left } : null;
  });
  return c;
}
