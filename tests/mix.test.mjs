// Mixed flowers: the shape of one flower in the colours of another.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';

test('a mixed flower has its own value, rarity, colour and name', () => {
  const m = D.BY_ID.rose_iris, a = D.BY_ID.rose, b = D.BY_ID.iris;
  assert.equal(m.value, a.value + b.value); assert.equal(m.color, b.color); assert.equal(m.rarity, Math.max(a.rarity, b.rarity)); assert.ok(m.name.length > 2);
  D.mixNames.rose_iris = 'Moon rose'; assert.equal(D.BY_ID.rose_iris.name, 'Moon rose'); delete D.mixNames.rose_iris;
});

test('only two different normal flowers can be mixed', () => {
  for (const id of ['rose_rose', 'rose_', '_rose', 'rose_nothing', 'rose_iris_lily', 'rose_daisy', 'constructor', '__proto__', 'constructor_rose', null, 3, {}]) { assert.equal(D.BY_ID[id], undefined, String(id)); assert.equal(D.mixParts(id), null); }
  assert.equal(D.mixId('rose', 'rose'), null); assert.equal(D.mixId('rose', 'iris'), 'rose_iris');
});

test('no garden flower grows in the greenhouse', () => {
  const { x0, x1, z0, z1 } = D.GREENHOUSE; assert.ok(D.SPOTS.every(s => s.x < x0 || s.x > x1 || s.z < z0 || s.z > z1));
});

test('mixed flowers stay in a save and in a bouquet', () => {
  const S = D.newGame(); S.hand = [{ id: 'rose_iris', src: 'g' }, { id: 'rose_nothing', src: 'g' }]; S.bouquet = { items: [{ id: 'lily_poppy', src: 'g' }, { id: 'tulip', src: 'g' }, { id: 'rose', src: 'g' }], paper: 'mint' };
  for (const T of [D.cleanSave(JSON.parse(JSON.stringify(S))), D.loadGame(JSON.parse(JSON.stringify(S)))]) { assert.deepEqual(T.hand.map(x => x.id), ['rose_iris']); assert.equal(T.bouquet.items.length, 3); assert.ok(D.bouquet(T.bouquet.items).price > 0); }
});
