import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { version, FILES } from '../tools/version.mjs';

test('version.json is up to date (run `npm run version`)', () => {
  const { v, files } = JSON.parse(readFileSync(new URL('../version.json', import.meta.url)));
  assert.equal(v, version()); assert.deepEqual(files, FILES);
});
