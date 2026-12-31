import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../js/f-decor-data.js';

const ALL = [...X.WALLS, ...X.FLOORS, ...X.LIGHTS, ...X.FURNITURE];
const money = 1e9;

test('ids are unique, and every item has a name and a price', () => {
  const ids = ALL.map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of ALL) {
    assert.ok(typeof x.name === 'string' && x.name.length > 0);
    assert.ok(Number.isInteger(x.price) && x.price >= 0);
  }
});

test('prices are in the agreed ranges, and the free ones are free', () => {
  const paid = list => list.filter(x => x.price > 0).map(x => x.price);
  assert.equal(X.WALLS.length, 8); assert.equal(X.WALLS[0].price, 0);
  assert.deepEqual([Math.min(...paid(X.WALLS)), Math.max(...paid(X.WALLS))], [500, 6000]);
  assert.equal(X.FLOORS.length, 7); assert.equal(X.FLOORS[0].price, 0);
  assert.deepEqual([Math.min(...paid(X.FLOORS)), Math.max(...paid(X.FLOORS))], [800, 10000]);
  assert.equal(X.LIGHTS.length, 4); assert.equal(X.LIGHTS[0].price, 0);
  assert.deepEqual([Math.min(...paid(X.LIGHTS)), Math.max(...paid(X.LIGHTS))], [1000, 5000]);
  assert.equal(X.FURNITURE.length, 9);
  assert.deepEqual([Math.min(...X.FURNITURE.map(x => x.price)), Math.max(...X.FURNITURE.map(x => x.price))], [700, 15000]);
  assert.deepEqual(X.FREE.map(id => X.priceOf(id)), [0, 0, 0]);
});

test('kindOf and find know every id, and nothing else', () => {
  for (const x of X.WALLS) assert.equal(X.kindOf(x.id), 'wall');
  for (const x of X.FLOORS) assert.equal(X.kindOf(x.id), 'floor');
  for (const x of X.LIGHTS) assert.equal(X.kindOf(x.id), 'light');
  for (const x of X.FURNITURE) assert.equal(X.kindOf(x.id), 'furn');
  for (const bad of ['', 'nope', undefined, null, 7, '__proto__', 'constructor']) { assert.equal(X.kindOf(bad), null); assert.equal(X.find(bad), null); }
});

test('the first time: pink walls, tiles and warm white, nothing on', () => {
  const d = X.fresh();
  assert.deepEqual(d, { wall: 'w-pink', floor: 'f-tiles', light: 'l-warm', owned: ['w-pink', 'f-tiles', 'l-warm'], on: [] });
});

test('buying: needs the money, and not owned yet; then it is in use at once', () => {
  const d = X.fresh();
  assert.equal(X.buyProblem(d, 'w-mint', 499), 'poor');
  assert.equal(X.buyProblem(d, 'w-mint', 500), null);
  assert.equal(X.buyProblem(d, 'w-pink', money), 'owned');
  assert.equal(X.buyProblem(d, 'nope', money), 'unknown');
  const b = X.buy(d, 'w-mint');
  assert.equal(b.wall, 'w-mint'); assert.ok(b.owned.includes('w-mint'));
  assert.equal(d.wall, 'w-pink', 'the old save is not changed');
  assert.equal(X.cardState(b, 'w-mint'), 'inuse');
  assert.equal(X.cardState(b, 'w-pink'), 'use', 'the free pink is still there to use');
  assert.equal(X.buyProblem(b, 'w-mint', 0), 'owned');
  const f = X.buy(b, 'f-grass');
  assert.equal(f.floor, 'f-grass'); assert.equal(f.wall, 'w-mint', 'a floor leaves the walls alone');
});

test('use only works on things you own; a wall can be switched back to pink', () => {
  const d = X.fresh();
  assert.equal(X.use(d, 'w-sky'), d, 'not owned: nothing changes');
  const b = X.buy(d, 'w-sky');
  const back = X.use(b, 'w-pink');
  assert.equal(back.wall, 'w-pink');
  assert.equal(X.cardState(back, 'w-sky'), 'use');
  assert.equal(X.cardState(back, 'w-pink'), 'inuse');
  assert.equal(X.cardState(d, 'l-blue'), 'buy');
});

test('furniture: buying switches it on, take away switches it off, and it stays owned', () => {
  const d = X.fresh();
  assert.equal(X.cardState(d, 'rug'), 'buy');
  const on = X.buy(d, 'rug');
  assert.deepEqual(on.on, ['rug']);
  assert.equal(X.cardState(on, 'rug'), 'take');
  const off = X.take(on, 'rug');
  assert.deepEqual(off.on, []); assert.ok(off.owned.includes('rug'));
  assert.equal(X.cardState(off, 'rug'), 'use');
  assert.deepEqual(X.use(off, 'rug').on, ['rug']);
  assert.deepEqual(X.use(on, 'rug').on, ['rug'], 'using it twice does not add it twice');
});

test('lights: one at a time, and the first one is free', () => {
  const d = X.buy(X.buy(X.fresh(), 'l-pink'), 'l-blue');
  assert.equal(d.light, 'l-blue');
  assert.equal(X.cardState(d, 'l-warm'), 'use');
  assert.equal(X.cardState(d, 'l-pink'), 'use');
});

test('the furniture places: one each, a clear way in, and no touching each other or the fixed things', () => {
  const rects = X.FURNITURE.flatMap(f => f.rects.map(r => ({ name: f.id, ...r })));
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  for (const r of rects) {
    assert.ok(r.x1 > r.x0 && r.z1 > r.z0, `${r.name} has a size`);
    assert.ok(r.x0 > -11.9 && r.x1 < 11.9 && r.z0 >= -9.95 && r.z1 <= 9.95, `${r.name} is inside the shop walls`); // some stand flush against a wall
  }
  for (let i = 0; i < rects.length; i++) {
    for (const f of X.FIXED) assert.ok(!hit(rects[i], f), `${rects[i].name} hits ${f.name}`);
    assert.ok(!hit(rects[i], X.DESK), `${rects[i].name} hits the decorating desk`);
    for (let j = i + 1; j < rects.length; j++) assert.ok(!hit(rects[i], rects[j]), `${rects[i].name} hits ${rects[j].name}`);
  }
  // The round rug and the hanging garland have no collider: the rug is flat and the garland hangs high.
  const rug = X.find('rug').round;
  assert.ok(rug.x - rug.r > 5 && rug.x + rug.r < 11.9 && rug.z - rug.r > -9.9 && rug.z + rug.r < 9.9, 'the rug is inside the shop');
  assert.ok(!(rug.x + rug.r > X.DESK.x0 && rug.z + rug.r > X.DESK.z0), 'the rug does not reach the desk');
});

test('nothing stands in the way of the street door and the garden door', () => {
  const way = X.FIXED.find(f => f.name.startsWith('way in'));
  for (const f of X.FURNITURE) for (const r of f.rects) assert.ok(r.x1 <= way.x0 || r.x0 >= way.x1, `${f.id} is off the way in`);
  assert.ok(X.DESK.x0 >= way.x1, 'the desk is off the way in');
});

test('clean() keeps only known ids, always owns the free ones, and falls back when something is not owned', () => {
  const c = X.clean({ wall: 'w-mint', floor: 'f-grass', light: 'l-blue', owned: ['bogus'], on: ['rug', 'sofas'] });
  assert.equal(c.wall, 'w-pink', 'mint is not owned, so pink');
  assert.equal(c.floor, 'f-tiles'); assert.equal(c.light, 'l-warm');
  assert.ok(c.owned.includes('w-pink') && c.owned.includes('f-tiles') && c.owned.includes('l-warm'));
  assert.ok(!c.owned.includes('bogus'));
  assert.deepEqual(c.on, [], 'furniture that is not owned stays off');
  const ok = X.clean({ wall: 'w-mint', owned: ['w-mint', 'rug'], on: ['rug', 'rug', 'nope'] });
  assert.equal(ok.wall, 'w-mint'); assert.deepEqual(ok.on, ['rug']);
  assert.equal(ok.floor, 'f-tiles', 'a floor not sent falls back to tiles');
});

test('clean() survives rubbish', () => {
  const junk = [undefined, null, 0, 1, 'x', true, [], [1, 2], { wall: 5 }, { owned: 'nope', on: 7 }, { owned: [null, {}, 4, 'w-pink'], on: [{}, 'rug'] }, { wall: { id: 'w-mint' } }, Object.create(null)];
  for (const j of junk) {
    const c = X.clean(j);
    assert.ok(X.kindOf(c.wall) === 'wall' && X.kindOf(c.floor) === 'floor' && X.kindOf(c.light) === 'light', JSON.stringify(j));
    assert.ok(c.owned.every(id => X.kindOf(id)), 'every owned id is known');
    assert.ok(c.on.every(id => c.owned.includes(id)), 'every switched-on thing is owned');
  }
  const big = X.clean({ owned: Array.from({ length: 5000 }, (_, i) => 'w-mint'), on: Array.from({ length: 5000 }, () => 'rug') });
  assert.ok(big.owned.length <= 200 && big.owned.length >= 3);
  // It always gives back the same shape, and running it again changes nothing.
  assert.deepEqual(X.clean(X.clean(junk[10])), X.clean(junk[10]));
});

test('buy, use and take never change the save they are given', () => {
  const d = X.fresh(); const snap = JSON.stringify(d);
  X.buy(d, 'w-mint'); X.use(d, 'w-pink'); X.take(d, 'rug');
  assert.equal(JSON.stringify(d), snap);
});
