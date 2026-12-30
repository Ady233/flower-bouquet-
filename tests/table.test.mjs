import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOWERS } from '../js/data.js';
import { lyingFlowers } from '../js/flowers3d.js';

const box = g => { const p = g.attributes.position.array, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); } return { lo, hi }; };
test('every flower lies on the table: not in it, not above it, not over the edge', () => {
  const row = { x0: 2, x1: 3, z0: 0, z1: .67, y: 1 };
  for (const { id } of FLOWERS) { const { lo, hi } = box(lyingFlowers([{ id }], [row])); assert.ok(lo[1] >= 1 && lo[1] < 1.01, `${id} is ${lo[1] - 1} off the table`); assert.ok(lo[0] >= 1.999 && hi[0] <= 3.001 && lo[2] >= -.001 && hi[2] <= .671, id); }
});
test('a full table stays inside its rows', () => {
  const { lo, hi } = box(lyingFlowers(FLOWERS.slice(0, 60), [{ x0: 0, x1: 1, z0: 0, z1: .67, y: 1 }, { x0: 2, x1: 3, z0: 0, z1: .67, y: 1 }])); assert.ok(lo[0] >= -.001 && hi[0] <= 3.001 && lo[1] >= 1);
});
