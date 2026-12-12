import { mount, dot, paint, wash, paper, tone } from './stage.js';
import { mod, rng, TAU } from '../scene/svg.js';

const black = '#222926', sheet = '#f8f7ee', grey = '#6e7b78';
const strokes = {
  K: [[8,0,3,69],[48,3,6,36],[18,29,45,69]],
  A: [[0,69,28,2],[28,1,49,69],[11,45,38,42]],
  I: [[23,3,20,68],[10,3,38,2],[6,69,35,67]],
  X: [[5,4,43,68],[47,2,0,69]],
  N: [[3,69,7,3],[7,3,44,68],[44,69,48,2]],
  D: [[5,0,3,69],[4,3,51,28,44,-2],[51,27,4,68,56,61]],
  E: [[7,0,4,69],[6,4,48,1],[5,35,37,33],[3,69,47,66]],
  G: [[50,9,2,39,7,-16],[2,37,45,62,1,83],[46,63,47,40],[48,39,25,41]],
  ' ': [],
};
// Pressure falls towards the end of each stroke. Loose bristles run dry first.
function brush(c, [x, y, u, v, a, b], width, rnd) {
  const d = a == null ? `M${x} ${y}L${u} ${v}` : `M${x} ${y}Q${a} ${b} ${u} ${v}`;
  const p = new Path2D(d);
  c.save();
  c.lineCap = 'butt';
  paint(c, p, null, black, width * 0.71);
  for (let j = 0; j < 14; j++) {
    c.save();
    c.translate((rnd() - 0.5) * width, (rnd() - 0.5) * width);
    c.setLineDash([22 + rnd() * 40, 2 + rnd() * 9]);
    paint(c, p, null, '#191e1bac', 0.45 + rnd() * 1.6);
    c.restore();
  }
  c.restore();
}
function signature(v) {
  const { c, w, sky, compact, roof } = v, rnd = rng(95), two = v.two && !compact;
  if (sky < 40) return;
  const k = Math.min(w / (two ? 520 : 1050), sky / (two ? 320 : 275));
  c.save();
  c.translate(w * (two ? 0.15 : compact ? 0.13 : 0.18), compact ? 470 - v.nameBand + 28 : roof + sky * (two ? 0.13 : 0.57));
  c.scale(k, k);
  c.transform(1, -0.025, -0.045, 1, 0, 0);
  for (const [j, word] of (two ? ['KAIXIN','DENG'] : ['KAIXIN DENG']).entries()) {
    for (const [i, letter] of [...word].entries()) {
      c.save();
      c.translate(i * 65 + j * 61, j * 97 + rnd() * 4);
      c.rotate(rnd() * 0.075 - 0.033);
      for (const d of strokes[letter]) brush(c, d, 6.3 + rnd() * 3, rnd);
      c.restore();
    }
  }
  c.translate(two ? 323 : 721, two ? 142 : 45);
  c.fillStyle = '#b93326';
  c.fillRect(0, 0, 34, 36);
  paint(c, 'M3 4H31V32H3ZM7 10H15Q15 22 7 26M7 15L16 25M20 28V9H27L24 16Q30 23 22 23', null, '#fff4dc', 1.8);
  c.restore();
}

function mountain(c, x, y, w, h, seed, opacity) {
  const rnd = rng(seed), outline = new Path2D();
  c.save();
  c.translate(x, y);
  c.globalAlpha = opacity;
  outline.moveTo(-w, 8);
  // Superpose several ridge scales. The same seed keeps the paper still while the mist passes.
  let last = 0;
  for (let i = -110; i <= 110; i++) {
    const u = i / 110, spine = 1 - Math.abs(u) ** 0.76;
    last = last * 0.8 + rnd() * 0.14 - 0.07;
    const dy = h * spine * (1 + 0.12 * Math.sin(14 * u + seed) + 0.066 * Math.sin(37 * u) + last);
    outline.lineTo(w * u, -dy);
  }
  outline.lineTo(w, 14);
  outline.closePath();
  paint(c, outline, wash(c, -h, 3, '#243732', '#647c74ce', '#a8b4ad03'));
  c.clip(outline);
  for (let i = 0; i < 150; i++) {
    const u = rnd() * 2 - 1, x0 = w * u, y0 = -h * (1.15 - Math.abs(u) ** 0.8) * rnd();
    const down = 11 + rnd() * h * 0.48;
    paint(c, `M${x0} ${y0}q${u * 25} ${down * 0.7} ${u * down * 0.85} ${down}`, null, i % 3 ? '#14292324' : '#ffffed33', 1 + rnd() * 9);
  }
  c.restore();
}
// The rock and paper stay put while the mist moves. Reuse the same surface even during zoom.
function ridges(v, height) {
  const { c, canvas, w, top } = v;
  if (top > 510) return;
  const key = [canvas.width, canvas.height, w, top, height].join();
  const tile = v.ridgeTile ??= document.createElement('canvas');
  if (key !== v.ridgeKey) {
    const h = Math.min(canvas.height, Math.ceil((516 - top) * canvas.height / v.h));
    if (tile.width !== canvas.width || tile.height !== h) {
      tile.width = canvas.width;
      tile.height = h;
    }
    const b = tile.getContext('2d');
    b.resetTransform();
    b.clearRect(0, 0, tile.width, h);
    b.setTransform(c.getTransform());
    b.lineCap = 'round';
    for (const [x, y, span, a, o, seed] of [
      [0.43, 455, 0.53, 1.05, 0.14, 7], [0.6, 441, 0.29, 0.85, 0.19, 4],
      [0.82, 476, 0.33, 1.61, 0.32, 87], [0.16, 476, 0.42, 1.43, 0.42, 37],
      [0.97, 492, 0.31, 1.39, 0.71, 8], [0.015, 504, 0.34, 1.26, 0.69, 5],
    ]) mountain(b, x * w, y, span * w, height * a, seed, o);
    v.ridgeKey = key;
  }
  c.save();
  c.resetTransform();
  c.drawImage(tile, 0, 0);
  c.restore();
}

function back(v) {
  const { c, w, h, top, t, two, drift } = v, rnd = rng(46);
  c.fillStyle = sheet;
  c.fillRect(0, top, w, h);
  const height = two ? 224 : Math.min(121, Math.max(54, v.sky * 0.39));
  ridges(v, height);
  for (let i = 0; i < 33; i++) {
    const x = mod(w * rnd() + drift * 13 + t * 3, w + 380) - 180, y = 426 + rnd() * 61;
    paint(c, `M${x} ${y}q160 -6 350 2`, null, '#faf9ee66', 2 + rnd() * 9);
  }
  signature(v);
  for (let i = 0; i < 65; i++) {
    const x = rnd() * w, y = 473 + 232 * rnd(), d = 35 + 281 * rnd();
    paint(c, `M${x} ${y}q${d / 2} ${Math.sin(t + i) * 5} ${d} 0`, null, '#3d514664', rnd() * 1.9);
  }
  for (let i = 0; i < 7; i++) {
    c.save();
    c.translate(mod(0.51 * w + t * 12 + drift * 23 + i * 43, w), 411 - 30 * Math.sin(i + 0.6) - height * 0.17);
    const a = 7 + Math.sin(3 * t + i * 1.3) * 5;
    paint(c, `M-13 -${a}Q-4 -5 0 0Q6 -9 15 -${a}Q6 -4 0 3Z`, grey);
    c.restore();
  }
}
function after({ c, wind, t, layer, canvas, h, top }, n) {
  if (!n.wheel || layer !== 'road') return;
  const y = c.getTransform().f * h / canvas.height + top;
  if (y + n.wheel.r < 755) return;
  const rand = rng(47), r = n.wheel.r;
  for (let j = 0; j < 14; j++) {
    const x = -rand() * 180, y = r + (rand() - 0.5) * 13;
    paint(c, `M${x} ${y}q${-20 + wind * 5} -2 ${-rand() * 60} ${Math.sin(j + t) * wind}`, null, '#252d2857', 0.6 + rand() * 2);
  }
}
function fish({ c, wind }, f, u) {
  const [x, y] = f.from;
  for (let i = 0; i < 3; i++) {
    c.globalAlpha = (1 - u) * 0.48;
    dot(c, x + u * wind * 33, y, 5 + u * (30 + i * 24), null, grey, 1.5);
  }
  c.globalAlpha = 1;
  c.translate(f.x, f.y);
  c.rotate(TAU * u);
  const spread = Math.min(1, u * 2.2);
  c.scale(0.43 + spread, 1);
  for (let i = 0; i < 5; i++) dot(c, 0, 0, 7 + 3 * i, '#283e3530');
  c.globalAlpha = spread;
  paint(c, 'M-15 0Q6 -19 26 -1Q20 14 -15 1Q-39 15 -40 13Q-30 1 -38 -15Z', black);
  dot(c, 15, -3, 1.6, sheet);
}
export function enter(scene, world) {
  return mount(scene, world, 'ink', ({ c }) => ({
    ink: black, paper: sheet, back, fish, after, texture: paper(c, 14, true),
    ground: { paint: '#55666130', curb: '#35473a28', apronD: '#43564a3c' },
    color(s) {
      const t = tone(s);
      return t > 194 ? sheet : t > 123 ? '#adb8ae' : t > 81 ? grey : black;
    },
    shape({ c }, p, fill, line, width) {
      if (fill) paint(c, p, fill);
      if (!line) return;
      const thin = width < 5;
      paint(c, p, null, line, thin ? width * 0.74 : width);
      if (thin && width >= 2) {
        c.translate(1.6, 0.8);
        c.setLineDash([15, 4, 7, 3]);
        paint(c, p, null, '#1f292363', width * 0.45);
      }
    },
  }));
}
