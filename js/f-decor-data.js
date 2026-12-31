// Decorating the shop: what is saved, what things cost, and the rules for buying and using them.
// No drawing in here, so the tests can run without a browser.

// Every id is unique across the four kinds, so one list of owned ids can hold them all.
export const WALLS = [
  { id: 'w-pink', name: 'Pink', price: 0 },
  { id: 'w-mint', name: 'Mint', price: 500 },
  { id: 'w-sky', name: 'Sky blue', price: 1000 },
  { id: 'w-lavender', name: 'Lavender', price: 1500 },
  { id: 'w-lemon', name: 'Lemon', price: 2000 },
  { id: 'w-stripes', name: 'Stripes', price: 3000 },
  { id: 'w-dots', name: 'Polka dots', price: 4000 },
  { id: 'w-flowers', name: 'Flowers', price: 6000 },
];
export const FLOORS = [
  { id: 'f-tiles', name: 'Tiles', price: 0 },
  { id: 'f-wood', name: 'Light wood', price: 800 },
  { id: 'f-darkwood', name: 'Dark wood', price: 1500 },
  { id: 'f-checks', name: 'Black and white', price: 2500 },
  { id: 'f-hexes', name: 'Pastel hexagons', price: 3500 },
  { id: 'f-marble', name: 'Marble', price: 6000 },
  { id: 'f-grass', name: 'Grass', price: 10000 },
];
// The round ceiling lamps of the ground floor. Warm white is what they are now.
export const LIGHTS = [
  { id: 'l-warm', name: 'Warm white', price: 0 },
  { id: 'l-pink', name: 'Pink glow', price: 1000 },
  { id: 'l-blue', name: 'Blue glow', price: 2500 },
  { id: 'l-rainbow', name: 'Rainbow', price: 5000 },
];

// Furniture is switched on or off. `rects` are the floor places it stands on (metres, x and z), and
// each one becomes a collider while the thing is on. `hang` things have no footprint.
// The rects are checked by the tests: they must not touch each other, the fixed things or the way in.
export const FURNITURE = [
  { id: 'sofas', name: 'Two sofas', price: 6000, rects: [{ x0: -8.6, x1: -6, z0: -9.6, z1: -8.4 }, { x0: 5.4, x1: 7.8, z0: -9.6, z1: -8.4 }] },
  { id: 'rug', name: 'Round rug', price: 700, rects: [], round: { x: 6.5, z: 1.5, r: 1.2 } },
  { id: 'plant', name: 'Big plant', price: 1500, rects: [{ x0: -11.4, x1: -9.8, z0: 8, z1: 9.6 }] },
  { id: 'table', name: 'Table for two', price: 2800, rects: [{ x0: -3.9, x1: -2.3, z0: 6, z1: 7.8 }] },
  { id: 'lamp', name: 'Floor lamp', price: 2000, rects: [{ x0: -5.65, x1: -5.15, z0: -8.85, z1: -8.35 }] },
  { id: 'shelf', name: 'Bookshelf', price: 3600, rects: [{ x0: -4.6, x1: -2.6, z0: -9.9, z1: -9.1 }] },
  { id: 'catbed', name: 'Cat bed', price: 900, rects: [{ x0: -10.4, x1: -9, z0: -9.8, z1: -8.6 }] },
  { id: 'garland', name: 'Flower garland', price: 1200, rects: [], hang: true },
  { id: 'fountain', name: 'Small fountain', price: 15000, rects: [{ x0: 6.5, x1: 7.9, z0: -7.1, z1: -5.7 }] },
];

// Things that are already in the shop, and the way in. Furniture must stay clear of all of them.
export const FIXED = [
  { name: 'stairs up', x0: -10.5, x1: -9, z0: -4, z1: 5 },
  { name: 'mirror', x0: -12, x1: -11.5, z0: -7.6, z1: -6.4 },
  { name: 'shelf west 1', x0: -7.85, x1: -5.95, z0: 3.4, z1: 4.6 },
  { name: 'shelf west 2', x0: -7.85, x1: -5.95, z0: -0.6, z1: 0.6 },
  { name: 'shelf west 3', x0: -7.85, x1: -5.95, z0: -4.6, z1: -3.4 },
  { name: 'shelf middle 1', x0: -4.85, x1: -2.95, z0: 3.4, z1: 4.6 },
  { name: 'shelf middle 2', x0: -4.85, x1: -2.95, z0: -0.6, z1: 0.6 },
  { name: 'shelf middle 3', x0: -4.85, x1: -2.95, z0: -4.6, z1: -3.4 },
  { name: 'shelf east 1', x0: 3.15, x1: 5.05, z0: 3.4, z1: 4.6 },
  { name: 'shelf east 2', x0: 3.15, x1: 5.05, z0: .2, z1: 1.4 },
  { name: 'shelf east 3', x0: 3.15, x1: 5.05, z0: -2.99, z1: -1.81 },
  { name: 'shelf east 4', x0: 3.15, x1: 5.05, z0: -6.2, z1: -5 },
  { name: 'workbench', x0: 6.7, x1: 9.7, z0: -4.7, z1: -3.3 },
  { name: 'cashier', x0: 8.4, x1: 12, z0: 2.9, z1: 7.6 },
  { name: 'lift', x0: 8.7, x1: 11.3, z0: -10, z1: -9.4 },
  { name: 'customers waiting A', x0: -6, x1: -4.4, z0: 7.6, z1: 8.8 },
  { name: 'customers waiting B', x0: -8.6, x1: -7, z0: 7.6, z1: 8.8 },
  { name: 'basket', x0: 2.6, x1: 3.4, z0: 8.4, z1: 9.2 },
  { name: 'way in from the street and the garden', x0: -2, x1: 2, z0: -10, z1: 10 },
];
// The decorating desk next to the street door.
export const DESK = { x0: 4.4, x1: 5.6, z0: 8.3, z1: 9.1 };
export const DESK_AT = [5, 8.7];

export const FREE = ['w-pink', 'f-tiles', 'l-warm'];
const ALL = [...WALLS, ...FLOORS, ...LIGHTS, ...FURNITURE];
export const find = id => (typeof id === 'string' ? ALL.find(x => x.id === id) : undefined) || null;
export const kindOf = id => {
  if (WALLS.some(x => x.id === id)) return 'wall';
  if (FLOORS.some(x => x.id === id)) return 'floor';
  if (LIGHTS.some(x => x.id === id)) return 'light';
  if (FURNITURE.some(x => x.id === id)) return 'furn';
  return null;
};
export const priceOf = id => find(id)?.price ?? null;

// The save as it starts: the free pink walls, tiles and warm white, and nothing switched on.
export const fresh = () => ({ wall: 'w-pink', floor: 'f-tiles', light: 'l-warm', owned: [...FREE], on: [] });

// raw comes from a save or a backup code, so nothing in it is trusted. Always gives back something valid.
export function clean(raw) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const owned = [...new Set([...FREE, ...(Array.isArray(r.owned) ? r.owned.slice(0, 200) : []).filter(id => kindOf(id))])];
  const pick = (kind, v) => (typeof v === 'string' && owned.includes(v) && kindOf(v) === kind ? v : FREE.find(id => kindOf(id) === kind));
  const on = [...new Set(Array.isArray(r.on) ? r.on.slice(0, 200) : [])].filter(id => kindOf(id) === 'furn' && owned.includes(id));
  return { wall: pick('wall', r.wall), floor: pick('floor', r.floor), light: pick('light', r.light), owned, on };
}

// Where a card's button says what it does: 'buy' (not owned yet), 'use', 'inuse', or 'take' (furniture on).
export function cardState(d, id) {
  const kind = kindOf(id);
  if (!kind) return null;
  if (!d.owned.includes(id)) return 'buy';
  if (kind === 'furn') return d.on.includes(id) ? 'take' : 'use';
  return d[{ wall: 'wall', floor: 'floor', light: 'light' }[kind]] === id ? 'inuse' : 'use';
}

// null when the thing can be bought, otherwise why not.
export function buyProblem(d, id, money) {
  if (!find(id)) return 'unknown';
  if (d.owned.includes(id)) return 'owned';
  if (priceOf(id) > money) return 'poor';
  return null;
}

// Puts a thing to use: a wall, floor or light replaces the one before; furniture is switched on.
// Only things the player owns can be used. Gives back a new save.
export function use(d, id) {
  const kind = kindOf(id);
  if (!kind || !d.owned.includes(id)) return d;
  if (kind === 'furn') return { ...d, on: d.on.includes(id) ? d.on : [...d.on, id] };
  return { ...d, [{ wall: 'wall', floor: 'floor', light: 'light' }[kind]]: id };
}

// Buying: the thing is owned and used at once. The money is taken by the caller. Gives back a new save.
export function buy(d, id) {
  return use({ ...d, owned: d.owned.includes(id) ? d.owned : [...d.owned, id] }, id);
}

// Takes furniture away again (it stays owned, so it can be put back).
export function take(d, id) {
  return { ...d, on: d.on.filter(x => x !== id) };
}

// The places the furniture stands on, in order, for the drawing side and the tests.
export const footprints = id => find(id)?.rects || [];
