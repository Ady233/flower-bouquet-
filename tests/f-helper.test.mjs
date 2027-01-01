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

// --- the florist ---
const C = D.FLOWERS.find(f => f.id !== 'daisy' && D.FLOWERS.filter(y => y.color === f.color && y.id !== 'daisy').length >= 4).color;
const cheap = D.ofColor(C, 9);                       // cheapest first, daisy left out
const other = D.FLOWERS.find(f => f.id !== 'daisy' && f.id !== cheap[0].id && f.color !== C);
const job = (lines, size = 5) => ({ kind: 'customer', i: 0, lines, size, paper: 'kraft' });

test('the florist costs and times', () => {
  assert.equal(F.FLORIST_COST, 20000);
  assert.deepEqual(F.FLORIST_UP, [12000, 40000, 100000]);
  assert.deepEqual(F.FLORIST_EVERY, [8, 6, 4, 2.5]);
  assert.equal(F.everyFor(F.FLORIST_EVERY, 0), 8);
  assert.equal(F.everyFor(F.FLORIST_EVERY, 3), 2.5);
  assert.equal(F.upCost(F.FLORIST_UP, 2), 100000);
  assert.equal(F.upCost(F.FLORIST_UP, 3), null);
  assert.deepEqual(F.fresh().florist, { hired: false, level: 0, job: null, items: [], paid: 0, got: 0 });
});

test('a line takes the cheapest matching flower from the table first, never a mixed one', () => {
  const mixed = D.mixId(other.id, cheap[0].id); // a mix with the colour C, and cheaper than the real ones
  assert.ok(mixed, 'a mix can be made for the test');
  const table = [{ id: mixed, src: 'g' }, { id: cheap[2].id, src: 'g' }, { id: cheap[0].id, src: 'g' }];
  assert.equal(F.florNext(job([{ color: C, n: 1 }]), [], table, 9).from, 2, 'the cheapest pure one, not the mix');
  assert.equal(F.florNext(job([{ id: cheap[2].id, n: 1 }]), [], table, 9).from, 1, 'a named flower is taken from the table');
  assert.deepEqual(F.florNext(job([{ id: cheap[1].id, n: 1 }]), [], table, 9), { id: cheap[1].id }, 'not on the table: buy it');
  assert.deepEqual(F.florNext(job([{ color: C, n: 1 }]), [], [{ id: mixed, src: 'g' }], 9), { id: cheap[0].id }, 'a mix never counts for a colour: buy the cheapest one');
});

test('when every line is met, a small bouquet is filled with the cheapest shop kinds, never from the table', () => {
  const table = [{ id: cheap[3].id, src: 'g' }];
  const items = [{ id: cheap[3].id, src: 'g' }];
  const want = F.florNext(job([{ id: cheap[3].id, n: 1 }], 3), items, table, 9);
  assert.equal(want.from, undefined, 'the table is not used for filling');
  const kinds = F.fillKinds(9).map(f => f.id);
  assert.equal(kinds.length, 3);
  for (let k = 0; k < 6; k++) {
    const next = F.florNext(job([{ id: cheap[3].id, n: 1 }], 12), items.concat(Array.from({ length: k }, () => ({ id: kinds[0], src: 's' }))), table, 9);
    assert.ok(kinds.includes(next.id), 'a cheap kind');
  }
  assert.equal(F.florNext(job([{ id: cheap[3].id, n: 1 }], 3), items.concat([{ id: 'x', src: 's' }, { id: 'y', src: 's' }]), table, 9), null, 'complete: nothing more');
});

test('one order from start to finish: the table first, the rest bought, the cost adds up', () => {
  const lines = [{ color: C, n: 2 }, { id: cheap[1].id, n: 1 }];
  const j = job(lines, 5);
  let st = { items: [], table: [{ id: cheap[0].id, src: 'g' }, { id: cheap[1].id, src: 'g' }], money: 1000 };
  let paid = 0, steps = 0;
  for (;;) {
    const r = F.florTake(j, st, 9);
    if (r.done) break;
    assert.equal(r.short, 0);
    paid += r.paid;
    st = { items: r.items, table: r.table, money: r.money };
    assert.ok(++steps < 50, 'it stops');
  }
  assert.equal(st.items.length, 5, 'fills to the size');
  assert.deepEqual(D.orderMissing(lines, st.items), []);
  assert.equal(st.table.length, 0, 'the table flowers that the order asked for are used');
  assert.equal(st.money, 1000 - paid, 'the money goes down by exactly what was paid');
  const bought = st.items.filter(x => x.src === 's').reduce((s, x) => s + D.shopPrice(x.id), 0);
  assert.equal(paid, bought, 'what it cost adds up to the shop prices');
  assert.ok(paid > 0);
});

test('not enough money: it waits and says how much is still needed, and nothing changes', () => {
  const r = F.florTake(job([{ id: cheap[2].id, n: 1 }]), { items: [], table: [], money: 0 }, 9);
  assert.equal(r.short, D.shopPrice(cheap[2].id));
  assert.equal(r.paid, 0);
  assert.equal(r.money, 0);
  assert.deepEqual(r.items, []);
  const ok = F.florTake(job([{ id: cheap[2].id, n: 1 }]), { items: [], table: [], money: D.shopPrice(cheap[2].id) }, 9);
  assert.equal(ok.money, 0, 'exactly enough is enough');
  assert.equal(ok.short, 0);
});

test('stop gives everything back and loses nothing, table first, then the hand', () => {
  const items = [{ id: cheap[0].id, src: 's' }, { id: cheap[1].id, src: 's' }, { id: cheap[2].id, src: 's' }];
  const nearly = Array.from({ length: D.TABLE_MAX - 1 }, () => ({ id: cheap[0].id, src: 'g' }));
  const r = F.florStop(items, nearly, [{ id: cheap[3].id, src: 'g' }]);
  assert.equal(r.table.length, D.TABLE_MAX, 'one goes on the nearly full table');
  assert.equal(r.hand.length, 3, 'the hand had one; the next two go in it');
  assert.equal(r.left.length, 0);
  assert.equal(r.table.length + r.hand.length + r.left.length, nearly.length + 1 + items.length);
  const full = F.florStop(items, Array.from({ length: D.TABLE_MAX }, () => ({ id: cheap[0].id, src: 'g' })), Array.from({ length: D.HAND_MAX }, () => ({ id: cheap[0].id, src: 'g' })));
  assert.equal(full.left.length, 3, 'no room at all: they stay with the florist, not lost');
  assert.deepEqual(full.left, items);
});

test('the order is found again by kind, place and lines, and not when it has changed', () => {
  const list = [{ kind: 'customer', i: 1, lines: [{ id: cheap[0].id, n: 1 }] }, { kind: 'online', i: 0, lines: [{ color: C, n: 2 }] }];
  assert.ok(F.florFind(list, { kind: 'online', i: 0, lines: [{ color: C, n: 2 }] }));
  assert.equal(F.florFind(list, { kind: 'online', i: 1, lines: [{ color: C, n: 2 }] }), null, 'another place');
  assert.equal(F.florFind(list, { kind: 'online', i: 0, lines: [{ color: C, n: 3 }] }), null, 'other lines');
  assert.equal(F.florFind([], { kind: 'customer', i: 0, lines: [] }), null);
});

test('clean gives a valid florist from any rubbish, and keeps a good job', () => {
  const bad = F.clean({ florist: { hired: 'yes', level: 9, job: { kind: 'bad', i: 7, lines: [{ id: '__proto__', n: 1 }] }, items: [{ id: '__proto__', src: 'g' }, { id: cheap[0].id, src: 'x' }, null], paid: -5 } }).florist;
  assert.deepEqual(bad, { hired: false, level: 3, job: null, items: [], paid: 0, got: 0 });
  assert.deepEqual(F.clean({ florist: 'nonsense' }).florist, F.fresh().florist);
  assert.deepEqual(F.clean({ gardener: { hired: true } }).florist, F.fresh().florist, 'an old save gets the starting state');
  const job2 = F.clean({ florist: { hired: true, job: { kind: 'wedding', i: 1, title: 'Wedding', lines: [{ id: cheap[0].id, n: 2 }, { color: C, n: 1 }, { id: 'x', n: 1 }], size: 5, paper: 'hack' } } }).florist;
  assert.equal(job2.job, null, 'one line is unknown: no job');
  const good = F.clean({ florist: { hired: true, job: { kind: 'wedding', i: 1, title: 'Wedding', lines: [{ id: cheap[0].id, n: 2 }, { color: C, n: 1 }], size: 5, paper: 'kraft', total: 3, done: 1 }, items: [{ id: cheap[0].id, src: 'g' }, { id: '__proto__', src: 'g' }], paid: 40 } }).florist;
  assert.deepEqual(good.job.lines, [{ id: cheap[0].id, n: 2 }, { color: C, n: 1 }]);
  assert.equal(good.job.paper, 'kraft');
  assert.equal(good.job.total, 3);
  assert.deepEqual(good.items, [{ id: cheap[0].id, src: 'g' }]);
  assert.equal(good.paid, 40);
  assert.equal(F.clean({ florist: { job: { kind: 'customer', i: 0, lines: [{ id: cheap[0].id, n: 1 }], size: 20 } } }).florist.job, null, 'too big a bouquet');
});

test('the florist walks round the shelves, the workbench, the decor and the wedding things', () => {
  const targets = [[8.2, -5.2], [-5.2, 8.2], [-7.8, 8.2], [4.7, 19.75], [-5.3, 19.75], [6.2, 13.7]];
  const from = [8.2, -5.2];
  for (const [tx, tz] of targets) {
    const pts = F.florRoute(from[0], from[1], tx, tz);
    let ax = from[0], az = from[1];
    for (const [bx, bz] of pts) {
      for (let k = 0; k <= 40; k++) {
        const x = ax + (bx - ax) * k / 40, z = az + (bz - az) * k / 40;
        assert.equal(F.florBlocked(x, z), false, `(${x.toFixed(2)}, ${z.toFixed(2)}) is blocked on the way to ${tx}, ${tz}`);
      }
      ax = bx; az = bz;
    }
    assert.ok(Math.hypot(ax - tx, az - tz) < 1.6, `it gets to ${tx}, ${tz}`);
  }
  assert.deepEqual(F.florRoute(8.2, -5.2, 8.2, -5.2), [], 'already there: nothing to walk');
});

test('the gardener can walk from the door to every flower spot and back', () => {
  const all = F.gardenObstacles(); for (const o of all) assert.ok(Array.isArray(o) && o.length === 3 && o.every(Number.isFinite), JSON.stringify(o));
  for (const s of D.SPOTS) for (const r of [F.route(0, -11.6, s.x, s.z, all), F.route(s.x, s.z, 0, -11.6, all)]) assert.ok(r.length && r.every(q => q.every(Number.isFinite)));
});
