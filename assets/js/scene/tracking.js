// These are visual gags. Nothing here changes the specimen's checks or its score.
import { G, R, T, INK, clamp, f1, set, show, stroke, tr, wrapSigned } from './svg.js';
import { W, WARNING_X, depth } from './scenery.js';

const BIRD = '#2856c4', BIKE = '#ae411c';
const label = (node, x, y, text) => T(node, x, y, text, {
  class: 'anno-text', 'text-anchor': 'middle', fill: '#fff',
});

// Keep the two nouns in place. Only the direction of the verb changes.
export function relation(parent, reverse, words, lang) {
  const zh = lang === 'zh';
  const half = zh ? 79 : 98;
  const g = G(parent, { class: 'relation' });
  R(g, -half, -16, 2 * half, 32, { fill: INK, rx: 11 });
  const left = zh ? 42 : 63, right = zh ? 56 : 62;
  R(g, -half + 2, -14, left, 28, { fill: BIRD, rx: 9 });
  R(g, half - right - 2, -14, right, 28, { fill: BIKE, rx: 9 });
  label(g, -half + 2 + left / 2, 5, words.pelican);
  label(g, half - right / 2 - 2, 5, words.bicycle);
  const mid = (left - right) / 2;
  label(g, mid, 1, words.rides);
  stroke(g, 'M-16 7H16L11 3M16 7L11 11', '#ffda64', 2, { transform: tr(mid, 0, 0, reverse ? -1 : 1, 1) });
  return half;
}

export function detection(i, words) {
  const frame = G(i.anno), labels = G(frame);
  for (const [kind, x, y, w, h] of i.def.boxes) {
    const x0 = (i.face < 0 ? -(x + w) : x) * i.k;
    const col = kind === 'pelican' ? BIRD : BIKE;
    const txt = words[kind] || kind;
    const tw = [...txt].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 15 : 8.4), 0) + 14;
    R(frame, x0, y * i.k, w * i.k, h * i.k, { fill: 'none', stroke: col, 'stroke-width': 2,
      'stroke-dasharray': '8 5', rx: 4, 'vector-effect': 'non-scaling-stroke' });
    R(labels, x0 - 1, y * i.k - 21, tw, 21, { fill: col, rx: 4 });
    label(labels, x0 - 1 + tw / 2, y * i.k - 5.5, txt);
  }
  i.labels = labels;
  i.frame = frame;
  if (i.def.id === 'overfit') {
    const g = i.search = G(i.anno, { display: 'none', class: 'searching' });
    stroke(g, 'M-32 -16V-30H-18M18 -30H32V-16M32 16V30H18M-18 30H-32V16', '#ffe080', 3);
    R(g, -12, -12, 24, 24, { fill: INK, rx: 12 });
    label(g, 0, 5, '?');
  }
}

export function trackingError(a, b, age) {
  if (age <= 0 || age >= 1.15) return [0, 0];
  const k = Math.sin(Math.PI * age / 1.15) ** 2;
  return [clamp(b.sx - a.sx, -115, 115) * k, (b.y - a.y) * k];
}

export function createTracker(world, words) {
  let swap, next = 0, sign;
  return () => {
    const { state, instances, selected, view, cam } = world;
    if (!state.evalOn) {
      swap = null;
      if (sign) show(sign, false);
      return;
    }
    const t = state.t;
    if (swap && (selected || !swap.a.vis || !swap.b.vis || t - swap.start >= 1.15)) swap = null;
    if (!selected && !swap && t >= next && !world.still) {
      const riders = instances.filter(i => i.vis && i.road && !i.def.still && i.sx > 0 && i.sx < view.vw);
      for (const a of riders) {
        const b = riders.find(b => b.y > a.y && a.v * b.v < 0 && Math.abs(b.sx - a.sx) < 42);
        if (b) {
          swap = { a, b, start: t };
          next = t + 5;
          break;
        }
      }
    }
    for (const i of instances) {
      if (!i.vis || !i.anno) continue;
      const active = !selected || selected === i;
      show(i.anno, active);
      if (!active) continue;
      const lost = i.search && world.scenery.palette.phase === 'night' && !(i.power > 0.48);
      if (i.search) {
        show(i.search, lost);
        if (lost) set(i.search, 'transform', tr(48 * Math.sin(t * 2.7), -128 + 28 * Math.sin(t * 4)));
      }
      show(i.frame, !lost);
      show(i.labels, selected === i && !i.relation);
      const y = (i.y + i.pillTop - view.top) * view.s;
      const onScreen = i.sx > 0 && i.sx < view.vw;
      show(i.pill, !lost && onScreen && (i.relation || (y > view.roof && (selected || view.s >= 0.64))));
      const err = swap?.a === i ? trackingError(i, swap.b, t - swap.start) : null;
      set(i.frame, 'transform', err ? tr(...err) : '');
      set(i.frame, 'opacity', selected || i.relation ? 1 : 0.68);
    }
    // A fleeting false positive on the yellow pelican crossing sign.
    const x = view.vw / 2 + wrapSigned(WARNING_X - cam.x, W) * depth(738);
    const flash = !selected && x > 60 && x < view.vw - 60 && t % 11 < 1.55;
    if (!flash) {
      if (sign) show(sign, false);
      return;
    }
    if (!sign) {
      sign = G(world.L.anno, { class: 'misread' });
      R(sign, -57, -57, 114, 114, { fill: 'none', stroke: BIRD, 'stroke-width': 2, 'stroke-dasharray': '8 5' });
      R(sign, -57, -78, 78, 21, { fill: BIRD, rx: 4 });
      label(sign, -18, -63, '');
    }
    const text = words().pelican + '?';
    if (sign.lastChild.textContent !== text) sign.lastChild.textContent = text;
    show(sign, true);
    set(sign, 'opacity', f1(clamp((1.55 - t % 11) * 3, 0, 1)));
    set(sign, 'transform', tr(x, 738 - 262 * depth(738)));
  };
}
