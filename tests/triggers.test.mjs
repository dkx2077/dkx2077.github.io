import test from 'node:test';
import assert from 'node:assert/strict';
import { baselineSequence, bikeAt, gale, ridgeOpen, sunsetOpen } from '../assets/js/scene/triggers.js';
import { moonUp } from '../assets/js/scene/scenery.js';

test('time, season and wind gates include both endpoints and both wind directions', () => {
  for (const sign of [-1, 1]) {
    assert.equal(gale(sign * 1.65), false);
    assert.equal(gale(sign * 1.7), true);
    for (const h of [5.5, 6.5, 7.5]) {
      assert.equal(ridgeOpen(h, sign * 0.25), true);
      assert.equal(ridgeOpen(h, sign * 0.3), false);
    }
  }
  for (const h of [5.49, 7.51]) assert.equal(ridgeOpen(h, 0), false);
  for (const h of [18.25, 18.5, 18.75]) {
    assert.equal(sunsetOpen(h, 'summer'), true);
    assert.equal(sunsetOpen(h, 'autumn'), false);
  }
  for (const h of [18.24, 18.76]) assert.equal(sunsetOpen(h, 'summer'), false);
  for (const h of [19, 23.99, 0, 5.5]) assert.equal(moonUp(h), true);
  for (const h of [5.51, 18.99]) assert.equal(moonUp(h), false);
});

test('the long press stays on a scaled, mirrored and bobbing bicycle', () => {
  const i = { sx: 108, y: 215, k: 0.5, face: -1, bobY: 7,
    def: { boxes: [['pelican', -9, -100, 50, 40], ['bicycle', 20, -50, 40, 50]] } };
  assert.equal(bikeAt(i), true);
  assert.equal(bikeAt(i, 78, 222), true);
  assert.equal(bikeAt(i, 98, 197), true);
  assert.equal(bikeAt(i, 99, 197), false);
  assert.equal(bikeAt(i, 93, 196), false);
  assert.equal(bikeAt(i, 128, 205), false);
  i.def.boxes.pop();
  assert.equal(bikeAt(i), false);
  assert.equal(bikeAt(null), false);
});

test('a stationary triple tap survives camera motion and consumes the sequence once', () => {
  const taps = baselineSequence(), pointer = { x: 35, y: 120 };
  assert.equal(taps.tap(pointer, 20), false);
  assert.equal(taps.follows({ x: 53, y: 120 }, 570), true);
  assert.equal(taps.follows({ x: 53, y: 121 }, 570), false);
  assert.equal(taps.follows(pointer, 571), false);
  assert.equal(taps.tap(pointer, 580), false);
  assert.equal(taps.tap(pointer, 730), true);
  assert.equal(taps.follows(pointer, 731), false);
  assert.equal(taps.tap(pointer, 732), false);
});

test('card and keyboard activations count, timeout and cancellation start a fresh sequence', () => {
  const taps = baselineSequence();
  assert.equal(taps.tap({ x: 320, y: 220 }, 0), false);
  assert.equal(taps.tap(null, 2799), false);
  assert.equal(taps.follows({ x: 320, y: 220 }, 2800), false);
  assert.equal(taps.tap(null, 5599), false);
  assert.equal(taps.tap(null, 5650), false);
  taps.reset();
  assert.equal(taps.tap(null, 5700), false);
  assert.equal(taps.tap(null, 6000), false);
  assert.equal(taps.tap(null, 8000), true);
});
