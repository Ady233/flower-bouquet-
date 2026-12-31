// The garden lamps keep clear of flower spots, trees and the path.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import { gardenSpots } from '../js/f-lamps.js';

test('garden lamps: 12 of them, and each one is clear of spots, trees and the path', () => {
  const spots = gardenSpots(D);
  assert.equal(spots.length, 12);
  assert.equal(spots.filter(s => s.kind === 'd').length, 2);
  for (const { x, z } of spots) {
    assert.ok(Math.abs(x - D.pathX(z)) >= 1.5, `path at ${x},${z}`);
    for (const s of D.SPOTS) assert.ok(Math.hypot(s.x - x, s.z - z) >= .9, `flower spot near ${x},${z}`);
    for (const [a, b, r] of D.TREES) assert.ok(Math.hypot(a - x, b - z) >= r + 1.2, `tree near ${x},${z}`);
  }
});
