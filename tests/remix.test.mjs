import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIMENS, remix } from '../assets/js/scene/specimens.js';

test('generated unicycles receive the same partial credit as the original unicycle', () => {
  const original = SPECIMENS.find(d => d.id === 'unicycle');
  const rider = remix(4, 22);
  assert.match(rider.prompt.en, /unicycle/);
  assert.match(rider.prompt.zh, /独轮车/);
  assert.deepEqual(rider.checks, ['y', 'h', 'y']);
  assert.equal(rider.verdict.pass, null);
  assert.deepEqual(rider.verdict, original.verdict);
  assert.deepEqual(rider.why, original.why);
  for (const lang of ['en', 'zh']) assert.ok(rider.why[lang]);
});

test('generated bicycles still pass all three checks', () => {
  const rider = remix(1, 22);
  assert.match(rider.prompt.en, /bicycle/);
  assert.deepEqual(rider.checks, ['y', 'y', 'y']);
  assert.equal(rider.verdict.pass, true);
});
