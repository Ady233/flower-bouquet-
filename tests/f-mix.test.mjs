// Flora's greenhouse: six beds, the growing, picking, names and old saves. The rules are in js/f-mix-data.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as F from '../js/f-mix-data.js';

test('nothing in the greenhouse costs money: no prices, and a fresh save has six empty beds', () => {
  assert.equal(F.POT_COST, undefined);                       // the prices of the pots are gone
  assert.equal('POTS' in F, false);                          // and the pot count
  assert.equal(F.BEDS, 6);
  assert.deepEqual(F.fresh(), { plants: [null, null, null, null, null, null], found: {}, names: {} });
});

test('a flower takes 90 seconds for common parents, and more for rarer ones', () => {
  assert.equal(F.growSeconds('mixed_none'), 90); // not a flower: falls back to common
  assert.equal(F.growSeconds(D.mixId('tulip', 'crocus')), 90);   // both common
  assert.equal(F.growSeconds(D.mixId('rose', 'iris')), 120);     // uncommon
  assert.equal(F.growSeconds(D.mixId('lily', 'poppy')), 150);    // rare
  assert.equal(F.growSeconds(D.mixId('rainbow', 'tulip')), 180); // magic
});

test('a mixed flower sells for the two parents together', () => {
  const id = D.mixId('rose', 'iris');
  assert.equal(D.BY_ID[id].value, D.BY_ID.rose.value + D.BY_ID.iris.value);
});

test('only normal flowers can be mixed, and never the daisy or a mixed one', () => {
  assert.equal(F.mixProblem('rose', 'rose'), 'Two of the same kind can’t be mixed');
  assert.equal(F.mixProblem('rose', 'daisy'), 'Only normal flowers can be mixed');
  assert.equal(F.mixProblem('daisy', 'rose'), 'Only normal flowers can be mixed');
  assert.equal(F.mixProblem('rose_iris', 'rose'), 'Only normal flowers can be mixed');
  assert.equal(F.mixProblem('rose', null), 'Pick two flowers');
  assert.equal(F.mixProblem('rose', 'iris'), null);
  assert.equal(F.mixable('__proto__'), false);
  assert.equal(F.mixable('constructor'), false);
});

test('unpaid flowers and other kinds of source can not be used', () => {
  assert.equal(F.usable({ id: 'rose', src: 'u' }), false);
  assert.equal(F.usable({ id: 'rose', src: 'g' }), true);
  assert.equal(F.usable({ id: 'rose', src: 's' }), true);
  assert.equal(F.usable({ id: 'daisy', src: 'g' }), false);
  assert.equal(F.usable({ id: 'rose_iris', src: 'g' }), false);
});

test('available counts kinds from the hand and the table, without unpaid, daisies or mixed ones', () => {
  const hand = [{ id: 'rose', src: 'g' }, { id: 'iris', src: 'u' }, { id: 'daisy', src: 'g' }, { id: 'rose_iris', src: 'g' }];
  const table = [{ id: 'rose', src: 's' }, { id: 'tulip', src: 'g' }];
  assert.deepEqual(F.available(hand, table), [{ id: 'tulip', n: 1 }, { id: 'rose', n: 2 }]); // in flower book order
});

test('takeTwo takes one of each from the hand first, then from the table, and leaves the inputs alone', () => {
  const hand = [{ id: 'rose', src: 'g' }, { id: 'iris', src: 'g' }, { id: 'rose', src: 's' }];
  const table = [{ id: 'tulip', src: 'g' }, { id: 'iris', src: 's' }];
  const r = F.takeTwo(hand, table, 'rose', 'tulip');
  assert.deepEqual(r.hand, [{ id: 'iris', src: 'g' }, { id: 'rose', src: 's' }]);
  assert.deepEqual(r.table, [{ id: 'iris', src: 's' }]);
  assert.equal(hand.length, 3); assert.equal(table.length, 2);  // not changed
  assert.equal(F.takeTwo(hand, table, 'rose', 'poppy'), null);  // no poppy anywhere
  assert.equal(F.takeTwo([{ id: 'rose', src: 'u' }], [], 'rose', 'iris'), null); // unpaid is not taken
});

test('a plant gives four flowers, waits at ready until picked, and a long step does not skip any', () => {
  const p = F.newPlant('rose_iris');
  assert.deepEqual(p, { id: 'rose_iris', left: 4, t: 120, ready: false });
  assert.equal(F.advance(p, 100), false); assert.ok(Math.abs(p.t - 20) < 1e-9);
  assert.equal(F.advance(p, 500), true);  // became ready on this step, once
  assert.deepEqual(p, { id: 'rose_iris', left: 4, t: 0, ready: true });
  assert.equal(F.advance(p, 5000), false); assert.equal(p.ready, true); // waits, no time is banked
  assert.equal(F.picked(p), p); assert.deepEqual([p.left, p.ready, p.t], [3, false, 120]); // next one starts again
  F.picked(p); F.advance(p, 120); F.picked(p); F.advance(p, 120);
  assert.equal(p.left, 1);
  assert.equal(F.picked(p), null);  // the fourth and last flower
});

test('a plant that is not growing does not move', () => {
  assert.equal(F.advance(null, 10), false);
  const p = { id: 'tulip_crocus', left: 2, t: 0, ready: true };
  assert.equal(F.advance(p, 10), false); assert.equal(p.t, 0);
});

test('the first free bed is found, and a full house has none', () => {
  assert.equal(F.firstFree(F.fresh().plants), 0);
  const p = F.newPlant('rose_iris');
  assert.equal(F.firstFree([p, p, null, p, null, p]), 2);   // the third bed is the first free one
  assert.equal(F.firstFree([p, p, p, p, p, p]), -1);        // all beds full: nothing to give them to
});

test('a flower is counted up to 300 and a clock shows minutes and seconds', () => {
  assert.equal(F.countUp({}, 'rose_iris'), 1);
  assert.equal(F.countUp({ rose_iris: 300 }, 'rose_iris'), 300);
  assert.equal(F.clock(80), '1:20'); assert.equal(F.clock(0), '0:00'); assert.equal(F.clock(59.2), '1:00'); assert.equal(F.clock(-3), '0:00');
});

test('names keep letters of any language, digits and a few marks, and are cut to NAME_MAX characters', () => {
  assert.equal(F.cleanName('Moon rose!'), 'Moon rose!');
  assert.equal(F.cleanName('שושנה ורודה'), 'שושנה ורודה');          // Hebrew kept
  assert.equal(F.cleanName('Ça va, l’ami - 2.'), 'Ça va l’ami - 2.'); // the comma is not allowed
  const bad = F.cleanName('<img src=x onerror=alert(1)>');
  assert.ok(bad.length <= F.NAME_MAX); assert.doesNotMatch(bad, /[<>&"=()]/);
  assert.equal(F.cleanName('say "hi" & bye'), 'say hi bye');
  assert.equal(F.cleanName('   '), '');
  assert.equal(F.cleanName(42), '');
  assert.equal(F.cleanName('a'.repeat(50)).length, F.NAME_MAX);
  assert.equal(Array.from(F.cleanName('שלום'.repeat(10))).length, F.NAME_MAX);
});

test('clean() drops bad ids, bad numbers, bad names and keys that are not flowers', () => {
  const raw = {
    plants: [
      { id: 'rose_iris', left: 3, t: 50, ready: false },
      { id: 'rose_rose', left: 2, t: 5 },
      { id: '__proto__', left: 1, t: 1 },
      { id: 'daisy_rose', left: 1, t: 1 },
      null, null
    ],
    found: { rose_iris: 1e9, rose_rose: 3, '__proto__': 4, constructor: 2, tulip_crocus: -5, iris_lily: 7.9 },
    names: { rose_iris: '<b>Moon</b> rose', iris_lily: '   ', rose_rose: 'no', '__proto__': 'yes' }
  };
  const c = F.clean(raw);
  assert.equal(c.plants.length, 6);
  assert.deepEqual(c.plants[0], { id: 'rose_iris', left: 3, t: 50, ready: false });
  assert.deepEqual(c.plants.slice(1), [null, null, null, null, null]);
  assert.deepEqual(c.found, { rose_iris: 300, tulip_crocus: 1, iris_lily: 7 }); // a count below 1 becomes 1, bad ids go
  assert.deepEqual(c.names, { rose_iris: 'bMoonb rose' }); // < > / are not allowed
  assert.equal(Object.getPrototypeOf(c.found), Object.prototype);
  assert.equal(Object.hasOwn(c.found, '__proto__'), false);
});

test('clean() keeps every plant that is in a bed, and makes a plant ready when its time is up', () => {
  const raw = { plants: [{ id: 'tulip_crocus', left: 9, t: -4, ready: false }, null, { id: 'iris_lily', left: 1, t: 1, ready: false }, null, null, { id: 'rose_iris', left: 2, t: 30, ready: false }] };
  const c = F.clean(raw);
  assert.deepEqual(c.plants, [{ id: 'tulip_crocus', left: 4, t: 0, ready: true }, null, { id: 'iris_lily', left: 1, t: 1, ready: false }, null, null, { id: 'rose_iris', left: 2, t: 30, ready: false }]);
  assert.equal(F.clean(null).plants.length, 6); assert.equal(F.clean('rubbish').plants.every(p => p === null), true);
  assert.equal(F.clean({ plants: 'nope', found: 'nope', names: 5 }).plants.every(p => p === null), true);
});

test('an old save with three beds keeps its plants and gets three empty beds; old pot numbers are ignored', () => {
  const old = { pots: 3, plants: [{ id: 'rose_iris', left: 4, t: 120, ready: false }, null, { id: 'tulip_crocus', left: 2, t: 90, ready: false }] };
  const c = F.clean(old);
  assert.equal(c.plants.length, 6);
  assert.deepEqual(c.plants[0], { id: 'rose_iris', left: 4, t: 120, ready: false });
  assert.equal(c.plants[1], null);
  assert.deepEqual(c.plants[2], { id: 'tulip_crocus', left: 2, t: 90, ready: false });
  assert.deepEqual(c.plants.slice(3), [null, null, null]);  // the three new beds are empty
  assert.equal('pots' in c, false);                          // the pot count is not kept
  const oldPlain = F.clean({ pots: 1, plants: [null, null, null] });  // an old save with one pot
  assert.deepEqual(oldPlain.plants, Array(6).fill(null));
});

test('clean() keeps the names of mixed flowers', () => {
  const c = F.clean({ pots: 0, names: { rose_iris: 'Moon rose' }, found: { rose_iris: 2 } });
  assert.deepEqual(c.names, { rose_iris: 'Moon rose' }); assert.deepEqual(c.found, { rose_iris: 2 });
});
