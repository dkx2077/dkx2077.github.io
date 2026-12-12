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
  const { x, y } = v.orb;
  const r = Math.max(80, Math.min(w * 0.18, sky * 0.52));
  const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 1.65);
  g.addColorStop(0, '#ffd083bb');
  g.addColorStop(1, '#ff7a9200');
  dot(c, x, y, r * 1.65, g);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  c.fillStyle = wash(c, y - r, y + r, '#fff8ae', '#ffb266', '#ff5579');
  c.fillRect(x - r, y - r, r * 2, r * 0.53);
  for (let i = 0; i < 11; i++) {
    c.fillRect(x - r, y - r * (0.47 - i * 0.1), r * 2, r * (0.093 - i * 0.006));
  }
  c.restore();
  for (const { x, y, r } of v.clouds) {
    c.fillStyle = '#ffdfcb55';
    c.fillRect(x - r, y, r * 2.3, 4);
    c.fillStyle = '#fefdc53d';
    c.fillRect(x - r * 0.46, y - 11, r, 6);
  }
  // Leave a few starbursts above the title on taller screens.
  for (const [x, y, size] of v.world.scenery.stars) {
    if (size > 2.58 && x < w && y > v.roof && y < (v.name?.top ?? 470) - 22) {
      gleam(c, x, y, size * (2 + 0.8 * Math.sin(2 * t + x)));
    }
  }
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
  const lean = Math.sin(t * 2.4) * 0.035 + wind * 0.11;
  palm(c, w * 0.035, 708, two ? 1.26 : 1.04, lean);
  palm(c, w * 0.976, 691, two ? -0.74 : -1.19, -lean);
  if (!two) palm(c, w * 0.908, 708, -0.77, -lean);
  title(v, { draw(b, word, width, cap) {
    // A shallow italic around the centreline keeps the first and last letters in register.
    b.transform(1, 0, -0.135, 1, -cap * 0.0675, 0);
    b.lineWidth = 3;
    b.strokeStyle = ink;
    b.strokeText(word, 0, 0);
    for (const [offset, color] of [[8, ink], [5, pink], [0, wash(b, -cap, 0, white, '#fffbc5', '#ffd8e9')]]) {
      b.fillStyle = color;
      b.fillText(word, offset * 0.55, offset);
    }
    const half = width / 2;
    if (word === 'DENG') gleam(b, half * 0.94, -cap + 8, 13 + 4 * Math.sin(t * 3));
  } });
}

// Pastel beachfront kiosks with a wraparound marquee and recessed roller shutters.
function furniture({ c, t }, kind, n) {
  if (kind === 'hut') {
    const accent = ['#86d3bf', '#93aef0', '#b7a6f7'].includes(n.children[1].getAttribute('stroke')) ? mint : pink;
    paint(c, 'M0 0V-247L125 -370L250 -247V0Z', '#57428d', ink, 7);
    paint(c, 'M-26 -244L125 -372L276 -244M4 -246H246', null, accent, 14);
    paint(c, 'M30 -251H220L125 -332Z', ink);
    for (let j = 0; j < 3; j++) paint(c, `M${80 + j * 16} ${-273 - j * 16}h${90 - j * 32}`, null, '#ffb475', 7);
    paint(c, 'M17 -13V-185H147V-13ZM162 -185H232V0H162Z', ink, white, 5);
    paint(c, 'M30 -171H134V-63H30Z', '#359bac');
    for (let i = 0; i < 6; i++) paint(c, `M30 ${-163 + i * 16}h104`, null, mint, 7);
    paint(c, 'M21 -51H146M187 -102H208M1 -8H148', null, accent, 10);
    paint(c, 'M-16 -234H266L277 -193H-27Z', white, ink, 5);
    for (let i = 0; i < 6; i++) paint(c, `M${i * 47 - 15} -232h24l-9 38h-24Z`, accent);
    gleam(c, 225, -278, 9 + 6 * Math.sin(t * 4));
  } else if (kind === 'lamp') {
    paint(c, 'M0 0V-388Q0 -462 67 -462H147', null, ink, 14);
    paint(c, 'M6 -9V-394Q8 -452 66 -453', null, mint, 4);
    dot(c, 110, -431, 60, '#ffe9a136');
    paint(c, 'M74 -454H146L134 -409H86Z', white, ink, 6);
    paint(c, 'M86 -419H133', null, pink, 9);
  } else if (kind === 'parasol') {
    paint(c, 'M0 0V-356', null, ink, 8);
    paint(c, 'M-167 -262Q0 -438 167 -262Z', mint, ink, 5);
    paint(c, 'M-116 -264Q0 -439 116 -264Z', white);
    paint(c, 'M-60 -264Q0 -439 60 -264Z', pink);
  } else return false;
  return true;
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
    ink: white, paper: ink, back, furniture, after, texture: paper(c, 14),
    light: mint, ground: { sand: '#ffce91', prom: '#fe917d', promLine: '#c35084', verge: '#42708d', rail: ink, hill: '#423075', foam: white,
      road: '#645383', paint: '#fea4b4', curb: ink, apron: '#df629d', apronD: '#833f83' },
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
