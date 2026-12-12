import test from 'node:test';
import assert from 'node:assert/strict';
import { seasonAt, setupSeasons } from '../assets/js/scene/seasons.js';
import { depth } from '../assets/js/scene/scenery.js';

test('local month boundaries, New Year and explicit season previews', () => {
  const months = 'winter winter spring spring spring summer summer summer autumn autumn autumn winter'.split(' ');
  months.forEach((season, month) => {
    const date = new Date(2028, month, 1);
    assert.equal(seasonAt(date).season, season);
    assert.equal(seasonAt(date, 'unexpected').season, season);
    assert.equal(seasonAt(date, 'newyear').newYear, true);
  });
  const midnight = new Date(2027, 0, 1);
  assert.deepEqual(seasonAt(new Date(+midnight - 1)), { season: 'winter', newYear: true });
  assert.deepEqual(seasonAt(midnight), { season: 'winter', newYear: true });
  assert.deepEqual(seasonAt(midnight, 'summer'), { season: 'summer', newYear: false });
  assert.equal(seasonAt(new Date(2027, 0, 2)).newYear, false);
  assert.equal(seasonAt(new Date(2028, 1, 29)).season, 'winter');
});

function scene(t, season) {
  const node = () => ({
    attrs: {}, children: [],
    get firstChild() { return this.children[0]; },
    prepend(n) { n.remove(); this.children.unshift(n); },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] || ''; },
    appendChild(n) { n.parentNode = this; this.children.push(n); },
    remove() { this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); },
  });
  globalThis.document = { createElementNS: node };
  t.after(() => { delete globalThis.document; });
  const L = { mid: node(), land: node(), seaLane: node(), far: node() };
  const hut = node(), parasol = node();
  L.land.appendChild(hut);
  L.land.appendChild(parasol);
  L.land.querySelectorAll = q => q.includes('hut') ? [hut] : q.includes('parasol') ? [parasol] : [];
  const state = { wind: 0, t: 0 };
  const world = {
    L, state, instances: [], cam: { x: 640 },
    view: { w: 1280, vw: 1280, roof: 60, top: 100, s: 1, base: 1, nameHeight: 105 },
    tick(fn) { this.update = dt => { state.t += dt; fn(state, dt); }; },
    scenery: { hour: 12, moonAt() { return { x: 500, up: this.hour === 23 }; } },
  };
  world.requestFrame = () => { world.update(0); };
  const change = setupSeasons(world, season);
  world.update(0);
  return { world, L, hut, parasol, change };
}

test('previewing seasons while paused replaces old layers and leaves the road clock alone', t => {
  const { world, L, hut, parasol, change } = scene(t, 'winter');
  const rider = { drawn: true };
  world.instances.push(rider);
  const paddle = {};
  L.seaLane.appendChild(paddle);
  for (const season of ['summer', 'autumn', 'spring', 'winter', 'summer']) {
    change(season);
    assert.equal(world.state.season, season);
    assert.equal(world.state.t, 0);
    assert.equal(rider.drawn, false);
    assert.equal(L.seaLane.children.at(-1), paddle);
    assert.equal(L.seaLane.children.length, season === 'summer' ? 2 : 1);
    assert.equal(hut.children.length, season === 'winter' ? 1 : 0);
    assert.equal(parasol.attrs.display, season === 'winter' ? 'none' : 'inline');
  }
});

function xy(node) {
  return node.attrs.transform.match(/translate\(([^)]+)\)/)[1].split(' ').map(Number);
}

test('petals follow the wind and stand still at zero dt', t => {
  const { world, L } = scene(t, 'spring');
  const petals = L.mid.children[0].children;
  const before = petals.map(xy);
  world.state.wind = -2;
  world.update(0);
  assert.deepEqual(petals.map(xy), before);
  world.update(0.05);
  const after = petals.map(xy);
  assert.ok(after.filter(([x, y], i) => x < before[i][0] && y > before[i][1]).length >= petals.length - 1);
});

test('the sailboat drifts and the midday shimmer clears at night', t => {
  const { world, L } = scene(t, 'summer');
  const [boat, , heat] = L.seaLane.children[0].children;
  assert.equal(heat.attrs.display, 'inline');
  const x = xy(boat)[0];
  world.update(0.1);
  assert.ok(xy(boat)[0] > x);
  world.scenery.hour = 23;
  world.update(0);
  assert.equal(heat.attrs.display, 'none');
});

test('a passing rear wheel lifts a leaf, then it settles in the same lane', t => {
  const { world, L } = scene(t, 'autumn');
  const leaf = L.mid.children[1].children.find(n => n.attrs.display === 'inline');
  const [x, y] = xy(leaf), k = depth(y);
  const rider = { def: { id: 'control' }, vis: true, road: true, y, k, sx: x + 75 * k, v: 0, par: k };
  world.instances.push(rider);
  world.update(0.1);
  assert.equal(xy(leaf)[1], y);
  rider.v = 96;
  world.update(0.1);
  assert.ok(xy(leaf)[1] < y);
  const still = leaf.attrs.transform;
  world.update(0);
  assert.equal(leaf.attrs.transform, still);
  world.instances.pop();
  for (let i = 0; i < 30; i++) world.update(0.05);
  assert.equal(xy(leaf)[1], y);
});

test('winter scenery follows local midnight and a burst only appears at night', t => {
  const date = new Date(2026, 11, 31, 12);
  t.mock.method(Date, 'now', () => +date);
  const { world, L, hut, parasol } = scene(t);
  assert.equal(world.state.newYear, true);
  assert.equal(hut.children[0].attrs['data-weather'], 'snow');
  assert.equal(parasol.attrs.display, 'none');
  const burst = L.far.children[0];
  assert.equal(burst.attrs.display, 'none');
  world.scenery.hour = 23;
  world.update(0.1);
  assert.equal(burst.attrs.display, 'inline');
  date.setFullYear(2027, 2, 1);
  world.update(0);
  assert.equal(world.state.season, 'spring');
  assert.equal(world.state.newYear, false);
  assert.equal(hut.children.length, 0);
  assert.equal(L.far.children.length, 0);
  assert.equal(parasol.attrs.display, 'inline');
});
