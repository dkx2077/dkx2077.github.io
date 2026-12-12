import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { title } from '../assets/js/art/stage.js';
import { applyTf, readMonument } from '../assets/js/art/geometry.js';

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

test('a different typeface retains the two DOM word centres, widths and baselines', () => {
  const transforms = [];
  const c = {
    globalAlpha: 1, save() {}, restore() {},
    translate(x, y) { this.centre = [x, y]; },
    scale(x, y) { this.size = [x, y]; },
    measureText: text => ({ width: text.length * 72, actualBoundingBoxAscent: 96 }),
  };
  for (const secondLine of [false, true]) {
    transforms.length = 0;
    c.globalAlpha = 1;
    const words = [
      { text: 'KAIXIN', x: 80, y: 260, w: 540 },
      { text: 'DENG', x: secondLine ? 170 : 685, y: secondLine ? 362 : 260, w: 360 },
    ];
    title({ c, name: { words, cap: 84, opacity: 0.2 } }, {
      font: 'bold 150px Georgia, serif',
      draw(c, text, width, cap) {
        transforms.push([text, ...c.centre, width * c.size[0], cap * c.size[1], c.globalAlpha]);
      },
    });
    assert.deepEqual(transforms, [
      ['KAIXIN', 350, 260, 540, 84, 0.2],
      ['DENG', secondLine ? 350 : 865, secondLine ? 362 : 260, 360, 84, 0.2],
    ]);
  }
});

// A page offset, unequal letter widths, a narrow I, and switchable CSS wrapping.
function heading() {
  const layout = { stacked: true, reads: 0 };
  const base = { left: 40, top: -130 };
  const spans = ['Kaixin', 'Deng'].map((data, i) => ({
    firstChild: { data, nodeType: 3, i },
    getBoundingClientRect() {
      return { top: base.top + 270 + (layout.stacked ? i * 48 : 0), height: 48 };
    },
  }));
  const monument = { style: { opacity: '1' }, querySelectorAll: () => spans };
  const range = {
    setStart(node, index) { this.node = node; this.index = index; },
    setEnd() {},
    getBoundingClientRect() {
      layout.reads++;
      const { node, index } = this, width = letter => letter === 'i' ? 16 : 36;
      const x = node.i ? (layout.stacked ? 128 : 227) : (layout.stacked ? 112 : 29);
      const offset = [...node.data.slice(0, index)].reduce((sum, letter) => sum + width(letter), 0);
      return { left: base.left + x + offset, width: width(node.data[index]) };
    },
  };
  return { layout, monument, range, getBoundingClientRect: () => base };
}

// Exercise real backgrounds, feed effects, resize, pause and exit. Only browser drawing calls are stubbed.
test('all seven styles use one active renderer and return the original world on exit', async t => {
  let active, current, steps = 0, calls = 0;
  const check = (...args) => {
    for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), 'invalid coordinate');
    calls++;
  };
  const headingDOM = heading();
  const { range, layout, monument, getBoundingClientRect } = headingDOM;
  const path = { rect: check, ellipse: check, closePath() {}, arc: check, moveTo: check, lineTo: check, roundRect: check, addColorStop: check };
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
    getComputedStyle: () => ({ fontSize: '60px', fontWeight: '900', fontFamily: 'Archivo' }),
    document: { createRange: () => range, createElement: () => ({ getContext: () => ctx, setAttribute() {}, remove() { current = null; } }) },
    matchMedia: () => ({ matches: true }), devicePixelRatio: 2,
  };
  for (const [k,v] of Object.entries(env)) {
    const desc = Object.getOwnPropertyDescriptor(globalThis, k);
    t.after(() => { if (desc) Object.defineProperty(globalThis, k, desc); else delete globalThis[k]; });
    globalThis[k] = v;
  }
  const scene = { getBoundingClientRect, dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { remove() {} } };
  const name = readMonument(scene, monument, ctx, 1.5);
  assert.equal(name.fs, 90);
  assert.equal(name.words[0][2].ch, 'I');
  assert.equal(name.words[0][2].x, 184);
  assert.equal(name.words[0][2].w, 16);
  assert.equal(name.words[1][0].y - name.words[0][0].y, 48);
  assert.equal(name.words[1][0].x, 128);
  const world = {
    monument, svg: { after(canvas) { current = canvas; } }, still: true, cam: { x: 0 }, state: { t: 8, wind: -2, meteor: { x: 333, y: 190, tx: 302, ty: 178, alpha: 0.72 } },
    L: Object.fromEntries('far sea seaLane land farLane mid road fore skyLane fx anno lights'.split(' ').map(k => [k,{ querySelector: () => null }])),
    view: { vw: 800, vh: 1600, w: 400, h: 800, s: 0.5, top: -480, roof: 60, nameHeight: 120 },
    scenery: {
      palette: { phase: 'night', lights: 0.8 }, stars: [[120, 220, 3]],
      leanAt: () => ({ a: 18, b: -19 }), cloudsAt: () => [{ x: 54, y: 132, r: 57 }],
      moonAt: () => ({ x: 145, y: 65, r: 48, up: true }), sunsetAt: () => ({ x: 340, y: 115, r: 54, up: false }),
    },
    effects: [{ fish: true, life: 0.4, ttl: 1, from: [100, 700], end: [350, 400], x: 200, y: 500 }],
    useRenderer(fn) { assert.ok(!active); active = fn; return () => { active = null; }; },
    headless(dt) { steps++; if (!this.still) this.state.t += dt; },
  };
  const furniture = ['hut', 'lamp', 'parasol'].map(kind => ({
    localName: 'g', children: [{}, { getAttribute: () => '#86d3bf' }],
    getAttribute: k => k === 'data-f' ? kind : null,
  }));
  furniture[0].nextElementSibling = furniture[1];
  furniture[1].nextElementSibling = furniture[2];
  world.L.land.firstElementChild = furniture[0];
  for (const id of ids) {
    layout.stacked = true;
    layout.reads = 0;
    const { enter } = await import(`../assets/js/art/${id}.js`);
    const was = calls, start = steps, clock = world.state.t;
    const art = enter(scene, world);
    assert.equal(scene.dataset.art, id);
    assert.ok(current && calls > was);
    assert.equal(layout.reads, 10);
    const width = current.width;
    layout.stacked = false;
    world.view.layout = (world.view.layout || 0) + 1;
    world.view.vw -= 10;
    active(0.016);
    assert.ok(current.width < width);
    assert.equal(layout.reads, 20, 'remeasure on wrap');
    assert.equal(world.state.t, clock);
    world.still = false;
    active(0.08);
    assert.equal(steps, start + 2);
    assert.equal(layout.reads, 20, 'steady frames do not force a layout read');
    assert.equal(world.state.t, clock + 0.08);
    world.still = true;
    art.exit();
    assert.equal(scene.dataset.art, undefined);
    assert.equal(active, null);
    assert.equal(current, null);
  }
});
