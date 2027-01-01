import { GREENHOUSE, MILL, FARM, BAKERY } from './data.js';
// Weather and seasons: what is saved, and the rules. No drawing in here, so it can be tested without a browser.
// Seasons last 25 minutes of playing each. The clock only runs while the game is being played.

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const KINDS = ['sun', 'clouds', 'rain', 'storm', 'snow'];
export const SEASON_LEN = 25 * 60; // seconds of playing per season

// How likely each kind of weather is in each season. Snow only comes in winter, and storms are mostly a summer thing.
const CHANCE = {
  spring: { sun: 40, clouds: 30, rain: 25, storm: 5 },
  summer: { sun: 45, clouds: 20, rain: 10, storm: 25 },
  autumn: { sun: 20, clouds: 40, rain: 30, storm: 10 },
  winter: { sun: 15, clouds: 35, snow: 50 }
};

// How much faster flowers grow in each kind of weather. Rain and storms water them; snow slows them down.
export const GROW = { sun: 1, clouds: 1, rain: 1.6, storm: 1.8, snow: .8 };
// How cloudy the sky looks in each kind of weather, 0 to 1.
export const CLOUD = { sun: 0, clouds: .7, rain: .9, storm: 1, snow: .8 };

// Flowers each season loves. They turn up more often in the shop's garden while that season lasts.
export const LOVE = {
  spring: ['crocus', 'daffodil', 'tulip', 'bluebell', 'pansy', 'forgetme', 'buttercup', 'hyacinth'],
  summer: ['sunflower', 'zinnia', 'hibiscus', 'plumeria', 'bougain', 'tigerlily', 'petunia', 'anthurium'],
  autumn: ['mum', 'dahlia', 'protea', 'hydrangea', 'cosmos', 'marigold', 'magnolia', 'foxglove'],
  winter: ['snow', 'crystal', 'pearl', 'cloud', 'moon', 'calla', 'camellia', 'lily']
};

// A season name or its number (0 to 3). Anything else is spring.
export const seasonIndex = s => {
  const i = typeof s === 'number' ? s : SEASONS.indexOf(s);
  return Number.isInteger(i) && i >= 0 && i < SEASONS.length ? i : 0;
};
export const kindsIn = season => Object.keys(CHANCE[SEASONS[seasonIndex(season)]]);

export const fresh = () => ({ season: 0, clock: 0, weather: 'sun', wtime: 90, cover: 0 });

// raw comes from a save or a backup code, so nothing in it is trusted. Always gives back something valid.
export const clean = raw => {
  const o = raw && typeof raw === 'object' ? raw : {};
  const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const season = seasonIndex(o.season);
  // Snow in summer, or a storm in winter, can't come from a real game, so put the weather back to something that fits.
  const weather = kindsIn(season).includes(o.weather) ? o.weather : 'sun';
  return { season, clock: num(o.clock, 0, SEASON_LEN, 0), weather, wtime: num(o.wtime, 0, 300, 90), cover: num(o.cover, 0, 1, 0) };
};

// Picks the next kind of weather for a season. rnd gives a number from 0 up to, not including, 1.
export function next(season, rnd) {
  const table = CHANCE[SEASONS[seasonIndex(season)]], kinds = Object.keys(table);
  const total = kinds.reduce((s, k) => s + table[k], 0);
  let r = rnd() * total;
  for (const k of kinds) { r -= table[k]; if (r < 0) return k; }
  return kinds[kinds.length - 1];
}

// Weather changes every 1.5 to 3 minutes of playing.
export const weatherTime = rnd => 90 + rnd() * 90;
// Lightning in a storm comes every 15 to 40 seconds.
export const strikeTime = rnd => 15 + rnd() * 25;

// Moves the clock on by dt seconds of playing. Changes st in place and gives true when the season changed.
// Snow builds up while it falls, stays through winter, and melts in the other seasons.
export function tick(st, dt, rnd) {
  const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1) : 0; // a long pause never skips a season
  let changed = false;
  st.clock += step;
  while (st.clock >= SEASON_LEN) { st.clock -= SEASON_LEN; st.season = (st.season + 1) % SEASONS.length; changed = true; }
  st.wtime -= step;
  // A new season always brings new weather, so snow never carries over into spring.
  if (changed || st.wtime <= 0) { st.weather = next(st.season, rnd); st.wtime = weatherTime(rnd); }
  if (st.weather === 'snow') st.cover = Math.min(1, st.cover + step / 90);
  else if (st.season !== 3) st.cover = Math.max(0, st.cover - step / 60);
  return changed;
}

// Moves cur towards target so it takes about 6 seconds to get there.
export const approach = (cur, target, dt) => cur + Math.max(-dt / 6, Math.min(dt / 6, target - cur));

// Lightning: seconds since a strike go in, and the flash goes up to 1 twice quickly, then fades. null when there is no strike.
export function flashAt(e) {
  if (e === null || e < 0 || e > .6) return 0;
  if (e < .08) return 1;
  if (e < .16) return 0;
  if (e < .28) return 1;
  return 1 - (e - .28) / .32;
}

// Places where nothing can fall through the roof: the shop, the art gallery and the auction house (x0, x1, z0, z1).
export const INDOOR = [[-12.6, 12.6, -10.6, 10.6], [16.6, 30.4, -6.4, 9.4], [-30.4, -16.6, -6.4, 9.4]];
// Dry places: the buildings, the greenhouse, and under the round roof of the garden house.
export const indoorAt = (x, z) => INDOOR.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) || Math.hypot(x, z + 60) < 3.9 || x > GREENHOUSE.x0 && x < GREENHOUSE.x1 && z > GREENHOUSE.z0 && z < GREENHOUSE.z1 || Math.hypot(x - MILL.x, z - MILL.z) < MILL.r || x > FARM.barn.x0 && x < FARM.barn.x1 && z > FARM.barn.z0 && z < FARM.barn.z1 || x > BAKERY.x0 && x < BAKERY.x1 && z > BAKERY.z0 && z < BAKERY.z1;
