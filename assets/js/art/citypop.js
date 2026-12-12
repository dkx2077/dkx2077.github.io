import { mount, paint, dot, title, wash, paper, tone } from './stage.js';
import { rng, TAU, mod } from '../scene/svg.js';

const ink = '#292153', pink = '#fa5595', white = '#fff5de', mint = '#3de5d8';
function palm(c, x, y, s, lean) {
  c.save();
  c.translate(x, y);
  c.scale(s, Math.abs(s));
  paint(c, 'M-17 0Q-16 -179 63 -304L72 -296Q13 -182 17 0Z', ink);
  c.translate(66, -301);
  c.rotate(lean);
  for (const a of [-2.79, -2.28, -1.72, -0.9, -0.31, 0.31, 0.97, 1.58]) {
    c.save();
    c.rotate(a);
    const r = 117 + 27 * Math.sin(a * 8);
    c.scale(r / 124, 1);
    paint(c, 'M-6 6Q80 -46 134 40Q65 1 0 10Z', ink);
    for (let i = 0; i < 14; i++) {
      const u = i / 14, x0 = 6 + u * 110, y0 = -38 * u + 58 * u * u;
      paint(c, `M${x0} ${y0 - 4}q25 12 ${17 + 10 * u} ${30 - u * 11}l-37 -28Z`, ink);
    }
    c.restore();
  }
  c.restore();
}
function gleam(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  paint(c, 'M0 -1L.14 -.12L.83 0L.14 .12L0 1L-.14 .12L-.83 0L-.14 -.12Z', white);
  c.restore();
}

function back(v) {
  const { c, w, h, top, t, wind, drift, sky, two } = v, rnd = rng(354);
  c.fillStyle = wash(c, top, 470, '#5840a4', '#d454aa', '#ff7e93', '#ffbf76');
  c.fillRect(0, top, w, h);
  const x = w * (two ? 0.63 : 0.72);
  const r = Math.max(95, Math.min(w * 0.22, sky * 0.58));
  const y = 477 - r * (0.36 + Math.cos(t / 9) * 0.08);
  const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 1.65);
  g.addColorStop(0, '#ffd083bb');
  g.addColorStop(1, '#ff7a9200');
  dot(c, x, y, r * 1.65, g);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  c.fillStyle = wash(c, y - r, 470, '#fff8ae', '#ffb266', '#ff5579');
  c.fillRect(x - r, y - r, r * 2, r * 0.53);
  for (let i = 0; i < 11; i++) {
    c.fillRect(x - r, y - r * (0.47 - i * 0.1), r * 2, r * (0.093 - i * 0.006));
  }
  c.restore();
  for (let j = 0; j < 2; j++) {
    let d = 'M-100 490';
    for (let i = -45; i <= w + 60; i += 40) {
      const dy = Math.min(1, Math.abs(i - x) / 428);
      d += `L${i} ${476 - dy * ((1.3 - j * 0.72) * (40 + 21 * Math.sin(i / 84)) + rnd() * 37)}`;
    }
    paint(c, d + 'V528H-100Z', j ? '#794487' : '#965495');
  }
  // Windows are pinned to their buildings. The lights reflected below can move.
  for (let i = 0; i < w; ) {
    const width = 14 + Math.floor(rnd() * 30);
    const h = 9 + rnd() * 121 * Math.min(1, Math.abs(i - x) / 337);
    c.fillStyle = rnd() > 0.5 ? '#31366e' : '#463675';
    c.fillRect(i, 472 - h, width, h);
    if (h > 82) c.fillRect(i + width / 2, 450 - h, 3, 26);
    for (let a = 3; a < width - 4; a += 7) for (let b = 4; b < h - 3; b += 9) {
      if (rnd() < 0.38) continue;
      c.fillStyle = [pink, mint, '#ffe38e'][Math.floor(rnd() * 3)];
      c.fillRect(i + a, 470 - b, 4, 4);
    }
    i += width + rnd() * 5;
  }
  for (let i = 0; i < 9; i++) {
    c.fillStyle = '#66267a3d';
    for (let j = 0; j < w; j += 10) dot(c, j + i % 2 * 5, 467 - i * 9, 2.7 - 0.24 * i, '#401d6c55');
  }
  c.fillStyle = wash(c, 470, 633, '#386abd', '#20abbe', '#4fe3ce');
  c.fillRect(0, 470, w, 166);
  for (let i = 0; i < 260; i++) {
    const k = rnd(), xx = i % 3 ? rnd() * w : x + (rnd() - 0.5) * r * 1.6;
    const b = 0.5 + Math.sin(i * 7 + t * 2) * 0.42;
    c.fillStyle = Math.abs(xx - x) < 0.66 * r ? '#ffbb8a' : i % 2 ? '#8affe3' : '#3d67ae';
    c.fillRect(xx + 7 * Math.sin(i + t + drift), 473 + k * 142, (25 + 56 * k) * b, 1 + rnd() * 3);
  }
  c.fillStyle = '#fe917d';
  c.fillRect(0, 624, w, 115);
  for (let j = 0; j < 7; j++) {
    c.fillStyle = j < 3 ? '#ffce91' : '#de6f91';
    c.fillRect(0, 626 + j * 15, w, 4);
  }
  const lean = Math.sin(t * 2.4) * 0.035 + wind * 0.11;
  palm(c, w * 0.035, 708, v.compact ? 0.86 : two ? 1.26 : 1.04, lean);
  palm(c, w * 0.976, 691, two ? -0.74 : -1.19, -lean);
  if (!two) palm(c, w * 0.908, 708, -0.77, -lean);
  title(v, null, { at: 0.18, width: 0.84, x: 0.49, size: two ? 1 : 0.93, split: true, draw(b, word) {
    b.rotate(-0.038);
    b.transform(1, 0, -0.24, 1, -8, 0);
    for (const [offset, color] of [[12, ink], [7, pink], [0, white]]) {
      b.fillStyle = color;
      b.fillText(word, offset * 0.6, offset);
    }
    const w = b.measureText(word).width / 2;
    paint(b, `M-${w * 0.94} 36Q0 12 ${w * 1.05} 20Q${w * 0.15} 22 -${w * 0.94} 36`, mint);
    if (word !== 'KAIXIN') gleam(b, w * 1.025, -88, 17);
  } });
}
function after({ c, t }, n) {
  if (n.wheel) {
    const { r, spin } = n.wheel;
    const a = (parseFloat(spin.getAttribute('transform')?.slice(7)) || 0) * Math.PI / 180;
    for (let i = 0; i < 4; i++) {
      const p = new Path2D(), start = a + i * Math.PI / 2;
      p.arc(0, 0, r - 4, start, start + 0.56);
      paint(c, p, null, i % 2 ? pink : mint, 2.4);
    }
    gleam(c, Math.cos(a) * r, Math.sin(a) * r, 8 + 4 * Math.sin(5 * t));
  }
  if (n.face) {
    paint(c, 'M-14 -11L-3 -9L16 -11L14 0Q5 6 -1 0L-4 -7L-14 -9Z', ink, ink, 2.4);
    paint(c, 'M4 -8L0 -3M10 -8L5 -1', null, mint, 2);
  }
}

export function enter(scene, world) {
  return mount(scene, world, 'citypop', ({ c }) => ({
    ink: white, paper: ink, back, after, texture: paper(c, 14),
    ground: { road: '#645383', paint: '#fea4b4', curb: ink, apron: '#df629d', apronD: '#833f83' },
    color(s) {
      if (/^#(ef|e0|ff7|d4)/.test(s)) return pink;
      if (/^#ff[8-9a-d]/.test(s)) return '#ffb451';
      return tone(s) < 83 ? ink : tone(s) > 235 ? white : tone(s) > 168 ? '#ffc5bf' : mint;
    },
    fish({ c, t }, f, u) {
      for (let i = 0; i < 5; i++) gleam(c, f.x + 47 * Math.sin(t * 4 + i * 4), f.y + 36 * Math.cos(i * 4 + t * 4), 6 + i);
      c.translate(f.x, f.y);
      c.rotate(u * TAU);
      paint(c, 'M-34 -16L-18 -3Q3 -23 32 0Q4 24 -18 4L-34 15Z', pink, white, 3);
      dot(c, 16, -2, 3, ink);
    },
    road({ c, w, world }) {
      for (let x = -mod(world.cam.x, 129); x < w; x += 129) {
        paint(c, `M${w / 2 + (x - w / 2) * 0.66} 739L${x} 972`, null, '#ef99bd58', 1.5);
      }
      for (let i = 1; i <= 7; i++) paint(c, `M0 ${738 + i * i * 4.65}H${w}`, null, '#ef99bd58', 1.5);
    },
  }));
}
