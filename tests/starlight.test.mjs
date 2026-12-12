import test from 'node:test';
import assert from 'node:assert/strict';
import { HORIZON } from '../assets/js/scene/scenery.js';
import { meteorAt, traceStarlight } from '../assets/js/scene/starlight.js';

const desktop = { vw: 1640, base: 0.8, s: 0.8, top: 100, roof: 64, nameHeight: 108 };
const phone = { vw: 800, base: 0.4875, s: 0.4875, top: -580, roof: 76, nameHeight: 121 };

test('shooting stars fade at both ends and pass between the header and name', () => {
  for (const view of [desktop, phone]) {
    assert.equal(meteorAt(4, view), null);
    assert.equal(meteorAt(7, view), null);
    assert.ok(meteorAt(4.83, view).alpha < 0.05);
    assert.equal(meteorAt(5.5, view).alpha, 1);
    assert.ok(meteorAt(6.27, view).alpha < 0.05);
    for (let pass = 0; pass < 6; pass++) {
      for (let n = 1; n < 30; n++) {
        const m = meteorAt(4.8 + 28 * pass + n / 20, view);
        assert.ok(m.y > m.ty && m.ty > view.top + view.roof / view.s);
        assert.ok(m.y < HORIZON - view.nameHeight / view.base);
        assert.ok(m.x > 0 && m.x < view.vw);
        assert.equal(m.x > m.tx, pass % 2 === 0);
      }
    }
  }
  assert.equal(meteorAt(5.5, { ...desktop, top: HORIZON }), null);
});

function sea({ up = true, boat, t = 4, wind = 0, added = [], natural = [] } = {}) {
  const marks = [];
  const world = {
    scenery: { moonAt: () => ({ x: 125, up }) },
    state: { t, wind }, view: desktop, find: () => boat,
  };
  traceStarlight(world, natural, added, (shade, x, y, x1, y1) => {
    assert.ok(y > HORIZON && y < 598 && y1 > HORIZON && y1 < 598);
    marks.push({ shade, x: (x + x1) / 2, y, width: x1 - x });
  });
  return marks;
}

test('light appears below each tapped star, moves with the water and clears at dawn', () => {
  const added = Array.from({ length: 7 }, (_, i) => ({ x: 350 + i * 190, y: 200 }));
  const night = sea({ added });
  for (const { x } of added) assert.ok(night.some((p) => p.shade === 2 && Math.abs(p.x - x) < 25));
  assert.ok(night.some((p) => Math.abs(p.x - 125) < 25));
  assert.deepEqual(sea({ added }), night, 'no drift without a tick');
  assert.notDeepEqual(sea({ added, t: 5 }), night);
  assert.deepEqual(sea({ added, up: false }), []);
  assert.deepEqual(sea({ added: [{ x: 400, y: 20 }] }), sea());
  assert.deepEqual(sea({ natural: added }), sea({ natural: added.slice(0, 2) }));
});

test('the paddle wheel breaks up nearby reflections and leaves distant ones intact', () => {
  const added = [{ x: 510, y: 220 }];
  const boat = { vis: true, sx: 525, v: 90 };
  const near = (lights) => lights.filter((p) => p.x > 300 && p.y > 550);
  const far = (lights) => lights.filter((p) => p.x < 300);
  for (const wind of [-2.5, 0, 2.5]) {
    const quiet = sea({ added, wind });
    const disturbed = sea({ added, boat, wind });
    assert.deepEqual(far(disturbed), far(quiet));
    assert.ok(near(disturbed).some((p) => p.x > 535));
    assert.ok(near(disturbed).some((p) => p.x < 485));
    assert.deepEqual(sea({ added, boat: { ...boat, sx: 770 }, wind }), quiet);
  }
});
