import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applyTf } from '../assets/js/art/geometry.js';

const ids = ['ukiyo', 'blueprint', 'sketch', 'pixel', 'citypop', 'silent', 'ink'];

test('each hidden scene is an independent on-demand import', async () => {
  const main = await readFile(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /^import .*from ['"]\.\/art\//m);
  assert.doesNotMatch(html, /assets\/js\/art\//);
  for (const id of ids) {
    assert.ok(main.includes(`import('./art/${id}.js')`));
    const module = await import(`../assets/js/art/${id}.js`);
    assert.equal(typeof module.enter, 'function');
  }
});

test('a changed pose updates every canvas, including a mirrored bicycle', () => {
  const ops = [], ctx = {
    translate: (x,y) => ops.push([x, y]), rotate: r => ops.push(r), scale: (x,y) => ops.push([x, y]),
  };
  const n = {};
  applyTf(n, 'translate(7 9) rotate(90 3 5) scale(-1 .5)', ctx);
  assert.deepEqual(ops, [[7,9], [3,5], Math.PI/2, [-3,-5], [-1,0.5]]);
  ops.length = 0;
  applyTf(n, 'translate(-4.3,6)', ctx, ctx);
  assert.deepEqual(ops, [[-4.3,6], [-4.3,6]]);
});

// Exercise real backgrounds, feed effects, resize, pause and exit. Only browser drawing calls are stubbed.
test('all seven styles use one active renderer and return the original world on exit', async t => {
  let active, current, steps = 0, calls = 0;
  const check = (...args) => {
    for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), 'invalid coordinate');
    calls++;
  };
  const path = { closePath() {}, arc: check, moveTo: check, lineTo: check, roundRect: check, addColorStop: check };
  const ctx = {
    ...path, save() {}, restore() {}, translate: check, rotate: check, scale: check, transform: check,
    setTransform: check, resetTransform() {}, getTransform: () => ({}), beginPath() {}, setLineDash() {},
    clearRect: check, fillRect: check, stroke: check, fill: check, clip() {}, drawImage: check,
    fillText: check, strokeText: check, measureText: s => ({ width: s.length * 100, actualBoundingBoxAscent: 107 }),
    createPattern: () => ({}), createLinearGradient: () => path, createRadialGradient: () => path,
    createImageData: (w,h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData() {},
  };
  const env = {
    Path2D: class { constructor(d) { assert.doesNotMatch(d || '', /NaN|undefined|Infinity/); Object.assign(this, path); } },
    document: { createElement: () => ({ getContext: () => ctx, setAttribute() {}, remove() { current = null; } }) },
    matchMedia: () => ({ matches: true }), devicePixelRatio: 2,
  };
  for (const [k,v] of Object.entries(env)) {
    const desc = Object.getOwnPropertyDescriptor(globalThis, k);
    t.after(() => { if (desc) Object.defineProperty(globalThis, k, desc); else delete globalThis[k]; });
    globalThis[k] = v;
  }
  const scene = { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { remove() {} } };
  const world = {
    svg: { after(canvas) { current = canvas; } }, still: true, cam: { x: 0 }, state: { t: 8, wind: -2 },
    L: Object.fromEntries('seaLane farLane mid road fore skyLane fx anno lights'.split(' ').map(k => [k,{ querySelector: () => null }])),
    view: { vw: 800, vh: 1600, w: 400, h: 800, s: 0.5, top: -480, roof: 60, nameHeight: 120 },
    scenery: { palette: { phase: 'night' } },
    effects: [{ fish: true, life: 0.4, ttl: 1, from: [100, 700], end: [350, 400], x: 200, y: 500 }],
    useRenderer(fn) { assert.ok(!active); active = fn; return () => { active = null; }; },
    headless(dt) { steps++; if (!this.still) this.state.t += dt; },
  };
  for (const id of ids) {
    const { enter } = await import(`../assets/js/art/${id}.js`);
    const was = calls, start = steps, clock = world.state.t;
    const art = enter(scene, world);
    assert.equal(scene.dataset.art, id);
    assert.ok(current && calls > was);
    const width = current.width;
    world.view.vw -= 10;
    active(0.016);
    assert.ok(current.width < width);
    assert.equal(world.state.t, clock);
    world.still = false;
    active(0.08);
    assert.equal(steps, start + 2);
    assert.equal(world.state.t, clock + 0.08);
    world.still = true;
    art.exit();
    assert.equal(scene.dataset.art, undefined);
    assert.equal(active, null);
    assert.equal(current, null);
  }
});
