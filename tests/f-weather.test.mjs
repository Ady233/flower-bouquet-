import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/f-weather-data.js';
import * as D from '../js/data.js';

// A small seeded random number generator, so every run draws the same numbers.
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

test('every season only gives its allowed kinds, over 5000 draws', () => {
  for (const season of R.SEASONS) {
    const rnd = rng(42), allowed = R.kindsIn(season), seen = new Set();
    for (let i = 0; i < 5000; i++) { const k = R.next(season, rnd); assert.ok(allowed.includes(k), `${season} gave ${k}`); seen.add(k); }
    assert.equal(seen.size, allowed.length, `${season} should give every kind it allows`);
  }
  for (const season of R.SEASONS) assert.equal(R.kindsIn(season).includes('snow'), season === 'winter', 'snow only in winter');
  assert.ok(R.kindsIn('summer').includes('storm'));
  assert.ok(!R.kindsIn('winter').includes('storm'));
});

test('weather speeds: rain 1.6x, storm 1.8x, snow 0.8x, the rest 1x', () => {
  assert.deepEqual(R.GROW, { sun: 1, clouds: 1, rain: 1.6, storm: 1.8, snow: .8 });
  for (const k of R.KINDS) assert.ok(R.GROW[k] > 0);
});

test('the clock moves through the four seasons and back to spring', () => {
  const st = R.fresh(), rnd = rng(7);
  assert.equal(R.SEASONS[st.season], 'spring');
  const seen = [];
  let changes = 0;
  for (let s = 0; s < 4 * R.SEASON_LEN + 10; s++) { if (R.tick(st, 1, rnd)) changes++; if (!seen.length || seen.at(-1) !== st.season) seen.push(st.season); }
  assert.deepEqual(seen, [0, 1, 2, 3, 0]);
  assert.equal(changes, 4);
  assert.ok(st.clock >= 0 && st.clock < R.SEASON_LEN);
});

test('the clock only runs when it is given time, and a long pause never skips a season', () => {
  const st = R.fresh(), rnd = rng(3);
  R.tick(st, 0, rnd); R.tick(st, NaN, rnd); R.tick(st, -5, rnd);
  assert.equal(st.clock, 0);
  R.tick(st, 100000, rnd); // one long gap only counts as one second
  assert.equal(st.season, 0);
  assert.equal(st.clock, 1);
});

test('weather changes every 1.5 to 3 minutes of playing', () => {
  const rnd = rng(9);
  for (let i = 0; i < 200; i++) { const t = R.weatherTime(rnd); assert.ok(t >= 90 && t <= 180, String(t)); }
  for (let i = 0; i < 200; i++) { const t = R.strikeTime(rnd); assert.ok(t >= 15 && t <= 40, String(t)); }
});

test('every loved flower exists in FLOWERS, with 8 per season and no repeats', () => {
  for (const season of R.SEASONS) {
    const ids = R.LOVE[season];
    assert.equal(ids.length, 8, season);
    assert.equal(new Set(ids).size, 8, season);
    for (const id of ids) assert.ok(D.BY_ID[id], `${season}: ${id} is not a flower`);
  }
});

test('clean() survives rubbish and always gives a valid state', () => {
  const junk = [undefined, null, 0, 'x', NaN, Infinity, [], [1, 2], { season: 'nope' }, { season: 99 }, { season: -3 }, { clock: 'a' }, { clock: 1e9 }, { clock: -4 },
    { weather: 'hail' }, { weather: 'snow', season: 1 }, { weather: 'storm', season: 3 }, { wtime: NaN }, { cover: 7 }, { cover: -1 }, { season: 2.5 }];
  for (const raw of junk) {
    const s = R.clean(raw);
    assert.ok(R.SEASONS[s.season] !== undefined, JSON.stringify(raw));
    assert.ok(s.clock >= 0 && s.clock <= R.SEASON_LEN);
    assert.ok(R.KINDS.includes(s.weather));
    assert.ok(R.kindsIn(s.season).includes(s.weather), `${JSON.stringify(raw)} gave ${s.weather} in ${s.season}`);
    assert.ok(s.cover >= 0 && s.cover <= 1);
    assert.ok(Number.isFinite(s.wtime));
  }
  assert.deepEqual(R.clean(R.fresh()), R.fresh());
  assert.equal(R.clean({ season: 'winter' }).season, 3);
});

test('a new game starts in spring with sun', () => {
  assert.deepEqual(R.fresh(), { season: 0, clock: 0, weather: 'sun', wtime: 90, cover: 0 });
  assert.equal(R.SEASON_LEN, 1500);
});

test('snow builds up while it falls, stays through winter, and melts in other seasons', () => {
  const rnd = rng(1);
  const st = { season: 3, clock: 0, weather: 'snow', wtime: 1e9, cover: 0 };
  for (let i = 0; i < 300; i++) R.tick(st, 1, rnd);
  assert.ok(st.cover > .9, String(st.cover));
  st.weather = 'sun';
  for (let i = 0; i < 100; i++) R.tick(st, 1, rnd);
  assert.ok(st.cover > .9, 'stays in winter');
  st.season = 0; st.clock = 0; st.wtime = 1e9;
  for (let i = 0; i < 120; i++) R.tick(st, 1, rnd);
  assert.equal(st.cover, 0, 'melts in spring');
});

test('the sky moves smoothly, and lightning goes twice then fades', () => {
  let v = 0;
  for (let i = 0; i < 6; i++) v = R.approach(v, 1, 1);
  assert.ok(Math.abs(v - 1) < 1e-9, 'six seconds to change fully');
  assert.equal(R.approach(0, 1, 0.5), 0.5 / 6);
  assert.equal(R.flashAt(null), 0);
  assert.equal(R.flashAt(0.01), 1);
  assert.equal(R.flashAt(0.1), 0);
  assert.equal(R.flashAt(0.2), 1);
  assert.ok(R.flashAt(0.5) < 1);
  assert.equal(R.flashAt(0.7), 0);
});

test('drops are hidden under the shop, the gallery and the auction house, but not in the garden', () => {
  assert.equal(R.indoorAt(0, 0), true);
  assert.equal(R.indoorAt(20, 0), true);
  assert.equal(R.indoorAt(-20, 0), true);
  assert.equal(R.indoorAt(0, -30), false); assert.equal(R.indoorAt(1, -61), true); assert.equal(R.indoorAt(-37, -26), true); assert.equal(R.indoorAt(0, -55), false);
  assert.equal(R.indoorAt(0, 20), false);
});

test('next() returns a kind even if the random numbers are at the very top', () => {
  assert.equal(R.next('winter', () => 0.999999), 'snow');
  assert.equal(R.next('spring', () => 0), 'sun');
});
