// The sky and the sea use viewBox coordinates in both the drawing and the painting.
import { HORIZON } from './scenery.js';
import { C, G, ease, el, f1, set, show, stroke, tr } from './svg.js';

// One quiet pass through the gap between the header and the name. Only time spent
// watching the night scene counts, so a paused tab can never skip to the next pass.
export function meteorAt(seconds, view) {
  const elapsed = seconds - 4.8;
  const progress = (elapsed % 28) / 1.5;
  if (elapsed < 0 || progress >= 1) return null;
  const { s, top, vw, roof, nameHeight, base } = view;
  const high = top + (roof + 12) / s;
  const low = HORIZON - nameHeight / base - 9 / s;
  if ((low - high) * s < 12) return null;
  const pass = Math.floor(elapsed / 28);
  const right = pass % 2 === 0;
  const start = [0.32, 0.23, 0.13][pass % 3];
  const dx = (right ? 1 : -1) * Math.min(vw * 0.5, 680 / s);
  const dy = Math.min((low - high) * 0.68, Math.abs(dx) * 0.36);
  const x = (right ? start : 1 - start) * vw + dx * progress;
  const y = high + (low - high - dy) * 0.4 + dy * progress;
  const tail = Math.min(0.29, progress, (1 - progress) * 0.85);
  const alpha = ease(Math.min(progress * 5, (1 - progress) * 3.6, 1));
  return { progress, x, y, tx: x - tail * dx, ty: y - tail * dy, alpha };
}

// A column of light breaks into short wind-ruffled horizontal strokes. The boat
// pushes them apart near the waterline and leaves a widening wake behind it.
export function traceStarlight(world, natural, added, line) {
  const { scenery, view, state } = world;
  const moon = scenery.moonAt();
  if (!moon.up) return;
  const boat = world.find('ood');
  const t = state.t, chop = 1 + Math.abs(state.wind) * 0.22;
  function reflect(x, size, strength = 1) {
    const behind = boat?.vis ? (boat.sx - x) * Math.sign(boat.v) : Infinity;
    const wake = boat?.vis ? ease(Math.max(0, 1 - Math.abs(behind - 21) / 101)) * Math.min(1, Math.abs(boat.v) / 46) : 0;
    const count = Math.round(17 * size);
    for (let i = 0; i < count; i++) {
      const d = (i + 0.5) / count;
      const phase = x * 0.01 + i * 2.4;
      const roll = Math.sin(phase + t * 1.45);
      const ripple = Math.cos(i * 8.7 - t * 2.5);
      const split = wake * d * (i % 2 ? 1 : -1);
      const mx = x + (roll * 0.65 + ripple * 0.35) * (4 + d * 16) * size * chop + split * (52 + ripple * 14);
      const my = HORIZON + 23 + d * 97 + roll * 2 + split * 4;
      const half = (4 + d * 7) * size * (1 + ripple * 0.5) * (1 - Math.abs(split) * 0.62) * strength;
      const shade = size < 1 ? 0 : ripple + roll > 0.65 ? 2 : i % 4 ? 1 : 0;
      line(shade, mx - half, my, mx + half, my + roll * 0.9);
    }
  }
  reflect(moon.x, 1.82);
  // Reserve the brightest gold for the observer's stars. Only a few of the
  // natural stars reach the water, with room either side of the moon.
  let last = -Infinity, n = 0;
  for (const q of natural) {
    if (q.x > view.vw || q.y < view.top + view.roof / view.s || q.y > HORIZON ||
        Math.abs(q.x - moon.x) < 120 || Math.abs(q.x - last) < 160) continue;
    reflect(q.x, 0.57);
    last = q.x;
    if (++n === 2) break;
  }
  for (const q of added) {
    if (q.x <= view.vw && q.y >= view.top && q.y < HORIZON) reflect(q.x, 1.08, q.grow);
  }
}

export function setupStarlight(world) {
  const { scenery, view } = world;
  const scene = world.svg.closest('.scene');
  const sky = G(null, { class: 'meteor', display: 'none' });
  scene.querySelector('.sky-svg .stars').after(sky);
  const fade = el('linearGradient', { id: 'meteor-tail' }, sky);
  el('stop', { offset: 0, 'stop-color': '#c6dcff', 'stop-opacity': 0 }, fade);
  el('stop', { offset: 1, 'stop-color': '#fff7cf' }, fade);
  const streak = stroke(sky, '', 'url(#meteor-tail)', 1.8, { 'vector-effect': 'non-scaling-stroke' });
  const head = G(sky);
  C(head, 0, 0, 5, { fill: '#ffe9ac', opacity: 0.24 });
  C(head, 0, 0, 2.5, { fill: '#fffdf2' });
  const water = G(world.L.sea, { class: 'starlight', display: 'none', 'pointer-events': 'none' });
  const tracks = ['#96c6f3', '#f7cf79', '#fff5cf'].map((color, i) =>
    stroke(water, '', color, 2.4 + i * 0.6, { opacity: 0.51 + i * 0.22 }));
  const bright = scenery.stars.slice().sort((a, b) => b[2] - a[2]).map(([x, y]) => ({ x, y }));
  let nightTime = 0;
  world.tick((state, dt) => {
    const night = scenery.moonAt().up;
    nightTime = night ? nightTime + dt : 0;
    const m = state.meteor = night ? meteorAt(nightTime, view) : null;
    if (scene.classList.contains('is-painted')) return;
    show(sky, !!m);
    show(water, night);
    if (!night) return;
    if (m) {
      set(sky, 'opacity', m.alpha.toFixed(2));
      set(streak, 'd', 'M' + f1(m.tx) + ' ' + f1(m.ty) + 'L' + f1(m.x) + ' ' + f1(m.y));
      set(fade, 'x1', m.tx < m.x ? 0 : 1);
      set(fade, 'x2', m.tx < m.x ? 1 : 0);
      set(head, 'transform', tr(m.x, m.y, 0, 1 / view.s));
    }
    const paths = ['', '', ''];
    traceStarlight(world, bright, [], (k, x, y, x1, y1) => {
      paths[k] += 'M' + f1(x) + ' ' + f1(y) + 'L' + f1(x1) + ' ' + f1(y1);
    });
    tracks.forEach((p, k) => set(p, 'd', paths[k]));
  });
}
