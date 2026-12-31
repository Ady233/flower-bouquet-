import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as F from '../js/f-helper-data.js';

test('costs and timings for each level', () => {
  assert.equal(F.GARDENER_COST, 8000);
  assert.equal(F.SELLER_COST, 15000);
  assert.deepEqual(F.GARDENER_UP, [5000, 20000, 80000]);
  assert.deepEqual(F.SELLER_UP, [8000, 30000, 100000]);
  assert.deepEqual(F.GARDENER_EVERY, [14, 11, 8, 6]);
  assert.deepEqual(F.SELLER_EVERY, [75, 60, 45, 30]);
  assert.equal(F.everyFor(F.GARDENER_EVERY, 0), 14);
  assert.equal(F.everyFor(F.GARDENER_EVERY, 3), 6);
  assert.equal(F.everyFor(F.SELLER_EVERY, 9), 30, 'a level above the top stays at the top');
  assert.equal(F.everyFor(F.SELLER_EVERY, -4), 75, 'a level below zero stays at the start');
  assert.equal(F.upCost(F.GARDENER_UP, 0), 5000);
  assert.equal(F.upCost(F.GARDENER_UP, 2), 80000);
  assert.equal(F.upCost(F.GARDENER_UP, 3), null, 'no price above the top level');
});

test('the gardener picks only the kind the player chose, never epic or legendary', () => {
  const garden = D.FLOWERS.map((f, i) => ({ id: f.id, src: 'g', spot: i }));
  const allowed = { Common: [0], Uncommon: [1], Rare: [2], Anything: [0, 1, 2] };
  for (const [choice, ranks] of Object.entries(allowed)) {
    for (let k = 0; k < 200; k++) {
      const i = F.chooseFlower(garden, choice, () => false, () => Math.random());
      assert.ok(i >= 0, choice);
      assert.ok(ranks.includes(D.BY_ID[garden[i].id].rarity), `${choice} picked ${garden[i].id}`);
    }
  }
});

test('nothing matching means no pick, and a flower too close to the player is left alone', () => {
  const commons = D.FLOWERS.filter(f => f.rarity === 0).map((f, i) => ({ id: f.id, src: 'g', spot: i }));
  assert.equal(F.chooseFlower([], 'Common', () => false), -1);
  assert.equal(F.chooseFlower(commons.filter(g => D.BY_ID[g.id].rarity === 0).slice(0, 1), 'Rare', () => false), -1, 'no rare flower there');
  assert.equal(F.chooseFlower(commons, 'Common', () => true), -1, 'all of them are too close');
  const one = commons.slice(0, 2), near = one[0];
  for (let k = 0; k < 50; k++) assert.equal(one[F.chooseFlower(one, 'Common', g => g === near, () => Math.random())], one[1]);
});

test('the gardener takes one of the three nearest flowers', () => {
  const g = D.FLOWERS.filter(f => f.rarity === 0).slice(0, 8).map((f, i) => ({ id: f.id, src: 'g', spot: i }));
  for (let k = 0; k < 50; k++) assert.ok(g[F.chooseFlower(g, 'Common', () => false, Math.random, f => 20 - f.spot)].spot >= g.length - 3);
});

test('the table never goes above its limit', () => {
  assert.equal(F.tableRoom(0), D.TABLE_MAX);
  assert.equal(F.tableRoom(D.TABLE_MAX), 0);
  assert.equal(F.tableRoom(D.TABLE_MAX + 10), 0);
  const table = Array.from({ length: D.TABLE_MAX - 3 }, () => ({ id: 'daisy', src: 'g' }));
  const load = ['daisy', 'daisy', 'daisy', 'daisy', 'daisy'];
  const n = Math.min(F.tableRoom(table.length), load.length);
  for (let i = 0; i < n; i++) table.push({ id: load[i], src: 'g' });
  assert.equal(n, 3);
  assert.equal(table.length, D.TABLE_MAX);
});

test('prices: a passer-by pays 1.15 times the bouquet price, rounded', () => {
  const items = [{ id: D.FLOWERS[0].id, src: 'g' }, { id: D.FLOWERS[5].id, src: 'g' }, { id: D.FLOWERS[9].id, src: 's' }];
  assert.equal(F.sellPrice(items), Math.round(D.bouquet(items).price * 1.15));
  assert.ok(F.sellPrice(items) > D.bouquet(items).price);
  assert.equal(Number.isInteger(F.sellPrice(items)), true);
});

test('clean gives a valid save from any rubbish', () => {
  const fresh = F.fresh();
  assert.deepEqual(F.clean(null), fresh);
  assert.deepEqual(F.clean('nonsense'), fresh);
  assert.deepEqual(F.clean(42), fresh);
  const bad = F.clean({
    gardener: { hired: 'yes', level: 99, pick: 'Epic' },
    seller: { hired: true, level: -5 },
    stand: [{ items: [{ id: '__proto__', src: 'g' }, { id: 'daisy', src: 'x' }, null, 7, { id: D.FLOWERS[0].id, src: 'g' }], paper: 'hack' }, null, { items: 'many' }, { items: [] }, 1, 2, 3],
    cash: -40.7
  });
  assert.deepEqual(bad.gardener, { hired: false, level: 3, pick: 'Common', basket: [] });
  assert.deepEqual(bad.seller, { hired: true, level: 0 });
  assert.equal(bad.stand.length, 1);
  assert.deepEqual(bad.stand[0].items, [{ id: D.FLOWERS[0].id, src: 'g' }]);
  assert.equal(bad.stand[0].paper, 'kraft');
  assert.equal(bad.cash, 0);
  assert.ok(bad.stand.length <= F.STAND_MAX);
});

test('clean keeps at most 3 bouquets and 40 flowers each, and only real papers', () => {
  const big = Array.from({ length: 60 }, () => ({ id: D.FLOWERS[1].id, src: 's' }));
  const raw = { stand: [0, 1, 2, 3, 4].map(() => ({ items: big, paper: D.PAPERS[2].id })) };
  const c = F.clean(raw);
  assert.equal(c.stand.length, 3);
  for (const m of c.stand) { assert.equal(m.items.length, 40); assert.equal(m.paper, D.PAPERS[2].id); }
  assert.equal(F.clean({ cash: 1e30 }).cash, 1e12);
  assert.equal(F.clean({ gardener: { pick: 'Anything' } }).gardener.pick, 'Anything');
});

test('the gardener walks round the pond, the trees and the fountain, never through them', () => {
  const obstacles = [...D.TREES, D.POND, D.FOUNTAIN, D.GAZEBO, D.BLANKET, D.HIVES];
  const spots = D.SPOTS.filter((_, i) => i % 7 === 0).slice(0, 25); // a spread of the yard
  const from = [0, -11.6];
  let direct = 0, detours = 0, failed = 0;
  for (const s of spots) {
    const pts = F.route(from[0], from[1], s.x, s.z, obstacles);
    assert.deepEqual(pts[pts.length - 1], [s.x, s.z], 'ends at the flower');
    let ax = from[0], az = from[1];
    for (const [bx, bz] of pts) {
      const ok = F.clearLine(ax, az, bx, bz, obstacles);
      if (!ok) failed++;
      ax = bx; az = bz;
    }
    if (pts.length === 1) direct++; else detours++;
  }
  assert.equal(failed, 0, `${failed} legs cross an obstacle`);
  assert.ok(direct + detours === spots.length);
});

test('the gardener basket is saved and cleaned: only real flower ids, at most 5', () => {
  const ok = F.clean({ gardener: { basket: [D.FLOWERS[0].id, '__proto__', 5, D.FLOWERS[2].id, ...Array(9).fill(D.FLOWERS[1].id)] } }).gardener.basket;
  assert.deepEqual(ok.slice(0, 2), [D.FLOWERS[0].id, D.FLOWERS[2].id]);
  assert.equal(ok.length, F.BASKET);
  assert.deepEqual(F.clean({ gardener: { basket: 'x' } }).gardener.basket, []);
  assert.deepEqual(F.fresh().gardener.basket, []);
});
