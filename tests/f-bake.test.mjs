// The bakery: flour, eggs and milk, chocolate, the batches, the tray, the wheat and the save. The rules are in js/f-bake-data.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as F from '../js/f-bake-data.js';

const farm = (o = {}) => ({ milk: 10, beans: 0, eggs: 10, ...o });
const choc = id => ({ id, src: 'g' });
const flower = id => ({ id, src: 'g' });

test('a muffin batch makes 6 and a cake batch 4, with the ingredients of the recipe', () => {
  assert.equal(F.RECIPE.muffin.n, 6);
  assert.equal(F.RECIPE.cake.n, 4);
  assert.deepEqual(F.RECIPE.muffin, { n: 6, flour: 2, eggs: 2, milk: 2 });
  assert.deepEqual(F.RECIPE.cake, { n: 4, flour: 3, eggs: 3, milk: 3 });
});

test('every sweet id of the bakery is a real sweet, and the sorts are right', () => {
  for (const sort of F.SORTS) for (const id of F.kindsOf(sort)) {
    assert.ok(D.TREATS[id], id);
    assert.equal(F.sortOf(id), sort, id);
  }
  assert.equal(F.sortOf('choco.dark.heart'), null);    // a chocolate is not a bakery sweet
  assert.equal(F.sortOf('rose'), null);
  assert.equal(F.sortOf(undefined), null);
  assert.equal(F.kindsOf('muffin').length, 4);
  assert.equal(F.kindsOf('cake').length, 4);
});

test('a plain muffin needs flour, eggs and milk, and says where each comes from', () => {
  const bake = { ...F.fresh(), sort: 'muffin', kind: 'blueberry' };
  const n = F.needs(bake, farm({ eggs: 1 }), [], []);
  assert.equal(n.flour.ok, true);
  assert.equal(n.eggs.ok, false);
  assert.equal(n.ok, false);
  assert.equal(F.problem(bake, farm({ eggs: 1 }), [], []), 'Eggs and milk: your farm');
  assert.equal(F.problem(bake, farm(), [], []), null);
  bake.flour = 1;
  assert.equal(F.problem(bake, farm(), [], []), 'Flour: the field outside');
});

test('a chocolate cake needs 2 chocolates, and chocolates of other kinds are not mixed in', () => {
  const bake = { ...F.fresh(), sort: 'cake', kind: 'choco' };
  assert.equal(F.needsChoco('cake', 'choco'), 2);
  assert.equal(F.needsChoco('cake', 'lemon'), 0);
  assert.equal(F.problem(bake, farm(), [flower('rose')], []), 'Chocolate comes from the factory in the windmill');
  assert.equal(F.problem(bake, farm(), [choc('choco.dark.heart')], []), 'Chocolate comes from the factory in the windmill');
  assert.equal(F.problem(bake, farm(), [choc('choco.dark.heart'), choc('choco.milk.bar')], []), null);
});

test('chocolates come from the hand first, then from the table, and flowers are never used', () => {
  const bake = { ...F.fresh(), sort: 'muffin', kind: 'choco' };
  const hand = [flower('rose'), choc('choco.dark.heart')], table = [choc('choco.milk.bar'), choc('choco.white.truffle'), flower('iris')];
  const r = F.startBake(bake, farm(), hand, table);
  assert.equal(r.ok, true);
  assert.deepEqual(r.hand, [flower('rose')]);                                   // the one chocolate in the hand went first
  assert.deepEqual(r.table, [choc('choco.white.truffle'), flower('iris')]);      // the table gave one more, and the flower stays
  assert.equal(bake.batch.id, 'muffin.choco');
});

test('a batch takes the flour from the save and the eggs and milk from the farm store', () => {
  const bake = { ...F.fresh(), sort: 'cake', kind: 'lemon', flour: 10 }, f = farm({ eggs: 5, milk: 5 });
  const r = F.startBake(bake, f, [], []);
  assert.equal(r.ok, true);
  assert.equal(bake.flour, 7);
  assert.deepEqual([f.eggs, f.milk], [2, 2]);
  assert.deepEqual(bake.batch, { id: 'cake.lemon', t: 45 });
  assert.equal(F.problem(bake, f, [], []), 'Baking is already going on');
});

test('no new batch while the tray still has sweets, and a refused start takes nothing', () => {
  const bake = { ...F.fresh(), tray: { id: 'muffin.vanilla', n: 6 } }, f = farm();
  const r = F.startBake(bake, f, [], []);
  assert.equal(r.ok, false);
  assert.equal(r.why, 'Take the muffins off the tray first');
  assert.deepEqual(f, farm());
  assert.equal(bake.flour, 4);
});

test('the batch has three steps of 15 seconds: Mixing, Baking and Decorating', () => {
  assert.equal(F.SECONDS, 45);
  assert.equal(F.stepAt(45).name, 'Mixing');
  assert.equal(F.stepAt(31).name, 'Mixing');
  assert.equal(F.stepAt(29).name, 'Baking');
  assert.equal(F.stepAt(16).name, 'Baking');
  assert.equal(F.stepAt(14).name, 'Decorating');
  assert.equal(F.stepAt(0).done, 1);
  assert.equal(F.stepAt(-3).done, 1);
});

test('when Baking is done the oven rings once, and the sweets go on the tray when the batch ends', () => {
  const bake = { ...F.fresh(), sort: 'muffin', kind: 'vanilla' };
  F.startBake(bake, farm(), [], []);
  let rings = 0, ends = 0;
  for (let i = 0; i < 200; i++) {
    const r = F.tick(bake, .25);
    if (r.baked) rings++;
    if (r.done) { ends++; break; }
  }
  assert.equal(rings, 1);
  assert.equal(ends, 1);
  assert.deepEqual(bake.tray, { id: 'muffin.vanilla', n: 6 });
  assert.equal(bake.batch, null);
  assert.equal(bake.made, 6);
});

test('a cake batch gives 4 cakes on the tray', () => {
  const bake = { ...F.fresh(), sort: 'cake', kind: 'rainbow', batch: { id: 'cake.rainbow', t: 1 } };
  F.tick(bake, 5);
  assert.deepEqual(bake.tray, { id: 'cake.rainbow', n: 4 });
});

test('the tray gives to the hand as many as fit and keeps the rest', () => {
  const bake = { ...F.fresh(), tray: { id: 'muffin.blueberry', n: 6 } };
  const r = F.trayToHand(bake, [flower('rose'), flower('iris')], 5);
  assert.equal(r.took, 3);
  assert.equal(r.into.length, 5);
  assert.deepEqual(bake.tray, { id: 'muffin.blueberry', n: 3 });
  assert.equal(r.into[4].id, 'muffin.blueberry');
  const r2 = F.trayToHand(bake, r.into, 5);
  assert.equal(r2.took, 0);                       // the hand is full
  assert.deepEqual(bake.tray, { id: 'muffin.blueberry', n: 3 });
});

test('the tray goes to the table with little room, nothing is lost', () => {
  const bake = { ...F.fresh(), tray: { id: 'cake.lemon', n: 4 } };
  const table = [flower('rose'), flower('iris'), flower('lily')];
  const r = F.trayToTable(bake, table, 5);
  assert.equal(r.took, 2);
  assert.equal(r.into.length, 5);
  assert.deepEqual(bake.tray, { id: 'cake.lemon', n: 2 });
  const r2 = F.trayToTable(bake, r.into, 5);
  assert.equal(r2.took, 0);
  assert.deepEqual(bake.tray, { id: 'cake.lemon', n: 2 });
  const empty = F.trayToTable({ ...F.fresh() }, [], 5);
  assert.equal(empty.took, 0);
});

test('a patch of wheat gives flour when it is ripe, then grows again', () => {
  const bake = F.fresh();
  assert.deepEqual(bake.wheat, [0, 0, 0, 0, 0, 0]);
  const r = F.harvest(bake, 2);
  assert.deepEqual([r.ok, r.gain, bake.flour, bake.wheat[2]], [true, 2, 6, 120]);
  const again = F.harvest(bake, 2);
  assert.equal(again.ok, false);
  assert.equal(again.wait, 120);
  assert.equal(bake.flour, 6);
  F.growWheat(bake, 60);
  assert.equal(bake.wheat[2], 60);
  assert.equal(F.ripeness(bake.wheat[2]), .5);
  F.growWheat(bake, 600);
  assert.deepEqual(bake.wheat, [0, 0, 0, 0, 0, 0]);
  assert.equal(F.harvest(bake, 9).ok, false);    // no such patch
});

test('the field gives no more flour when the flour is full', () => {
  const bake = { ...F.fresh(), flour: 49 };
  assert.equal(F.harvest(bake, 0).gain, 1);       // only one more fits
  assert.equal(F.harvest(bake, 1).full, true);
  assert.equal(bake.flour, 50);
  assert.equal(bake.wheat[1], 0);                 // the patch stays ripe
});

test('clean() keeps a valid save and turns rubbish into a valid one', () => {
  assert.deepEqual(F.clean(undefined), F.fresh());
  assert.deepEqual(F.clean('rubbish'), F.fresh());
  assert.deepEqual(F.clean([1, 2]), F.fresh());
  const raw = { flour: 999, wheat: [5, -4, 'x', 500, 7.9], sort: 'pie', kind: 'vanilla', made: -3, seen: 'yes', tray: { id: 'choco.dark.heart', n: 2 }, batch: null };
  const c = F.clean(raw);
  assert.equal(c.flour, F.FLOUR_MAX);
  assert.deepEqual(c.wheat, [5, 0, 0, 120, 7, 0]);
  assert.equal(c.sort, 'muffin');
  assert.equal(c.made, 0);
  assert.equal(c.seen, false);
  assert.equal(c.tray, null);                     // a chocolate on the tray is not a sweet of the bakery
  assert.equal(F.clean({ sort: 'cake', kind: 'nope' }).kind, 'strawberry');
  assert.equal(F.clean({ sort: 'cake', kind: 'lemon' }).kind, 'lemon');
  assert.equal(F.clean({ wheat: 'many' }).wheat.every(v => v === 0), true);
});

test('clean() keeps a batch in progress, and a batch that had finished goes on the tray', () => {
  const going = F.clean({ batch: { id: 'cake.choco', t: 20 }, tray: null });
  assert.deepEqual(going.batch, { id: 'cake.choco', t: 20 });
  assert.equal(going.tray, null);
  const done = F.clean({ batch: { id: 'cake.choco', t: 0 }, tray: null });
  assert.equal(done.batch, null);
  assert.deepEqual(done.tray, { id: 'cake.choco', n: 4 });
  const bad = F.clean({ batch: { id: 'cake.ghost', t: 20 }, tray: { id: 'muffin.vanilla', n: 40 } });
  assert.equal(bad.batch, null);
  assert.deepEqual(bad.tray, { id: 'muffin.vanilla', n: 6 });
  assert.equal(F.clean({ batch: { id: 'muffin.vanilla', t: 'soon' } }).batch.t, 45);
});

test('the save sorts out: a fresh save is valid, and the hudRow numbers count chocolates in the hand and on the table', () => {
  assert.deepEqual(F.clean(F.fresh()), F.fresh());
  assert.equal(F.chocoCount([choc('choco.dark.heart'), flower('rose')], [choc('choco.white.bar')]), 2);
  assert.equal(F.chocoCount([], []), 0);
});
