import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTf } from '../assets/js/art/geometry.js';
import { SPECIMENS } from '../assets/js/scene/specimens.js';

// Exercise the actual poses and SVG transforms without starting a browser or timers.
function build(t, id) {
  const nodes = [];
  function make() {
    const node = {
      attrs: {},
      setAttribute(key, value) { this.attrs[key] = String(value); },
      appendChild(child) { child.parent = this; },
      append(...children) { for (const child of children) this.appendChild(child); },
    };
    nodes.push(node);
    return node;
  }
  globalThis.document = { createElementNS: make };
  t.after(() => { delete globalThis.document; });
  const world = { state: { lang: 'en' }, toView: (_, point) => point, puff() {} };
  const rig = SPECIMENS.find(d => d.id === id).build({ g: make(), inst: { face: 1 }, world });
  let clock = 0;
  const step = (dt = 0, s = 0, wind = 0) => rig.update({ dt, t: clock += dt, s, v: 0, wind });
  function run(seconds) {
    for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05);
  }
  step();
  return { rig, nodes, step, run };
}

test('the two upper bikes balance against either gust', t => {
  const { nodes, step } = build(t, 'recursion');
  const tower = nodes.filter(n => n.attrs.transform?.endsWith('scale(.52)'));
  assert.equal(tower.length, 2);
  for (const wind of [-2.5, 2.5]) {
    step(0.05, 0, wind);
    for (const level of tower) {
      const angle = Number(level.attrs.transform.match(/rotate\((.+?)\)/)[1]);
      assert.ok(angle * Math.sign(wind) < -4);
    }
  }
});

test('the thinker lifts a foot at the limit, then puts it back', t => {
  const { nodes, step, run } = build(t, 'thinker');
  const [foot] = nodes.filter(n => n.attrs.fill === '#ff8a1f' && n.attrs.d?.startsWith('M-5 -3'));
  const start = foot.attrs.transform;
  run(9);
  const raised = foot.attrs.transform;
  assert.notEqual(raised, start);
  step(0);
  assert.equal(foot.attrs.transform, raised);
  run(1.6);
  assert.equal(foot.attrs.transform, start);
});

test('three cheers steady the chick and release both wheels only once', t => {
  const { rig, nodes, step, run } = build(t, 'finetune');
  const wheels = nodes.filter(n => n.attrs.r === '7.5').map(n => n.parent);
  assert.equal(wheels.length, 2);
  const wobble = () => {
    step(0, -15 * Math.PI);
    const x = rig.beak()[0];
    step(0, 15 * Math.PI);
    return Math.abs(rig.beak()[0] - x);
  };
  let prev = wobble();
  for (let n = 1; n <= 3; n++) {
    rig.trick();
    run(2);
    const amount = wobble();
    assert.ok(amount < prev);
    prev = amount;
    assert.ok(wheels.every(w => (w.attrs.display === 'none') === (n === 3)));
  }
  assert.ok(prev < 0.01);
  rig.trick();
  run(2);
  assert.ok(wheels.every(w => w.attrs.display === 'none'));
});

test('the courier stows the letter before swallowing and accounts for each catch once', t => {
  const { rig, nodes, step, run } = build(t, 'courier');
  const letter = nodes.find(n => n.attrs.r === '3' && n.attrs.fill === '#ef4b3b').parent;
  const fish = nodes.find(n => n.attrs.fill === '#7cc4ee').parent;
  let fed = 0;
  const done = () => fed++;
  rig.catchFish(done);
  run(0.8);
  assert.equal(letter.attrs.display, 'inline');
  assert.equal(fish.attrs.display, 'inline');
  rig.catchFish(done);
  run(0.9);
  assert.equal(letter.attrs.display, 'none');
  assert.equal(fed, 0);
  step(0);
  assert.equal(fed, 0);
  run(0.4);
  assert.equal(fish.attrs.display, 'none');
  assert.equal(fed, 2);
  run(2);
  assert.equal(letter.attrs.display, 'inline');
  rig.catchFish(done);
  rig.onHide();
  run(3);
  assert.equal(fed, 3);
});

// Project a point through the same SVG transform chain used by the painted renderer.
function project(node, x, y) {
  const chain = [];
  for (; node; node = node.parent) if (node.attrs.transform) chain.unshift(node);
  let dx = 0, dy = 0, angle = 0;
  const context = {
    rotate(a) { angle += a; },
    translate(u, v) {
      dx += u * Math.cos(angle) - v * Math.sin(angle);
      dy += u * Math.sin(angle) + v * Math.cos(angle);
    },
  };
  for (const n of chain) applyTf(n, n.attrs.transform, context);
  context.translate(x, y);
  return [dx, dy];
}

test('fish and winter breath follow the drawn bill throughout each moving pose', t => {
  for (const id of ['control', 'unicycle', 'ood', 'peloton', 'baseline']) {
    const { rig, nodes, step } = build(t, id);
    const bill = id === 'baseline' ? nodes.find(n => n.attrs.fill === '#ffd400') : nodes.filter(n => n.face).at(-1);
    rig.trick();
    for (let i = 0; i < 60; i++) {
      step(0.05, i * 5, i < 30 ? -2.5 : 2.5);
      const [x, y] = id === 'baseline' ? project(bill, 42, 2) : project(bill, 50, 14);
      const [bx, by] = rig.beak();
      // The rig rounds SVG translations and angles to tenths.
      assert.ok(Math.hypot(x - bx, y - by) < 0.15, id);
    }
  }
});

test('changing cadence after an hour of riding keeps cranks and flag continuous', t => {
  for (const id of ['inversion', 'tandem', 'papers']) {
    const { rig, nodes } = build(t, id);
    const frame = (n, dt) => rig.update({ dt, t: 3600 + n / 60, s: 360000 + n * 100 / 60, v: 100, wind: 0 });
    frame(0, 0);
    const flag = nodes.find(n => n.attrs.d?.startsWith('M92 -166q17 '));
    const crank = nodes.find(n => n.crank);
    const read = () => id === 'papers' ? parseFloat(flag.attrs.d.split('q17 ')[1]) : Number(crank.attrs.transform.match(/rotate\((.+?)\)/)[1]);
    let last = read(), peak = 0;
    rig.trick();
    for (let n = 1; n <= 130; n++) {
      if (n === 48 && id === 'papers') rig.trick();
      frame(n, 1 / 60);
      const value = read(), delta = value - last;
      if (flag) assert.ok(Math.abs(delta) < 4.3);
      else assert.ok(delta > 0 && delta < (id === 'inversion' ? 21 : 7), id);
      peak = Math.max(peak, Math.abs(delta));
      frame(n, 0);
      assert.equal(read(), value);
      last = value;
    }
    assert.ok(peak > { inversion: 12, tandem: 5.5, papers: 2 }[id], id);
  }
});
