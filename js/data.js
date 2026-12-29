// Every number that balances the game lives in this file. No 3D code here.

export const RARITY = [
  { name: 'Common', color: '#6fbf4a' },
  { name: 'Uncommon', color: '#2f9bea' },
  { name: 'Rare', color: '#9b57e8' },
  { name: 'Epic', color: '#ec3f8f' },
  { name: 'Legendary', color: '#f2ab0c' }
];

// value = what a garden flower sells for on its own. every = seconds between garden spawns.
// floor = where the shop sells it. The shop price is worked out from value (see shopPrice).
const f = (id, name, many, rarity, value, every, floor, color) => ({ id, name, many, rarity, value, every, floor, color });
export const FLOWERS = [
  f('tulip', 'Tulip', 'tulips', 0, 15, 10, 1, 'red'),
  f('crocus', 'Crocus', 'crocuses', 0, 10, 25, 1, 'purple'),
  f('poppy', 'Poppy', 'poppies', 0, 12, 30, 1, 'red'),
  f('marigold', 'Marigold', 'marigolds', 0, 14, 35, 1, 'orange'),
  f('bluebell', 'Bluebell', 'bluebells', 0, 16, 40, 1, 'blue'),
  f('daffodil', 'Daffodil', 'daffodils', 0, 18, 45, 1, 'yellow'),
  f('carnation', 'Carnation', 'carnations', 0, 20, 50, 1, 'pink'),
  f('cosmos', 'Cosmos', 'cosmos', 0, 22, 60, 1, 'pink'),
  f('gerbera', 'Gerbera', 'gerberas', 1, 30, 50, 1, 'orange'),
  f('sunflower', 'Sunflower', 'sunflowers', 1, 35, 55, 1, 'yellow'),

  f('rose', 'Rose', 'roses', 1, 40, 30, 2, 'red'),
  f('lavender', 'Lavender', 'lavenders', 1, 38, 60, 2, 'purple'),
  f('hyacinth', 'Hyacinth', 'hyacinths', 1, 42, 65, 2, 'pink'),
  f('iris', 'Iris', 'irises', 1, 45, 70, 2, 'purple'),
  f('anemone', 'Anemone', 'anemones', 1, 48, 75, 2, 'white'),
  f('mum', 'Chrysanthemum', 'chrysanthemums', 1, 50, 80, 2, 'yellow'),
  f('lily', 'Lily', 'lilies', 2, 95, 110, 2, 'white'),
  f('ranunculus', 'Ranunculus', 'ranunculus', 2, 100, 130, 2, 'orange'),
  f('hydrangea', 'Hydrangea', 'hydrangeas', 2, 110, 120, 2, 'blue'),
  f('peony', 'Peony', 'peonies', 2, 120, 90, 2, 'pink'),

  f('calla', 'Calla lily', 'calla lilies', 2, 130, 160, 3, 'white'),
  f('dahlia', 'Dahlia', 'dahlias', 2, 140, 150, 3, 'red'),
  f('delphinium', 'Delphinium', 'delphiniums', 2, 150, 180, 3, 'blue'),
  f('orchid', 'Orchid', 'orchids', 3, 350, 240, 3, 'purple'),
  f('paradise', 'Bird of paradise', 'birds of paradise', 3, 380, 300, 3, 'orange'),
  f('bluepoppy', 'Himalayan poppy', 'Himalayan poppies', 3, 420, 330, 3, 'blue'),
  f('lotus', 'Lotus', 'lotuses', 3, 450, 360, 3, 'pink'),
  f('protea', 'Protea', 'proteas', 3, 500, 420, 3, 'pink'),
  f('blackrose', 'Black rose', 'black roses', 3, 600, 480, 3, 'black'),
  f('daisy', 'Daisy', 'daisies', 4, 3000, 840, 3, 'white'),

  f('buttercup', 'Buttercup', 'buttercups', 0, 17, 45, 4, 'yellow'),
  f('forgetme', 'Forget-me-not', 'forget-me-nots', 0, 19, 50, 4, 'blue'),
  f('pansy', 'Pansy', 'pansies', 0, 23, 60, 4, 'purple'),
  f('cornflower', 'Cornflower', 'cornflowers', 1, 36, 75, 4, 'blue'),
  f('zinnia', 'Zinnia', 'zinnias', 1, 40, 80, 4, 'red'),
  f('petunia', 'Petunia', 'petunias', 1, 44, 85, 4, 'purple'),
  f('snapdragon', 'Snapdragon', 'snapdragons', 1, 52, 90, 4, 'yellow'),
  f('foxglove', 'Foxglove', 'foxgloves', 2, 105, 170, 4, 'pink'),
  f('camellia', 'Camellia', 'camellias', 2, 115, 180, 4, 'red'),
  f('magnolia', 'Magnolia', 'magnolias', 2, 125, 190, 4, 'white'),

  f('hibiscus', 'Hibiscus', 'hibiscus', 2, 145, 210, 5, 'red'),
  f('plumeria', 'Plumeria', 'plumerias', 2, 155, 220, 5, 'white'),
  f('anthurium', 'Anthurium', 'anthuriums', 2, 165, 230, 5, 'red'),
  f('bougain', 'Bougainvillea', 'bougainvilleas', 2, 170, 240, 5, 'pink'),
  f('bromeliad', 'Bromeliad', 'bromeliads', 2, 175, 250, 5, 'orange'),
  f('tigerlily', 'Tiger lily', 'tiger lilies', 2, 185, 260, 5, 'orange'),
  f('fuchsia', 'Fuchsia', 'fuchsias', 2, 195, 270, 5, 'purple'),
  f('waterlily', 'Blue water lily', 'blue water lilies', 3, 370, 460, 5, 'blue'),
  f('heliconia', 'Heliconia', 'heliconias', 3, 400, 490, 5, 'orange'),
  f('passion', 'Passion flower', 'passion flowers', 3, 440, 520, 5, 'purple'),

  f('star', 'Star flower', 'star flowers', 3, 640, 600, 6, 'yellow'),
  f('moon', 'Moon flower', 'moon flowers', 3, 680, 610, 6, 'blue'),
  f('heart', 'Heart blossom', 'heart blossoms', 3, 720, 620, 6, 'pink'),
  f('rainbow', 'Rainbow rose', 'rainbow roses', 3, 780, 635, 6, 'red'),
  f('snow', 'Snowflake flower', 'snowflake flowers', 3, 830, 650, 6, 'white'),
  f('fire', 'Fire lily', 'fire lilies', 3, 880, 660, 6, 'orange'),
  f('candy', 'Candy swirl', 'candy swirls', 3, 930, 670, 6, 'pink'),
  f('butterfly', 'Butterfly flower', 'butterfly flowers', 3, 980, 680, 6, 'blue'),
  f('crystal', 'Crystal flower', 'crystal flowers', 3, 1050, 695, 6, 'purple'),
  f('galaxy', 'Galaxy lily', 'galaxy lilies', 3, 1200, 710, 6, 'black'),

  f('coral', 'Coral flower', 'coral flowers', 3, 1250, 712, 7, 'red'),
  f('shell', 'Shell flower', 'shell flowers', 3, 1280, 714, 7, 'pink'),
  f('pearl', 'Pearl lily', 'pearl lilies', 3, 1310, 716, 7, 'white'),
  f('starfish', 'Starfish flower', 'starfish flowers', 3, 1340, 718, 7, 'orange'),
  f('jelly', 'Jellyfish flower', 'jellyfish flowers', 3, 1370, 720, 7, 'purple'),
  f('wave', 'Wave flower', 'wave flowers', 3, 1400, 722, 7, 'blue'),
  f('seaflower', 'Sea anemone', 'sea anemones', 3, 1430, 724, 7, 'pink'),
  f('clownfish', 'Clownfish flower', 'clownfish flowers', 3, 1460, 726, 7, 'orange'),
  f('octopus', 'Octopus flower', 'octopus flowers', 3, 1490, 728, 7, 'purple'),
  f('bubble', 'Bubble flower', 'bubble flowers', 3, 1520, 730, 7, 'blue'),

  f('cookie', 'Cookie flower', 'cookie flowers', 3, 1560, 732, 8, 'orange'),
  f('cherry', 'Cherry flower', 'cherry flowers', 3, 1590, 734, 8, 'red'),
  f('strawberry', 'Strawberry flower', 'strawberry flowers', 3, 1620, 736, 8, 'red'),
  f('popcorn', 'Popcorn flower', 'popcorn flowers', 3, 1650, 738, 8, 'yellow'),
  f('jellybean', 'Jelly bean flower', 'jelly bean flowers', 3, 1680, 740, 8, 'blue'),
  f('macaron', 'Macaron flower', 'macaron flowers', 3, 1710, 742, 8, 'purple'),
  f('donut', 'Donut flower', 'donut flowers', 3, 1740, 744, 8, 'pink'),
  f('cupcake', 'Cupcake flower', 'cupcake flowers', 3, 1770, 746, 8, 'pink'),
  f('icecream', 'Ice cream flower', 'ice cream flowers', 3, 1800, 748, 8, 'white'),
  f('chocolate', 'Chocolate rose', 'chocolate roses', 3, 1850, 750, 8, 'black'),

  f('sun', 'Little sun', 'little suns', 3, 1900, 752, 9, 'yellow'),
  f('cloud', 'Rainbow cloud', 'rainbow clouds', 3, 1940, 754, 9, 'pink'),
  f('thunder', 'Thunder flower', 'thunder flowers', 3, 1980, 756, 9, 'yellow'),
  f('saturn', 'Saturn flower', 'saturn flowers', 3, 2020, 758, 9, 'orange'),
  f('earth', 'Planet flower', 'planet flowers', 3, 2060, 760, 9, 'blue'),
  f('comet', 'Comet flower', 'comet flowers', 3, 2100, 762, 9, 'white'),
  f('ufo', 'UFO flower', 'UFO flowers', 3, 2150, 764, 9, 'purple'),
  f('rocket', 'Rocket flower', 'rocket flowers', 3, 2200, 766, 9, 'red'),
  f('aurora', 'Aurora lily', 'aurora lilies', 3, 2300, 768, 9, 'blue'),
  f('blackhole', 'Black hole flower', 'black hole flowers', 3, 2400, 770, 9, 'black')
];
export const BY_ID = Object.fromEntries(FLOWERS.map(x => [x.id, x]));

export const HAND_MAX = 5;
export const BENCH_MAX = 40;
export const WRAP_MIN = 3;
export const FLOOR_COST = [0, 0, 600, 5000, 15000, 40000, 100000, 250000, 500000, 1000000]; // index = floor number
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
  const price = Math.round(garden * size * variety + shop * 0.8);
  const best = items.reduce((m, x) => Math.max(m, BY_ID[x.id].rarity), 0);
  const points = n * 0.12 + types * 0.18 + best * 0.45;
  return { n, types, name: SIZES[si].id, next: SIZES[si + 1], garden, shop, size, variety, price, stars: n ? Math.max(1, Math.min(5, Math.round(points + 0.5))) : 0 };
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
export const lineText = l => l.id ? `${l.n} ${l.n > 1 ? BY_ID[l.id].many : BY_ID[l.id].name.toLowerCase()}` : `any ${l.n > 1 ? l.n + ' ' : ''}${l.color} flower${l.n > 1 ? 's' : ''}`;
// Flowers of one colour that you can get right now, cheapest first. The daisy is left out: it's far too valuable for this.
export const ofColor = (color, floors) => FLOWERS.filter(f => f.color === color && f.floor <= floors && f.id !== 'daisy').sort((a, b) => a.value - b.value);
// Online orders wait on the iPad until you accept or turn them down. They pay a little more, because you bring them outside.
export const ONLINE_MAX = 4, ONLINE_NAMES = ['Maya', 'Noam', 'Lior', 'Tal', 'Emma', 'Leo', 'Sofia', 'Adam', 'Yael', 'Omer', 'Mia', 'Daniel', 'Noa', 'Ben', 'Lily', 'Sam'];
export const newOnline = (floors, rnd = Math.random) => ({ name: ONLINE_NAMES[Math.floor(rnd() * ONLINE_NAMES.length)], order: makeOrder(floors, rnd) });
export const shipPay = items => { const b = bouquet(items); return Math.round(b.price * 1.75 + b.shop * 0.9 + 25); };
export const orderPay = items => { const b = bouquet(items); return Math.round(b.price * 1.5 + b.shop * 0.9 + 10); };

const spawnGap = (x, rnd) => x.every * (0.8 + rnd() * 0.4);
export function newTimers(rnd = Math.random) {
  return Object.fromEntries(FLOWERS.map(x => [x.id, spawnGap(x, rnd)]));
}

// Flowers from floors 4 and up start growing outside once you open their floor.
export const growsYet = (x, S) => x.floor <= Math.max(3, S.floors || 1);

// Advances the garden by dt seconds. Returns the flowers that appeared.
export function growGarden(S, dt, rnd = Math.random) {
  const spots = spotCount(S.up), born = [];
  for (const x of FLOWERS) {
    if (!growsYet(x, S)) continue;
    let speed = 1 / 0.85 ** S.up.growth;
    if (x.rarity >= 2) speed /= 0.85 ** S.up.luck;
    S.timers[x.id] -= dt * speed;
    while (S.timers[x.id] <= 0) {
      S.timers[x.id] += spawnGap(x, rnd);
      // Common flowers leave some soil free so the better ones have room.
      if (x.rarity === 0 && S.garden.length >= spots * 0.7) continue;
      if (S.garden.length >= spots) {
        if (x.rarity < 2) continue;
        let worst = -1;
        S.garden.forEach((g, i) => {
          const r = BY_ID[g.id].rarity;
          if (r < x.rarity && (worst < 0 || r < BY_ID[S.garden[worst].id].rarity)) worst = i;
        });
        if (worst < 0) continue;
        S.garden.splice(worst, 1);
      }
      const taken = new Set(S.garden.map(g => g.spot)), free = [];
      for (let i = 0; i < spots; i++) if (!taken.has(i)) free.push(i);
      // Common flowers come up as a patch of 4, uncommon as a pair, the rest alone.
      const first = SPOTS[free[Math.floor(rnd() * free.length)]];
      free.sort((a, b) => Math.hypot(SPOTS[a].x - first.x, SPOTS[a].z - first.z) - Math.hypot(SPOTS[b].x - first.x, SPOTS[b].z - first.z));
      for (const spot of free.slice(0, [4, 2, 1, 1, 1][x.rarity])) { const g = { id: x.id, spot }; S.garden.push(g); born.push(g); }
    }
  }
  return born;
}

// Bouquets you've made, newest first. While you hold one, it's the first in the list.
export const MADE_MAX = 12;
export function remember(S) { S.made = [{ items: S.bouquet.items, paper: S.bouquet.paper }, ...S.made].slice(0, MADE_MAX); }

export function newGame() {
  const S = {
    v: 1, money: START_MONEY, floors: 1, hand: [], bench: [], bouquet: null, made: [], orders: [null, null], online: { list: [], riders: [null, null] }, paper: 'kraft',
    garden: [], timers: newTimers(), up: { growth: 0, plots: 0, luck: 0, shoes: 0 },
    book: {}, tut: 0, stats: { earned: 0, sold: 0, orders: 0, best: 0 },
    set: { sound: true, look: 1, quality: 'auto' }, time: Date.now()
  };
  growGarden(S, 150);
  S.garden = S.garden.filter(g => g.id !== 'daisy');
  return S;
}

export function loadGame(raw) {
  const base = newGame();
  if (!raw || raw.v !== 1) return base;
  const S = { ...base, ...raw, up: { ...base.up, ...raw.up }, stats: { ...base.stats, ...raw.stats }, set: { ...base.set, ...raw.set }, timers: { ...base.timers, ...raw.timers } };
  const known = x => BY_ID[x.id];
  S.garden = S.garden.filter(known); S.bench = S.bench.filter(known);
  S.hand = S.hand.filter(x => known(x) && x.src !== 'u'); // unpaid flowers go back on the shelf
  S.made = S.made.map(m => ({ ...m, items: m.items.filter(known) })).filter(m => m.items.length);
  if (S.bouquet && !S.made.length) remember(S);
  // Customers whose order you accepted are still waiting when you come back.
  const keep = a => [0, 1].map(i => { const o = a?.[i]; return o && validOrder(o.order) ? o : null; });
  S.orders = keep(S.orders); S.online = { list: (S.online?.list || []).filter(o => o && validOrder(o.order)).slice(0, ONLINE_MAX), riders: keep(S.online?.riders) };
  // The garden keeps growing for up to 10 minutes while you're away.
  growGarden(S, Math.max(0, Math.min(600, (Date.now() - S.time) / 1000)));
  return S;
}
