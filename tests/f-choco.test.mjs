// The chocolate factory: the mix, the batches, the tray and the save. The rules are in js/f-choco-data.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as F from '../js/f-choco-data.js';

test('every step of the slider makes 10 parts, and 0 % is all milk', () => {
  for (let c = 0; c <= 100; c += 5) {
    assert.equal(F.beansFor(c) + F.milkFor(c), 10, `cocoa ${c}`);
    assert.ok(F.beansFor(c) >= 0 && F.milkFor(c) >= 0);
  }
  assert.equal(F.beansFor(0), 0);
  assert.equal(F.milkFor(0), 10);
  assert.equal(F.beansFor(100), 10);
  assert.equal(F.milkFor(100), 0);
  assert.equal(F.beansFor(70), 7);
  assert.equal(F.milkFor(70), 3);
  assert.equal(F.beansFor(35), 4); // 3.5 rounds up
  assert.equal(F.mixText(70), '70 % cocoa, 30 % milk');
});

test('the kind changes at the borders: white below 30, milk 30 to 55, dark from 60', () => {
  assert.equal(F.kindFor(0), 'white');
  assert.equal(F.kindFor(25), 'white');
  assert.equal(F.kindFor(30), 'milk');
  assert.equal(F.kindFor(55), 'milk');
  assert.equal(F.kindFor(60), 'dark');
  assert.equal(F.kindFor(100), 'dark');
  assert.equal(F.kindName(60), 'Dark chocolate');
  assert.equal(F.kindName(30), 'Milk chocolate');
  assert.equal(F.kindName(20), 'White chocolate');
});

test('the sweet id is a real chocolate for every kind and shape', () => {
  for (const c of [0, 30, 60, 100]) for (const s of F.SHAPES) {
    const id = F.chocoId(c, s);
    assert.equal(D.treatParts(id) !== null, true, id);
  }
  assert.equal(F.chocoId(70, 'heart'), 'choco.dark.heart');
  assert.equal(F.chocoId(70, 'cake'), 'choco.dark.heart'); // an unknown shape falls back to a heart
});

test('a batch needs the beans and milk, and says what is missing', () => {
  const farm = { milk: 2, beans: 20, eggs: 0 };
  const n = F.needs(70, farm);
  assert.equal(n.beans.need, 7);
  assert.equal(n.milk.ok, false);            // 3 milk needed, 2 there
  assert.equal(n.ok, false);
  const choco = F.fresh();
  assert.equal(F.problem(choco, farm), 'Get milk and cocoa at your farm');
  assert.deepEqual(farm, { milk: 2, beans: 20, eggs: 0 }); // nothing taken
});

test('starting a batch takes the parts from the farm and keeps the sweet id', () => {
  const farm = { milk: 20, beans: 20, eggs: 0 }, choco = F.fresh();
  const r = F.startBatch(choco, farm);
  assert.equal(r.ok, true);
  assert.deepEqual(farm, { milk: 17, beans: 13, eggs: 0 });
  assert.deepEqual(choco.batch, { id: 'choco.dark.heart', t: 60 });
  assert.equal(F.problem(choco, farm), 'Chocolate is already being made');
});

test('no new batch while the tray still has chocolates', () => {
  const farm = { milk: 50, beans: 50, eggs: 0 }, choco = F.fresh();
  choco.tray = { id: 'choco.dark.heart', n: 2 };
  assert.equal(F.startBatch(choco, farm).ok, false);
  assert.equal(F.problem(choco, farm), 'Take the chocolates off the tray first');
  assert.deepEqual(farm, { milk: 50, beans: 50, eggs: 0 });
});

test('the batch has four steps of 15 seconds each, and 60 seconds in all', () => {
  assert.equal(F.stepAt(60).name, 'Roasting');
  assert.equal(F.stepAt(46).name, 'Roasting');
  assert.equal(F.stepAt(44).name, 'Grinding');
  assert.equal(F.stepAt(30).name, 'Mixing');
  assert.equal(F.stepAt(15).name, 'Moulding');
  assert.equal(F.stepAt(1).name, 'Moulding');
  assert.equal(F.stepAt(0).done, 1);
  assert.equal(F.stepAt(-5).done, 1);
});

test('a batch ends after 60 seconds of play with six chocolates on the tray', () => {
  const choco = F.fresh(), farm = { milk: 10, beans: 10, eggs: 0 };
  F.startBatch(choco, farm);
  assert.equal(F.tick(choco, 30), false);
  assert.equal(choco.batch.t, 30);
  assert.equal(F.tick(choco, 30), true);
  assert.equal(choco.batch, null);
  assert.deepEqual(choco.tray, { id: 'choco.dark.heart', n: 6 });
  assert.equal(choco.made, 6);
  assert.equal(F.tick(choco, 10), false); // nothing more happens with an empty batch
  assert.equal(choco.made, 6);
});

test('the tray goes into a hand with little room and the rest stays on the tray', () => {
  const choco = { ...F.fresh(), tray: { id: 'choco.milk.bar', n: 6 } };
  const hand = [{ id: 'rose', src: 'g' }, { id: 'iris', src: 'g' }, { id: 'tulip', src: 'g' }, { id: 'daisy', src: 'g' }];
  const r = F.trayToHand(choco, hand, D.HAND_MAX);
  assert.equal(r.took, 1);
  assert.equal(r.into.length, 5);
  assert.deepEqual(r.into[4], { id: 'choco.milk.bar', src: 'g' });
  assert.deepEqual(choco.tray, { id: 'choco.milk.bar', n: 5 });
  assert.equal(r.first, true);
  assert.equal(choco.seen, true);
  const again = F.trayToHand(choco, r.into, D.HAND_MAX);
  assert.equal(again.took, 0);                 // a full hand takes nothing
  assert.equal(again.first, false);
  assert.deepEqual(choco.tray, { id: 'choco.milk.bar', n: 5 });
});

test('the tray goes to the table, and a nearly full table takes only what fits', () => {
  const choco = { ...F.fresh(), tray: { id: 'choco.white.flower', n: 6 }, seen: true };
  const table = Array.from({ length: D.TABLE_MAX - 2 }, () => ({ id: 'rose', src: 'g' }));
  const r = F.trayToTable(choco, table, D.TABLE_MAX);
  assert.equal(r.took, 2);
  assert.equal(r.into.length, D.TABLE_MAX);
  assert.equal(r.first, false);                // already seen, so no banner again
  assert.deepEqual(choco.tray, { id: 'choco.white.flower', n: 4 });
});

test('nothing is lost: the chocolates on the tray, in the hand and on the table add up', () => {
  const choco = { ...F.fresh(), tray: { id: 'choco.dark.truffle', n: 6 } };
  let hand = [], table = [];
  let r = F.trayToHand(choco, hand, 2); hand = r.into;
  r = F.trayToTable(choco, table, 3); table = r.into;
  r = F.trayToHand(choco, hand, 5); hand = r.into;
  const left = choco.tray ? choco.tray.n : 0;
  assert.equal(hand.length + table.length + left, 6);
  assert.equal(choco.tray, null);              // all gone from the tray, so the next batch can start
});

test('the name of the tray says how many and which', () => {
  assert.equal(F.trayName({ id: 'choco.dark.heart', n: 6 }), 'dark chocolate hearts');
  assert.equal(F.trayName({ id: 'choco.milk.bar', n: 1 }), 'milk chocolate bar');
  assert.equal(F.trayName({ id: 'rose', n: 1 }), '');
});

test('a fresh save is dark chocolate hearts with nothing on the tray', () => {
  assert.deepEqual(F.fresh(), { cocoa: 70, shape: 'heart', batch: null, tray: null, made: 0, seen: false });
});

test('clean() keeps a good save as it is', () => {
  const s = { cocoa: 40, shape: 'truffle', batch: { id: 'choco.milk.truffle', t: 20 }, tray: null, made: 12, seen: true };
  assert.deepEqual(F.clean(s), s);
});

test('clean() survives rubbish and makes a valid save', () => {
  for (const raw of [null, undefined, 'x', 5, [], true, () => 1]) assert.deepEqual(F.clean(raw), F.fresh());
  const c = F.clean({
    cocoa: 'abc', shape: 'cake', made: -4, seen: 'yes',
    batch: { id: 'rose', t: 'x' },
    tray: { id: 'choco.dark.heart', n: 99 }
  });
  assert.equal(c.cocoa, 70);
  assert.equal(c.shape, 'heart');
  assert.equal(c.made, 0);
  assert.equal(c.seen, false);
  assert.equal(c.batch, null);                 // 'rose' is not a chocolate
  assert.deepEqual(c.tray, { id: 'choco.dark.heart', n: 6 });
});

test('clean() keeps only chocolates, rounds the cocoa and ends a batch that was already done', () => {
  assert.equal(F.clean({ tray: { id: 'rose', n: 3 } }).tray, null);
  assert.equal(F.clean({ tray: { id: 'choco.dark.heart', n: 0 } }).tray, null);
  assert.equal(F.clean({ cocoa: 43 }).cocoa, 45);
  assert.equal(F.clean({ cocoa: 500 }).cocoa, 100);
  assert.equal(F.clean({ cocoa: -20 }).cocoa, 0);
  const done = F.clean({ batch: { id: 'choco.white.bar', t: 0 } });
  assert.equal(done.batch, null);
  assert.deepEqual(done.tray, { id: 'choco.white.bar', n: 6 });
  assert.equal(F.clean({ batch: { id: 'choco.white.bar', t: 10 }, tray: { id: 'choco.dark.bar', n: 2 } }).tray.id, 'choco.dark.bar');
});

test('the bundle numbers come from data.js', () => {
  assert.equal(D.BUNDLE.treats, 3);
  assert.equal(D.BUNDLE.flowers, 3);
  assert.equal(Math.round((D.BUNDLE.bonus - 1) * 100), 25);
});
