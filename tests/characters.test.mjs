import test from 'node:test';
import assert from 'node:assert/strict';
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
  const rig = SPECIMENS.find(d => d.id === id).build({ g: make(), inst: {} });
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
