// Every number that balances the game lives in this file. No 3D code here.

import { freshExtra, cleanExtra } from './features-data.js';
export const RARITY = [
  { name: 'Common', color: '#6fbf4a' },
  { name: 'Uncommon', color: '#2f9bea' },
  { name: 'Rare', color: '#9b57e8' },
  { name: 'Epic', color: '#ec3f8f' },
  { name: 'Legendary', color: '#f2ab0c' }
];

// value = what a garden flower sells for on its own.
// floor = where the shop sells it. The shop price is worked out from value (see shopPrice).
const f = (id, name, many, rarity, value, floor, color) => ({ id, name, many, rarity, value, floor, color });
export const FLOWERS = [
  f('tulip', 'Tulip', 'tulips', 0, 11, 1, 'red'),
  f('crocus', 'Crocus', 'crocuses', 0, 7, 1, 'purple'),
  f('poppy', 'Poppy', 'poppies', 0, 8, 1, 'red'),
  f('marigold', 'Marigold', 'marigolds', 0, 10, 1, 'orange'),
  f('bluebell', 'Bluebell', 'bluebells', 0, 11, 1, 'blue'),
  f('daffodil', 'Daffodil', 'daffodils', 0, 13, 1, 'yellow'),
  f('carnation', 'Carnation', 'carnations', 0, 14, 1, 'pink'),
  f('cosmos', 'Cosmos', 'cosmos', 0, 15, 1, 'pink'),
  f('gerbera', 'Gerbera', 'gerberas', 1, 17, 1, 'orange'),
  f('sunflower', 'Sunflower', 'sunflowers', 1, 20, 1, 'yellow'),

  f('rose', 'Rose', 'roses', 1, 22, 2, 'red'),
  f('lavender', 'Lavender', 'lavenders', 1, 21, 2, 'purple'),
  f('hyacinth', 'Hyacinth', 'hyacinths', 1, 24, 2, 'pink'),
  f('iris', 'Iris', 'irises', 1, 25, 2, 'purple'),
  f('anemone', 'Anemone', 'anemones', 1, 27, 2, 'white'),
  f('mum', 'Chrysanthemum', 'chrysanthemums', 1, 28, 2, 'yellow'),
  f('lily', 'Lily', 'lilies', 2, 62, 2, 'white'),
  f('ranunculus', 'Ranunculus', 'ranunculus', 2, 63, 2, 'orange'),
  f('hydrangea', 'Hydrangea', 'hydrangeas', 2, 66, 2, 'blue'),
  f('peony', 'Peony', 'peonies', 2, 69, 2, 'pink'),

  f('calla', 'Calla lily', 'calla lilies', 2, 72, 3, 'white'),
  f('dahlia', 'Dahlia', 'dahlias', 2, 74, 3, 'red'),
  f('delphinium', 'Delphinium', 'delphiniums', 2, 77, 3, 'blue'),
  f('orchid', 'Orchid', 'orchids', 3, 119, 3, 'purple'),
  f('paradise', 'Bird of paradise', 'birds of paradise', 3, 122, 3, 'orange'),
  f('bluepoppy', 'Himalayan poppy', 'Himalayan poppies', 3, 130, 3, 'blue'),
  f('lotus', 'Lotus', 'lotuses', 3, 133, 3, 'pink'),
  f('protea', 'Protea', 'proteas', 3, 140, 3, 'pink'),
  f('blackrose', 'Black rose', 'black roses', 3, 154, 3, 'black'),
  f('daisy', 'Daisy', 'daisies', 4, 420, 3, 'white'),

  f('buttercup', 'Buttercup', 'buttercups', 0, 12, 4, 'yellow'),
  f('forgetme', 'Forget-me-not', 'forget-me-nots', 0, 13, 4, 'blue'),
  f('pansy', 'Pansy', 'pansies', 0, 16, 4, 'purple'),
  f('cornflower', 'Cornflower', 'cornflowers', 1, 20, 4, 'blue'),
  f('zinnia', 'Zinnia', 'zinnias', 1, 22, 4, 'red'),
  f('petunia', 'Petunia', 'petunias', 1, 25, 4, 'purple'),
  f('snapdragon', 'Snapdragon', 'snapdragons', 1, 29, 4, 'yellow'),
  f('foxglove', 'Foxglove', 'foxgloves', 2, 64, 4, 'pink'),
  f('camellia', 'Camellia', 'camellias', 2, 68, 4, 'red'),
  f('magnolia', 'Magnolia', 'magnolias', 2, 71, 4, 'white'),

  f('hibiscus', 'Hibiscus', 'hibiscus', 2, 76, 5, 'red'),
  f('plumeria', 'Plumeria', 'plumerias', 2, 78, 5, 'white'),
  f('anthurium', 'Anthurium', 'anthuriums', 2, 81, 5, 'red'),
  f('bougain', 'Bougainvillea', 'bougainvilleas', 2, 82, 5, 'pink'),
  f('bromeliad', 'Bromeliad', 'bromeliads', 2, 83, 5, 'orange'),
  f('tigerlily', 'Tiger lily', 'tiger lilies', 2, 85, 5, 'orange'),
  f('fuchsia', 'Fuchsia', 'fuchsias', 2, 88, 5, 'purple'),
  f('waterlily', 'Blue water lily', 'blue water lilies', 3, 122, 5, 'blue'),
  f('heliconia', 'Heliconia', 'heliconias', 3, 126, 5, 'orange'),
  f('passion', 'Passion flower', 'passion flowers', 3, 133, 5, 'purple'),

  f('star', 'Star flower', 'star flowers', 3, 161, 6, 'yellow'),
  f('moon', 'Moon flower', 'moon flowers', 3, 165, 6, 'blue'),
  f('heart', 'Heart blossom', 'heart blossoms', 3, 168, 6, 'pink'),
  f('rainbow', 'Rainbow rose', 'rainbow roses', 3, 175, 6, 'red'),
  f('snow', 'Snowflake flower', 'snowflake flowers', 3, 182, 6, 'white'),
  f('fire', 'Fire lily', 'fire lilies', 3, 186, 6, 'orange'),
  f('candy', 'Candy swirl', 'candy swirls', 3, 193, 6, 'pink'),
  f('butterfly', 'Butterfly flower', 'butterfly flowers', 3, 196, 6, 'blue'),
  f('crystal', 'Crystal flower', 'crystal flowers', 3, 203, 6, 'purple'),
  f('galaxy', 'Galaxy lily', 'galaxy lilies', 3, 217, 6, 'black'),

  f('coral', 'Coral flower', 'coral flowers', 3, 224, 7, 'red'),
  f('shell', 'Shell flower', 'shell flowers', 3, 224, 7, 'pink'),
  f('pearl', 'Pearl lily', 'pearl lilies', 3, 227, 7, 'white'),
  f('starfish', 'Starfish flower', 'starfish flowers', 3, 231, 7, 'orange'),
  f('jelly', 'Jellyfish flower', 'jellyfish flowers', 3, 234, 7, 'purple'),
  f('wave', 'Wave flower', 'wave flowers', 3, 234, 7, 'blue'),
  f('seaflower', 'Sea anemone', 'sea anemones', 3, 238, 7, 'pink'),
  f('clownfish', 'Clownfish flower', 'clownfish flowers', 3, 241, 7, 'orange'),
  f('octopus', 'Octopus flower', 'octopus flowers', 3, 241, 7, 'purple'),
  f('bubble', 'Bubble flower', 'bubble flowers', 3, 245, 7, 'blue'),

  f('cookie', 'Cookie flower', 'cookie flowers', 3, 248, 8, 'orange'),
  f('cherry', 'Cherry flower', 'cherry flowers', 3, 252, 8, 'red'),
  f('strawberry', 'Strawberry flower', 'strawberry flowers', 3, 252, 8, 'red'),
  f('popcorn', 'Popcorn flower', 'popcorn flowers', 3, 255, 8, 'yellow'),
  f('jellybean', 'Jelly bean flower', 'jelly bean flowers', 3, 259, 8, 'blue'),
  f('macaron', 'Macaron flower', 'macaron flowers', 3, 259, 8, 'purple'),
  f('donut', 'Donut flower', 'donut flowers', 3, 263, 8, 'pink'),
  f('cupcake', 'Cupcake flower', 'cupcake flowers', 3, 266, 8, 'pink'),
  f('icecream', 'Ice cream flower', 'ice cream flowers', 3, 266, 8, 'white'),
  f('chocolate', 'Chocolate rose', 'chocolate roses', 3, 270, 8, 'black'),

  f('sun', 'Little sun', 'little suns', 3, 273, 9, 'yellow'),
  f('cloud', 'Rainbow cloud', 'rainbow clouds', 3, 277, 9, 'pink'),
  f('thunder', 'Thunder flower', 'thunder flowers', 3, 280, 9, 'yellow'),
  f('saturn', 'Saturn flower', 'saturn flowers', 3, 284, 9, 'orange'),
  f('earth', 'Planet flower', 'planet flowers', 3, 287, 9, 'blue'),
  f('comet', 'Comet flower', 'comet flowers', 3, 287, 9, 'white'),
  f('ufo', 'UFO flower', 'UFO flowers', 3, 291, 9, 'purple'),
  f('rocket', 'Rocket flower', 'rocket flowers', 3, 294, 9, 'red'),
  f('aurora', 'Aurora lily', 'aurora lilies', 3, 301, 9, 'blue'),
  f('blackhole', 'Black hole flower', 'black hole flowers', 3, 308, 9, 'black')
];
const PURE = Object.fromEntries(FLOWERS.map(x => [x.id, x]));
// Mixed flowers: 'rose_iris' is the shape of a rose in the colours of an iris. The id says it all, so a mixed flower works
// everywhere a normal one does and is made the first time someone asks for it. mixNames holds the names the player gave.
export const mixNames = {};
const pure = id => typeof id === 'string' && Object.hasOwn(PURE, id) && id !== 'daisy';
export const mixId = (shape, colours) => pure(shape) && pure(colours) && shape !== colours ? `${shape}_${colours}` : null;
export const mixParts = id => { if (typeof id !== 'string') return null; const [a, b, more] = id.split('_'); return more === undefined && b && mixId(a, b) ? [a, b] : null; };
const MIXED = Object.create(null);
function mixed(id) {
  const m = mixParts(id); if (!m) return undefined;
  const [a, b] = m.map(x => PURE[x]), short = n => n.replace(/ flower$/, ''), own = `${short(b.name)} ${short(a.name).toLowerCase()}`; // like 'Bluebell sunflower'
  return { id, mix: m, get name() { return mixNames[id] || own; }, get many() { return this.name; }, rarity: Math.max(a.rarity, b.rarity), value: a.value + b.value, floor: Math.max(a.floor, b.floor), color: b.color };
}
// Sweets that go between the flowers on a stick: 'choco.dark.heart'. They're used like any flower. Cakes and muffins can join TREATS later.
export const CHOCO = { white: { name: 'White chocolate', value: 70 }, milk: { name: 'Milk chocolate', value: 80 }, dark: { name: 'Dark chocolate', value: 90 } };
export const SHAPES = { heart: 'heart', bar: 'bar', truffle: 'truffle', flower: 'flower' };
export const TREATS = Object.create(null);
for (const k in CHOCO) for (const s in SHAPES) { const name = `${CHOCO[k].name} ${SHAPES[s]}`; TREATS[`choco.${k}.${s}`] = { id: `choco.${k}.${s}`, name, many: name.toLowerCase() + 's', rarity: 2, value: CHOCO[k].value, floor: 1, color: 'brown', treat: ['choco', k, s] }; }
// From the bakery: muffins and little cakes, 'muffin.blueberry' or 'cake.lemon'. choco = it needs chocolate from the factory.
export const BAKES = {
  muffin: { name: 'muffin', many: 'muffins', value: 95, kinds: { vanilla: 'Vanilla', choco: 'Chocolate', blueberry: 'Blueberry', strawberry: 'Strawberry' } },
  cake: { name: 'cake', many: 'cakes', value: 140, kinds: { strawberry: 'Strawberry', choco: 'Chocolate', lemon: 'Lemon', rainbow: 'Rainbow' } },
  pastry: { name: 'pastry', many: 'pastries', value: 110, own: true, kinds: { croissant: 'Croissant', cinnamon: 'Cinnamon roll', donut: 'Jam donut', cookie: 'Cookie' } } // own = the kind is the whole name
};
for (const k in BAKES) for (const s in BAKES[k].kinds) { const b = BAKES[k], name = b.own ? b.kinds[s] : `${b.kinds[s]} ${b.name}`, id = `${k}.${s}`; TREATS[id] = { id, name, many: b.own ? b.kinds[s].toLowerCase() + 's' : `${b.kinds[s].toLowerCase()} ${b.many}`, rarity: s === 'rainbow' ? 3 : 2, value: b.value + (s === 'choco' ? 25 : s === 'rainbow' ? 40 : 0), floor: 1, color: 'brown', treat: [k, s] }; }
export const treatParts = id => typeof id === 'string' && TREATS[id]?.treat || null;
// From this much cocoa on, in percent.
export const chocoKind = cocoa => cocoa >= 60 ? 'dark' : cocoa >= 30 ? 'milk' : 'white';
export const BUNDLE = { flowers: 3, treats: 3, bonus: 1.25, full: 1.5 }; // this many of each make it a bundle, which sells for more. full = there's chocolate and something from the bakery in it
export const BY_ID = new Proxy(PURE, { get: (o, id) => Object.hasOwn(o, id) ? o[id] : typeof id === 'string' && id.includes('_') ? MIXED[id] ||= mixed(id) : typeof id === 'string' ? TREATS[id] : undefined });

export const HAND_MAX = 5;
export const BENCH_MAX = 40, TABLE_MAX = 60; // flowers in one bouquet, and loose flowers waiting on the table
export const WRAP_MIN = 3;
export const FLOOR_COST = [0, 0, 600, 5000, 15000, 40000, 100000, 200000, 400000, 750000]; // index = floor number
export const FLOOR_NAMES = ['', 'Everyday flowers', 'Garden favourites', 'Rare flowers', 'Cottage garden', 'Tropical flowers', 'Magic flowers', 'Ocean flowers', 'Sweet flowers', 'Space flowers'];
export const FLOORS = FLOOR_NAMES.length - 1;
export const START_MONEY = 40;

// Bouquet sizes: how many flowers each needs, and how much it multiplies the garden flowers' value.
export const SIZES = [
  { id: 'S', min: 3, mult: 1 },
  { id: 'M', min: 6, mult: 1.2 },
  { id: 'L', min: 10, mult: 1.45 },
  { id: 'XL', min: 15, mult: 1.75 },
  { id: 'XXL', min: 20, mult: 2.1 },
  { id: 'GIGA', min: 30, mult: 2.75 }
];
export const sizeIndex = n => Math.max(0, SIZES.findLastIndex(s => n >= s.min));

// style: plain, stripes, checks, bands, fade, zigzag or confetti. alt is its second colour.
export const PAPERS = [
  { id: 'kraft', name: 'Kraft', color: '#c99a66', ribbon: '#e0457b' },
  { id: 'mint', name: 'Mint', color: '#9ed9bf', ribbon: '#ffffff' },
  { id: 'pink', name: 'Pink', color: '#ffb3cd', ribbon: '#c2255c' },
  { id: 'sky', name: 'Sky', color: '#9fd0f5', ribbon: '#ffd23f' },
  { id: 'lemon', name: 'Lemon', color: '#ffe28a', ribbon: '#ef6a3a' },
  { id: 'night', name: 'Night', color: '#3b3566', ribbon: '#f2ab0c' },
  { id: 'candy', name: 'Candy stripes', color: '#ff7fac', alt: '#ffffff', style: 'stripes', ribbon: '#d6336c' },
  { id: 'sailor', name: 'Sailor stripes', color: '#2b4c8c', alt: '#ffffff', style: 'stripes', ribbon: '#e03e3e' },
  { id: 'picnic', name: 'Picnic checks', color: '#e8433f', alt: '#ffffff', style: 'checks', ribbon: '#4c9a4a' },
  { id: 'gingham', name: 'Blue gingham', color: '#7fb4ee', alt: '#eef7ff', style: 'checks', ribbon: '#ffffff' },
  { id: 'sunset', name: 'Sunset', color: '#ff6b81', alt: '#ffd166', style: 'fade', ribbon: '#ffffff' },
  { id: 'ocean', name: 'Ocean', color: '#1f6fb5', alt: '#8ff0e0', style: 'fade', ribbon: '#fff2b8' },
  { id: 'melon', name: 'Watermelon', color: '#3aa655', alt: '#ff6f7d', style: 'fade', ribbon: '#2b2b2b' },
  { id: 'bee', name: 'Honey bee', color: '#ffc928', alt: '#3a2a1d', style: 'bands', ribbon: '#ffffff' },
  { id: 'rainbow', name: 'Rainbow', color: '#ff5d5d', style: 'rainbow', ribbon: '#ffffff' },
  { id: 'party', name: 'Confetti', color: '#ffffff', style: 'confetti', ribbon: '#ff4f9a' },
  { id: 'zig', name: 'Zigzag', color: '#18a999', alt: '#eafff7', style: 'zigzag', ribbon: '#ff8a5c' },
  { id: 'gold', name: 'Gold foil', color: '#e0a21b', alt: '#ffe89a', style: 'stripes', ribbon: '#7a1f3d' }
];

export const UPGRADES = {
  growth: { name: 'Fertilizer', text: 'All flowers grow faster', costs: [150, 500, 1500, 5000, 15000] },
  plots: { name: 'Greener backyard', text: 'Room for 30 more flowers', costs: [300, 1500, 6000, 20000] },
  luck: { name: 'Lucky watering can', text: 'More rare flowers', costs: [400, 1500, 5000, 15000, 40000] },
  shoes: { name: 'Fast shoes', text: 'Walk faster', costs: [100, 400, 1200, 4000] }
};

export const walkSpeed = up => 6.5 * (1 + 0.1 * up.shoes);

// ---------- the backyard ----------
export const YARD = { x: 30, near: -16.5, far: -70 };
// Things flowers must not grow in: [x, z, radius]. The 3D world draws and blocks the same circles.
export const POND = [-17, -32, 6.4], FOUNTAIN = [0, -30, 1.3], GAZEBO = [0, -60, 4.2], BLANKET = [13, -45, 2.4], HIVES = [-24, -58, 1.9];
// The greenhouse where flowers are mixed: a big building behind the fence on the left of the garden. Its door is in the fence, from door[0] to door[1] along z.
export const GREENHOUSE = { x0: -44.4, x1: -30.4, z0: -34, z1: -18, door: [-28, -24] };
// Right of the garden: the farm with its barn, and behind it the windmill with the chocolate factory. gate = the opening in the fence.
export const FARM = { x0: 30.4, x1: 62, z0: -50, z1: -14, gate: [-36, -32], barn: { x0: 42, x1: 56, z0: -37, z1: -25, door: [-33.2, -28.8] } }; // the barn's door is on its garden side, at x0
export const MILL = { x: 16, z: -83, r: 7.5, gate: [14, 18] };
// The bakery behind the back fence on the left, with its own gate (x) and a field for the wheat: everything fits in BAKERY_LAND.
export const BAKERY = { x0: -26, x1: -14, z0: -88, z1: -78, gate: [-22, -18] }, BAKERY_LAND = { x0: -38, x1: -10, z0: -91, z1: -70 };
// The café, between the bakery and the windmill. door = the opening in its front wall (x, at z1).
export const CAFE = { x0: -7, x1: 5, z0: -88, z1: -79, gate: [-3, 1], door: [-2.3, .3] }, CAFE_LAND = { x0: -10, x1: 7.65, z0: -91, z1: -70 };
export const TREES = [[17, -28, 1.7], [-25, -19, 1.1], [26, -18, 1.2], [-26, -45, 1.3], [25, -52, 1.2], [18, -65, 1.25], [-14, -66, 1.15], [-9, -47, .95], [8, -20, .85]];
const maxSpots = 210;
export const spotCount = up => Math.min(maxSpots, 90 + 30 * up.plots);
export const SPOTS = (() => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; // same yard for everyone, every time
  const keepOut = [POND, FOUNTAIN, GAZEBO, BLANKET, HIVES, ...TREES.map(([x, z]) => [x, z, 1.5])], out = [];
  while (out.length < maxSpots) {
    const x = (r() * 2 - 1) * (YARD.x - 2), z = YARD.near + r() * (YARD.far - YARD.near + 2);
    if (Math.abs(x - pathX(z)) < 1.5 || keepOut.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + .5) || out.some(p => Math.hypot(p.x - x, p.z - z) < 1.35)) continue;
    out.push({ x, z });
  }
  return out;
})();
export function pathX(z) { return Math.sin((z + 14) * .13) * 3.2 * Math.min(1, (-14 - z) / 8) + (Math.abs(z + 30) < 7 ? 3 * Math.cos((z + 30) / 7 * Math.PI / 2) : 0); }

export const shopPrice = id => Math.max(3, Math.round(BY_ID[id].value * 0.35));

// A flower is { id, src } where src is 'g' (garden), 's' (bought) or 'u' (unpaid).
// Shop flowers never sell for more than they cost, so buying and reselling can't make money.
export const singlePrice = x => x.src === 'g' ? BY_ID[x.id].value : Math.floor(shopPrice(x.id) * 0.5);

export function bouquet(items) {
  const n = items.length, types = new Set(items.map(x => x.id)).size;
  let garden = 0, shop = 0;
  for (const x of items) x.src === 'g' ? garden += BY_ID[x.id].value : shop += shopPrice(x.id);
  const si = sizeIndex(n), size = SIZES[si].mult * (1 + 0.02 * Math.max(0, n - 1)), variety = 1 + 0.05 * Math.max(0, types - 1);
  const treats = items.filter(x => TREATS[x.id]).length, bundle = treats >= BUNDLE.treats && n - treats >= BUNDLE.flowers;
  // The bonus isn't for bought flowers, or buying and selling would make money.
  const has = t => items.some(x => TREATS[x.id] && (TREATS[x.id].treat[0] === 'choco') === t), bonus = !bundle ? 1 : has(true) && has(false) ? BUNDLE.full : BUNDLE.bonus;
  const price = Math.round(garden * size * variety * bonus + shop * 0.8);
  const best = items.reduce((m, x) => Math.max(m, BY_ID[x.id].rarity), 0);
  const points = n * 0.12 + types * 0.18 + best * 0.45;
  return { n, types, name: SIZES[si].id, next: SIZES[si + 1], garden, shop, size, variety, treats, bundle, bonus, price, stars: n ? Math.max(1, Math.min(5, Math.round(points + 0.5))) : 0 };
}

export function makeOrder(floors, rnd = Math.random) {
  const pool = FLOWERS.filter(x => x.floor <= floors && x.id !== 'daisy' && x.rarity <= floors);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const lines = [], used = new Set();
  const kinds = 1 + Math.floor(rnd() * Math.min(3, floors + 1));
  for (let i = 0; i < kinds; i++) {
    const x = pick(pool.filter(p => !used.has(p.id)));
    used.add(x.id);
    lines.push({ id: x.id, n: 1 + Math.floor(rnd() * 3) });
  }
  if (rnd() < 0.5 || kinds === 1) lines.push({ color: pick([...new Set(pool.map(p => p.color))]), n: 1 + Math.floor(rnd() * 2) });
  return lines;
}

export function orderMissing(lines, items) {
  const left = items.map(x => x.id), missing = [];
  const take = test => { const i = left.findIndex(test); if (i < 0) return false; left.splice(i, 1); return true; };
  for (const pass of [0, 1]) for (const l of lines) {
    if (!!l.color !== !!pass) continue;
    let need = l.n;
    while (need && take(id => l.id ? id === l.id : BY_ID[id].color === l.color)) need--;
    if (need) missing.push({ ...l, n: need });
  }
  return missing;
}
export const validOrder = o => Array.isArray(o) && o.length > 0 && o.every(l => l && l.n > 0 && (l.id ? !!BY_ID[l.id] : FLOWERS.some(f => f.color === l.color)));
// Which shop floors have what an order line asks for, e.g. "Floor 3" or "Floors 1–3, 5".
export const lineFloors = (l, floors) => { const a = l.id ? [BY_ID[l.id].floor] : [...new Set(ofColor(l.color, floors).map(x => x.floor))].sort((x, y) => x - y); if (a.length > 1 && a.length === floors) return 'Every open floor'; const runs = []; for (const f of a) { const r = runs.at(-1); if (r && f === r[1] + 1) r[1] = f; else runs.push([f, f]); } return a.length ? `Floor${a.length > 1 ? 's' : ''} ${runs.map(([x, y]) => x === y ? x : y === x + 1 ? `${x}, ${y}` : `${x}–${y}`).join(', ')}` : ''; };
export const lineText = l => l.id ? `${l.n} ${l.n > 1 ? BY_ID[l.id].many : BY_ID[l.id].name.toLowerCase()}` : `any ${l.n > 1 ? l.n + ' ' : ''}${l.color} flower${l.n > 1 ? 's' : ''}`;
// Flowers of one colour that you can get right now, cheapest first. The daisy is left out: it's far too valuable for this.
export const ofColor = (color, floors) => FLOWERS.filter(f => f.color === color && f.floor <= floors && f.id !== 'daisy').sort((a, b) => a.value - b.value);
// Online orders wait on the iPad until you accept or turn them down. They pay a little more, because you bring them outside.
export const ONLINE_MAX = 4, ONLINE_NAMES = ['Maya', 'Noam', 'Lior', 'Tal', 'Emma', 'Leo', 'Sofia', 'Adam', 'Yael', 'Omer', 'Mia', 'Daniel', 'Noa', 'Ben', 'Lily', 'Sam'];
export const newOnline = (floors, rnd = Math.random) => ({ name: ONLINE_NAMES[Math.floor(rnd() * ONLINE_NAMES.length)], order: makeOrder(floors, rnd) });
export const shipPay = items => { const b = bouquet(items); return Math.round(b.price * 1.75 + b.shop * 0.9 + 25); };
export const orderPay = items => { const b = bouquet(items); return Math.round(b.price * 1.5 + b.shop * 0.9 + 10); };

// How each rarity grows in the backyard. every = seconds between new ones, patch = how many come up together,
// share = the most of the yard it may fill. They add up to 1, so there is always a free spot waiting for the rare ones.
export const GROW = [
  { every: 7, patch: 4, share: 0.44 },
  { every: 7, patch: 2, share: 0.29 },
  { every: 12, patch: 1, share: 0.18 },
  { every: 55, patch: 1, share: 0.07 },
  { every: 840, patch: 1, share: 0.02 }
];
const growGap = (r, rnd) => GROW[r].every * (0.8 + rnd() * 0.4), room = (r, S) => Math.max(1, Math.floor(spotCount(S.up) * GROW[r].share));
export const newTimers = (rnd = Math.random) => GROW.map((_, r) => growGap(r, rnd));
export const growsYet = (x, S) => x.floor <= Math.max(3, S.floors || 1);

// Advances the garden by dt seconds. Returns the flowers that appeared.
// What features may change about the garden. grow = how fast (1 = normal), hide = ids that don't come up now, love = ids that come up more often.
export const nature = { grow: 1, hide: new Set(), love: new Set() };
export function growGarden(S, dt, rnd = Math.random) {
  const spots = spotCount(S.up), born = [], pick = a => a[Math.floor(rnd() * a.length)];
  for (let r = GROW.length - 1; r >= 0; r--) {
    const pool = FLOWERS.filter(x => x.rarity === r && growsYet(x, S) && !nature.hide.has(x.id)); if (!pool.length) continue;
    S.timers[r] -= dt * nature.grow / 0.85 ** (S.up.growth + (r >= 2 ? S.up.luck : 0));
    while (S.timers[r] <= 0) {
      S.timers[r] += growGap(r, rnd);
      const same = S.garden.filter(g => BY_ID[g.id].rarity === r), left = Math.min(room(r, S) - same.length, spots - S.garden.length); if (left <= 0) continue;
      // The floor with the fewest flowers outside goes first, then its flower with the fewest, so every open floor is always there.
      const least = (list, count) => { const n = list.map(count), low = Math.min(...n); return pick(list.filter((_, i) => n[i] === low)); };
      const loved = pool.filter(q => nature.love.has(q.id)), floor = least([...new Set((loved.length && rnd() < 0.5 ? loved : pool).map(x => x.floor))], f => same.filter(g => BY_ID[g.id].floor === f).length), x = least(pool.filter(q => q.floor === floor), q => same.filter(g => g.id === q.id).length);
      const taken = new Set(S.garden.map(g => g.spot)), free = [];
      for (let i = 0; i < spots; i++) if (!taken.has(i)) free.push(i);
      const first = SPOTS[pick(free)];
      free.sort((a, b) => Math.hypot(SPOTS[a].x - first.x, SPOTS[a].z - first.z) - Math.hypot(SPOTS[b].x - first.x, SPOTS[b].z - first.z));
      for (const spot of free.slice(0, Math.min(left, GROW[r].patch))) { const g = { id: x.id, spot }; S.garden.push(g); born.push(g); }
    }
  }
  return born;
}
// Gardens saved before each rarity had its own share could be almost all epic. Takes out what's over, so the mix can grow in.
function thinOut(S) { const n = GROW.map(() => 0); S.garden = S.garden.filter(g => ++n[BY_ID[g.id].rarity] <= room(BY_ID[g.id].rarity, S)); }

// Bouquets you've made, newest first. While you hold one, it's the first in the list.
// ---------- the auction house ----------
export const AUCTION_COST = 50000, AUCTION_WAIT = 5 * 60 * 1000, AUCTION_LOW = 0.8, AUCTION_HIGH = 2.5; // the worst and best an auction can do, next to the cashier's price
const roundBid = v => { const s = v < 100 ? 1 : v < 1000 ? 5 : v < 10000 ? 50 : v < 100000 ? 250 : 1000; return Math.round(v / s) * s; };
// What the highest bidder pays. worth = the cashier's price. Mostly more than that, now and then a little less.
export function auctionPrice(items, rnd = Math.random) {
  const b = bouquet(items), worth = b.price, luck = rnd(), r = rnd(), bad = 0.27 - Math.min(0.12, b.types * 0.006); // a good mix brings more people who want it
  const k = luck < bad ? AUCTION_LOW + r * 0.17 : luck < 0.74 ? 1.05 + r * 0.55 : luck < 0.95 ? 1.6 + r * 0.45 : 2.05 + r * 0.45;
  return Math.min(Math.floor(worth * AUCTION_HIGH), Math.max(Math.ceil(worth * AUCTION_LOW), roundBid(worth * k)));
}
// The bids on the way there, from about half the price up to the last one.
export function auctionBids(worth, final, rnd = Math.random) {
  const n = 9 + Math.floor(rnd() * 5), from = Math.max(1, Math.min(final - 1, worth * 0.5)), out = [];
  for (let i = 0; i < n - 1; i++) { const v = roundBid(from + (final - from) * ((i + rnd() * 0.5) / n)); if (v > (out.at(-1) || 0) && v < final) out.push(v); }
  return [...out, final];
}

// ---------- the art gallery ----------
export const GALLERY_COST = 10000, GALLERY_SPOTS = 9; // the last spot is the big pedestal in the middle
const FIRST = ['Velvet', 'Golden', 'Dreamy', 'Midnight', 'Summer', 'Wild', 'Royal', 'Secret', 'Gentle', 'Morning'], LAST = ['Dream', 'Song', 'Waltz', 'Story', 'Magic', 'Sunrise', 'Parade', 'Whisper'];
// A name for a bouquet, always the same one for the same flowers: "Velvet Orchid Waltz".
export function exhibitName(items) {
  const top = items.reduce((a, x) => BY_ID[x.id].value > BY_ID[a.id].value ? x : a, items[0]); let h = items.length; for (const x of items) for (const c of x.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${FIRST[h % FIRST.length]} ${BY_ID[top.id].name} ${LAST[(h >>> 5) % LAST.length]}`;
}
// What one visitor leaves in the tip box. Grows slowly with what's on show, so selling bouquets stays the main thing.
export const galleryTip = G => { const worth = G.show.reduce((s, m) => s + (m ? bouquet(m.items).price : 0), 0); return worth ? Math.round(5 + .5 * Math.sqrt(worth)) : 0; };
const tidyName = n => typeof n === 'string' ? n.replace(/[^\p{L}\p{N} .,!?'’&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28) : '';
export const nameExhibit = (m, name) => { const n = tidyName(name); if (n && n !== exhibitName(m.items)) m.name = n; else delete m.name; };

export const MADE_MAX = 12;
export function remember(S) { S.made = [{ items: S.bouquet.items, paper: S.bouquet.paper }, ...S.made].slice(0, MADE_MAX); }

export function newGame() {
  const S = {
    v: 1, money: START_MONEY, floors: 1, hand: [], table: [], bench: [], bouquet: null, made: [], orders: [null, null], online: { list: [], riders: [null, null] }, paper: 'kraft',
    garden: [], timers: newTimers(), up: { growth: 0, plots: 0, luck: 0, shoes: 0 },
    extra: freshExtra(), auction: { open: false, next: 0, lot: null }, gallery: { open: false, tips: 0, show: Array(GALLERY_SPOTS).fill(null) }, book: {}, tut: 0, stats: { earned: 0, sold: 0, orders: 0, best: 0 },
    set: { sound: true, look: 1, quality: 'auto' }, time: Date.now()
  };
  growGarden(S, 150);
  S.garden = S.garden.filter(g => g.id !== 'daisy');
  return S;
}

// Where you put a flower in a bouquet: at = [x, z], how far it leans right and to the front. 0 = the middle, 1 = the edge.
export const tidy = v => Math.round(v * 100) / 100, goodSpot = at => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && Math.hypot(...at) <= 1.02;
export const place = (items, spots) => items.map((x, i) => ({ ...x, at: spots[i].map(tidy) }));
// A bouquet that was being auctioned when the game closed.
const lotOf = (raw, m) => { if (!m) return null; const worth = bouquet(m.items).price, f = raw.final; return { ...m, worth, final: Number.isFinite(f) ? Math.min(Math.floor(worth * AUCTION_HIGH), Math.max(Math.ceil(worth * AUCTION_LOW), Math.floor(f))) : worth }; };
// Takes only what belongs in a save, with the right kind of value. Backup codes can come from anyone, so nothing in them is trusted.
export function cleanSave(raw) {
  if (!raw || raw.v !== 1 || !Number.isFinite(raw.money) || raw.money < 0) return null;
  const num = (x, lo, hi, or = lo) => Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.floor(x))) : or, arr = x => Array.isArray(x) ? x : [], PAPER = id => PAPERS.some(p => p.id === id) ? id : 'kraft';
  const items = (a, max) => arr(a).filter(x => x && BY_ID[x.id] && ['g', 's'].includes(x.src)).slice(0, max).map(x => ({ id: x.id, src: x.src, ...(goodSpot(x.at) ? { at: x.at.map(tidy) } : {}) }));
  const pack = m => { const l = items(m?.items, BENCH_MAX); return l.length ? { items: l, paper: PAPER(m.paper), ...(Number.isFinite(m.sold) ? { sold: num(m.sold, 0, 1e12) } : {}), ...(m.shown === true ? { shown: true } : {}), ...(tidyName(m.name) ? { name: tidyName(m.name) } : {}) } : null; };
  const order = o => o && validOrder(o.order) ? { order: o.order.slice(0, 5).map(l => ({ ...(l.id ? { id: l.id } : { color: l.color }), n: num(l.n, 1, 9) })), ...(ONLINE_NAMES.includes(o.name) ? { name: o.name } : {}) } : null, named = o => { const q = order(o); return q && { name: ONLINE_NAMES[0], ...q }; };
  const base = newGame(), set = raw.set || {}, stats = raw.stats || {};
  return {
    v: 1, money: num(raw.money, 0, 1e12), floors: num(raw.floors, 1, FLOORS), hand: items(raw.hand, HAND_MAX), table: items(raw.table, TABLE_MAX), bench: items(raw.bench, BENCH_MAX), bouquet: pack(raw.bouquet), made: arr(raw.made).map(pack).filter(Boolean).slice(0, MADE_MAX), paper: PAPER(raw.paper),
    orders: [0, 1].map(i => order(raw.orders?.[i])), online: { list: arr(raw.online?.list).map(named).filter(Boolean).slice(0, ONLINE_MAX), riders: [0, 1].map(i => named(raw.online?.riders?.[i])) },
    extra: cleanExtra(raw.extra), auction: { open: raw.auction?.open === true, next: num(raw.auction?.next, 0, Date.now() + AUCTION_WAIT), lot: lotOf(raw.auction?.lot, pack(raw.auction?.lot)) },
    gallery: { open: raw.gallery?.open === true, tips: num(raw.gallery?.tips, 0, 1e9), show: base.gallery.show.map((_, i) => pack(raw.gallery?.show?.[i])) },
    garden: base.garden, timers: base.timers, up: Object.fromEntries(Object.entries(UPGRADES).map(([k, u]) => [k, num(raw.up?.[k], 0, u.costs.length)])),
    book: Object.fromEntries(FLOWERS.map(f => [f.id, num(raw.book?.[f.id], 0, 1e9)]).filter(x => x[1])), tut: num(raw.tut, 0, 99), metAdy: !!raw.metAdy,
    stats: Object.fromEntries(Object.keys(base.stats).map(k => [k, num(stats[k], 0, 1e12)])), set: { sound: set.sound !== false, look: [.6, 1, 1.5].includes(set.look) ? set.look : 1, quality: ['auto', 'high', 'low'].includes(set.quality) ? set.quality : 'auto' }, time: Date.now()
  };
}

export function loadGame(raw) {
  const base = newGame();
  if (!raw || raw.v !== 1) return base;
  const S = { ...base, ...raw, up: { ...base.up, ...raw.up }, stats: { ...base.stats, ...raw.stats }, set: { ...base.set, ...raw.set }, timers: base.timers };
  const old = !Array.isArray(raw.timers); if (!old) S.timers = base.timers.map((t, r) => Number.isFinite(raw.timers[r]) ? raw.timers[r] : t);
  const known = x => BY_ID[x.id];
  S.garden = S.garden.filter(known); if (old) { thinOut(S); growGarden(S, 300); } S.bench = S.bench.filter(known); S.table = S.table.filter(known);
  S.hand = S.hand.filter(x => known(x) && x.src !== 'u'); // unpaid flowers go back on the shelf
  S.made = S.made.map(m => ({ ...m, items: m.items.filter(known) })).filter(m => m.items.length);
  S.extra = cleanExtra(raw.extra);
  S.auction = { ...base.auction, ...raw.auction }; S.auction.next = Math.min(S.auction.next || 0, Date.now() + AUCTION_WAIT); { const m = S.auction.lot, items = m?.items?.filter(known); S.auction.lot = items?.length ? lotOf(m, { ...m, items }) : null; }
  S.gallery = { ...base.gallery, ...raw.gallery }; S.gallery.show = base.gallery.show.map((_, i) => { const m = S.gallery.show?.[i], items = m?.items?.filter(known); return items?.length ? { ...m, items } : null; });
  for (const l of [S.hand, S.bench, S.bouquet?.items || [], ...S.made.map(m => m.items), ...S.gallery.show.map(m => m?.items || [])]) for (const x of l) if (x.at && !goodSpot(x.at)) delete x.at;
  if (S.bouquet && !S.made.length) remember(S);
  // Customers whose order you accepted are still waiting when you come back.
  const keep = a => [0, 1].map(i => { const o = a?.[i]; return o && validOrder(o.order) ? o : null; });
  S.orders = keep(S.orders); S.online = { list: (S.online?.list || []).filter(o => o && validOrder(o.order)).slice(0, ONLINE_MAX), riders: keep(S.online?.riders) };
  // The garden keeps growing for up to 10 minutes while you're away.
  growGarden(S, Math.max(0, Math.min(600, (Date.now() - S.time) / 1000)));
  return S;
}
