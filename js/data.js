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
  f('daisy', 'Daisy', 'daisies', 4, 1500, 720, 3, 'white')
];
export const BY_ID = Object.fromEntries(FLOWERS.map(x => [x.id, x]));

export const HAND_MAX = 5;
export const BENCH_MAX = 20;
export const WRAP_MIN = 3;
export const FLOOR_COST = [0, 0, 600, 5000]; // index = floor number
export const START_MONEY = 40;

export const PAPERS = [
  { id: 'kraft', name: 'Kraft', color: '#c99a66', ribbon: '#e0457b' },
  { id: 'mint', name: 'Mint', color: '#9ed9bf', ribbon: '#ffffff' },
  { id: 'pink', name: 'Pink', color: '#ffb3cd', ribbon: '#c2255c' },
  { id: 'sky', name: 'Sky', color: '#9fd0f5', ribbon: '#ffd23f' },
  { id: 'lemon', name: 'Lemon', color: '#ffe28a', ribbon: '#ef6a3a' },
  { id: 'night', name: 'Night', color: '#3b3566', ribbon: '#f2ab0c' }
];

export const UPGRADES = {
  growth: { name: 'Fertilizer', text: 'All flowers grow faster', costs: [150, 500, 1500, 5000, 15000] },
  plots: { name: 'More garden beds', text: 'Two more beds each time', costs: [300, 1500, 6000, 20000] },
  luck: { name: 'Lucky watering can', text: 'Rare, epic and daisy flowers come sooner', costs: [400, 1500, 5000, 15000, 40000] },
  shoes: { name: 'Fast shoes', text: 'Walk faster', costs: [100, 400, 1200, 4000] }
};

export const SPOTS_PER_BED = 6;
export const bedCount = up => 4 + 2 * up.plots;
export const walkSpeed = up => 4.6 * (1 + 0.12 * up.shoes);

export const shopPrice = id => Math.max(3, Math.round(BY_ID[id].value * 0.35));

// A flower is { id, src } where src is 'g' (garden), 's' (bought) or 'u' (unpaid).
// Shop flowers never sell for more than they cost, so buying and reselling can't make money.
export const singlePrice = x => x.src === 'g' ? BY_ID[x.id].value : Math.floor(shopPrice(x.id) * 0.5);

export function bouquet(items) {
  const n = items.length, types = new Set(items.map(x => x.id)).size;
  let garden = 0, shop = 0;
  for (const x of items) x.src === 'g' ? garden += BY_ID[x.id].value : shop += shopPrice(x.id);
  const size = 1 + 0.06 * Math.max(0, n - 1), variety = 1 + 0.05 * Math.max(0, types - 1);
  const price = Math.round(garden * size * variety + shop * 0.8);
  const best = items.reduce((m, x) => Math.max(m, BY_ID[x.id].rarity), 0);
  const points = n * 0.12 + types * 0.18 + best * 0.45;
  return { n, types, garden, shop, size, variety, price, stars: n ? Math.max(1, Math.min(5, Math.round(points + 0.5))) : 0 };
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
export const lineText = l => l.id ? `${l.n} ${l.n > 1 ? BY_ID[l.id].many : BY_ID[l.id].name.toLowerCase()}` : `${l.n} ${l.color} flower${l.n > 1 ? 's' : ''}`;
export const orderPay = items => { const b = bouquet(items); return Math.round(b.price * 1.5 + b.shop * 0.9 + 10); };

const spawnGap = (x, rnd) => x.every * (0.8 + rnd() * 0.4);
export function newTimers(rnd = Math.random) {
  return Object.fromEntries(FLOWERS.map(x => [x.id, spawnGap(x, rnd)]));
}

// Advances the garden by dt seconds. Returns the flowers that appeared.
export function growGarden(S, dt, rnd = Math.random) {
  const spots = bedCount(S.up) * SPOTS_PER_BED, born = [];
  for (const x of FLOWERS) {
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
      const g = { id: x.id, spot: free[Math.floor(rnd() * free.length)] };
      S.garden.push(g); born.push(g);
    }
  }
  return born;
}

export function newGame() {
  const S = {
    v: 1, money: START_MONEY, floors: 1, hand: [], bench: [], bouquet: null, paper: 'kraft',
    garden: [], timers: newTimers(), up: { growth: 0, plots: 0, luck: 0, shoes: 0 },
    book: {}, tut: 0, stats: { earned: 0, sold: 0, orders: 0, best: 0 },
    set: { sound: true, music: true, look: 1, quality: 'auto' }, time: Date.now()
  };
  growGarden(S, 45);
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
  // The garden keeps growing for up to 10 minutes while you're away.
  growGarden(S, Math.max(0, Math.min(600, (Date.now() - S.time) / 1000)));
  return S;
}
