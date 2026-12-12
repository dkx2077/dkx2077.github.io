import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chickStep, setupCrossing } from '../assets/js/scene/crossing.js';
import { setupEncounters, cheerAlongside } from '../assets/js/scene/encounters.js';
import { createTracker, detection, relation } from '../assets/js/scene/tracking.js';
import { SPECIMENS, remix } from '../assets/js/scene/specimens.js';
import { bikeAt } from '../assets/js/scene/triggers.js';
import { STR } from '../assets/js/i18n.js';

function rig(t) {
  const node = () => ({
    attrs: {}, children: [], dataset: {},
    get firstElementChild() { return this.children[0]; },
    get lastChild() { return this.children.at(-1); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    appendChild(child) { this.append(child); },
    append(...list) {
      for (const n of list) {
        n.remove?.();
        n.parentNode = this;
        this.children.push(n);
      }
    },
    remove() {
      if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
      this.parentNode = null;
    },
    insertBefore(n) { this.append(n); },
  });
  globalThis.document = { createElementNS: node };
  t.after(() => { delete globalThis.document; });
  const fns = [], state = { t: 0, wind: 0, season: 'spring' };
  const world = {
    state, cam: { x: 2300 }, view: { vw: 1200, top: 0, roof: 50, s: 1 },
    scenery: { palette: { phase: 'day', lights: 0 } },
    L: { fx: node(), lights: node(), fore: node(), road: node(), farLane: node(), anno: node() },
    instances: [], crossing: {}, tick: fn => fns.push(fn),
    find: id => world.instances.find(i => i.def.id === id),
  };
  function step(dt) {
    state.t += dt;
    for (const fn of fns) fn(state, dt);
  }
  function rider(id, x = 2300, y = 848) {
    const i = { vis: true, sx: 600, x, y, par: 0.9, k: 0.9, v: 90, face: 1, road: true,
      def: { id, checks: ['y', 'y', 'y'], boxes: [['pelican', -80, -250, 190, 230]] },
      anno: node(), pill: node(), pillTop: -280 };
    world.instances.push(i);
    return i;
  }
  return { world, node, step, rider };
}

test('traffic waits for the last chick to turn, catch the fish and finish crossing', t => {
  const { world, step } = rig(t);
  const crossing = setupCrossing(world);
  const youngest = world.L.fore.lastChild;
  crossing.press();
  step(1.81);
  step(4.9);
  const freeze = youngest.attrs.transform;
  assert.equal(youngest.lastChild.attrs.display, 'inline');
  step(0.2);
  assert.equal(youngest.attrs.transform, freeze);
  assert.equal(chickStep(5).reaching, 0);
  const near = youngest.firstElementChild.lastChild;
  let lifted = false;
  for (let n = 0; n < 72; n++) {
    step(0.05);
    if (near.joints.foot[1] < -5) lifted = true;
  }
  assert.ok(lifted, 'the chick must take steps again after the catch');
  assert.equal(world.crossing.red, true);
  assert.equal(youngest.attrs.display, 'inline');
  step(1.6);
  assert.equal(youngest.attrs.display, 'none');
  assert.equal(world.crossing.red, false);
});

test('wind and a flag wave can each trigger a catch, while the lamp follows pedalling only at night', t => {
  const { world, step, rider } = rig(t);
  const papers = rider('papers'), bike = rider('overfit');
  rider('finetune');
  setupEncounters(world);
  const paper = world.L.fx.firstElementChild, lamp = world.L.lights.firstElementChild;
  world.state.wind = -2.5;
  step(0.05);
  step(1.65);
  assert.equal(paper.attrs.display, 'inline');
  assert.match(paper.firstElementChild.attrs.transform, /scale\(-/);
  const page = paper.lastChild.attrs.transform;
  step(0);
  assert.equal(paper.lastChild.attrs.transform, page);
  bike.power = 0.8;
  step(2);
  assert.equal(lamp.attrs.display, 'none');
  assert.equal(paper.attrs.display, 'none');
  world.scenery.palette.lights = 1;
  world.state.wind = 0;
  papers.waved = true;
  step(0.05);
  assert.equal(paper.attrs.display, 'inline');
  assert.equal(lamp.attrs.opacity, '0.8');
  bike.power = 0;
  step(0.05);
  assert.equal(lamp.attrs.display, 'none');
});

test('the nearest visible oncoming rider answers the chick', t => {
  const { world, rider } = rig(t);
  const chick = rider('finetune'), nearest = rider('control'), far = rider('papers'), hidden = rider('legacy');
  chick.face = -1;
  nearest.sx = 640;
  far.sx = 780;
  hidden.vis = false;
  cheerAlongside(chick, world.instances, 1200, 1);
  assert.equal(nearest.waveAt, 1.16);
  for (const i of [far, hidden, chick]) assert.equal(i.waveAt, undefined);
});

test('winter breath leaves the mirrored thinker on the bill side', t => {
  const { world, step, rider, node } = rig(t);
  for (const id of ['papers', 'overfit', 'finetune']) rider(id).api = {};
  const i = rider('thinker');
  i.def = SPECIMENS.find(d => d.id === 'thinker');
  i.api = i.def.build({ g: node(), inst: i, world });
  i.api.update({ t: 0, dt: 0, s: 0, v: 0, wind: 0 });
  i.v = i.phase = 0;
  let cloud;
  i.root = { after(n) { cloud = n; } };
  world.toView = (_, point) => point;
  world.state.season = 'winter';
  setupEncounters(world);
  step(0.4);
  const x = parseFloat(cloud.attrs.transform.slice('translate('.length));
  assert.ok(x < i.api.beak()[0] - 35);
});

test('a generated unicyclist has a narrow wheel target and waves with its free wing', t => {
  const { world, rider, node } = rig(t);
  const d = remix(4, 22), i = rider(d.id), g = node();
  i.def = d;
  assert.deepEqual(d.boxes, SPECIMENS.find(d => d.id === 'unicycle').boxes);
  assert.equal(bikeAt(i, i.sx, i.y - 50 * i.k), true);
  assert.equal(bikeAt(i, i.sx + 110 * i.k, i.y - 50 * i.k), false);
  const api = d.build({ g, inst: i, world });
  const pose = wave => {
    api.update({ t: 1, dt: 0, s: 90, v: 90, wind: 0, wave });
    return g.lastChild.lastChild.attrs.d;
  };
  const idle = pose(0);
  assert.notEqual(pose(0.5), idle);
  assert.equal(pose(1), idle);
});

test('the relation reverses the arrow without swapping nouns in either language', t => {
  const { node } = rig(t);
  for (const lang of ['en', 'zh']) {
    const arrows = [false, true].map(reverse => {
      const parent = node();
      relation(parent, reverse, STR[lang], lang);
      const g = parent.firstElementChild;
      assert.deepEqual(g.children.filter(n => n.textContent).map(n => n.textContent),
        ['pelican', 'bicycle', 'rides'].map(k => STR[lang][k]));
      return g.lastChild.attrs.transform;
    });
    assert.match(arrows[0], /scale\(1 1\)/);
    assert.match(arrows[1], /scale\(-1 1\)/);
  }
});

test('an occluded tracker recovers, the false sign clears, and a sprint restores night detection', t => {
  const { world, step, rider } = rig(t);
  const a = rider('control'), b = rider('inversion', 2300, 940), gym = rider('overfit');
  b.v = -90;
  gym.def.still = true;
  for (const i of world.instances) detection(i, STR.en);
  world.tick(createTracker(world, () => STR.en));
  world.state.evalOn = true;
  step(0);
  const sign = world.L.anno.firstElementChild;
  assert.equal(sign.lastChild.textContent, 'pelican?');
  b.sx -= 70;
  step(0.575);
  assert.equal(a.frame.attrs.transform, 'translate(-70 92)');
  step(1.1);
  assert.equal(a.frame.attrs.transform, '');
  assert.equal(sign.attrs.display, 'none');
  world.scenery.palette.phase = 'night';
  step(0);
  assert.equal(gym.frame.attrs.display, 'none');
  assert.equal(gym.search.attrs.display, 'inline');
  gym.power = 1;
  step(0.1);
  assert.equal(gym.frame.attrs.display, 'inline');
  assert.equal(gym.search.attrs.display, 'none');
  assert.deepEqual(gym.def.checks, ['y', 'y', 'y']);
});

test('the standalone contact sheet avoids the homepage scene visibility and sizing rules', async () => {
  const sheet = await readFile(new URL('../tools/sheet.html', import.meta.url), 'utf8');
  const svg = sheet.match(/<svg\b[^>]*>/)?.[0];
  assert.ok(svg);
  assert.doesNotMatch(svg, /\bworld-svg\b/);
  for (const dimension of ['width', 'height', 'viewBox']) assert.ok(sheet.includes("s.setAttribute('" + dimension + "'"));
});
