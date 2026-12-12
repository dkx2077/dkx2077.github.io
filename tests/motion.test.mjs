import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../assets/js/scene/world.js';

// Drive the real world loop with a deterministic frame queue. Only drawing is stubbed.
test('the scene and painting share one clock, idle while paused and stop off screen', (t) => {
  const frames = new Map();
  let id = 0, now = 0, intersect;
  function frame() {
    assert.equal(frames.size, 1);
    const [key, draw] = frames.entries().next().value;
    frames.delete(key);
    draw(now += 16);
  }
  const noop = () => {};
  const element = () => ({
    dataset: {}, style: { setProperty: noop, removeProperty: noop },
    classList: { remove: noop, toggle: noop }, children: [],
    closest: () => scene, appendChild: noop, setAttribute: noop, addEventListener: noop,
    getBoundingClientRect: () => ({ width: 1280, height: 720 }),
  });
  const scene = { ...element(), querySelector: () => ({ ...element(), offsetHeight: 64 }) };
  const env = {
    document: { createElementNS: element, addEventListener: noop },
    matchMedia: () => ({ matches: false }),
    ResizeObserver: class { observe() {} },
    IntersectionObserver: class {
      constructor(callback) { intersect = (isIntersecting) => callback([{ isIntersecting }]); }
      observe() {}
    },
    requestAnimationFrame: (fn) => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: (key) => frames.delete(key),
  };
  const saved = Object.getOwnPropertyDescriptors(globalThis);
  t.after(() => {
    for (const key of Object.keys(env)) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
      else delete globalThis[key];
    }
  });
  Object.assign(globalThis, env);

  const world = createWorld(scene);
  world.setPaused(true);
  world.start();
  frame();
  assert.equal(frames.size, 0);
  world.setTime(23);
  world.setWind(1.5);
  frame();
  assert.equal(world.state.wind, 1.5);
  assert.equal(world.scenery.moonAt().up, true);
  assert.equal(world.state.t, 0);
  assert.equal(frames.size, 0);

  let painted = 0;
  const detach = world.useRenderer((dt) => { world.headless(dt); painted++; });
  frame();
  assert.equal(frames.size, 0);
  world.setPaused(false);
  frame();
  assert.ok(world.state.t > 0);
  assert.equal(painted, 2);
  intersect(false);
  world.setTime(12);
  assert.equal(frames.size, 0);
  intersect(true);
  intersect(false);
  intersect(true);
  frame();
  assert.equal(world.scenery.moonAt().up, false);
  assert.equal(painted, 3);
  detach();
  frame();
  assert.equal(painted, 3);
  world.setPaused(true);
  frame();
  assert.equal(frames.size, 0);
});
