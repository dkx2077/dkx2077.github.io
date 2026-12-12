import { mount, dot, paint, paper, wash, title, tone } from './stage.js';
import { mod, rng, TAU } from '../scene/svg.js';

const ink = '#122e49', blue = '#205685', foam = '#fff4d4', red = '#d7462d';
const bands = [ink, '#316a8a', '#8fbebb', '#f6e5b8', '#3d8298', ink, '#5995a4'];
// Cut the wave as a series of tapering blocks following the same curl.
function breaker(c, x, y, w, h, t) {
  const rnd = rng(873);
  c.save();
  c.translate(x, y - h);
  c.scale(w / 600, h / 300);
  paint(c, 'M-8 302L-8 196C100 195 147 17 277 15Q346 4 406 73C287 47 248 179 378 245Q465 293 630 303Z', blue, ink, 4);
  for (let j = 0; j < 26; j++) {
    const a = j / 26, b = a + 0.022 + rnd() * 0.018;
    const line = k => [196 + k * 179, 36 + k * 128, 160 + k * 52, 20 + k * 9, 277 - k * 16, 19 + k * 74];
    const [l, a1, a2, a3, a4, a5] = line(a), [m, b1, b2, b3, b4, b5] = line(b);
    paint(c, `M-8 ${l}C${a1} 219 ${a2} ${a3} ${a4} ${a5}Q313 ${6 + a * 50} 393 66Q323 ${4 + b * 58} ${b4} ${b5}C${b2} ${b3} ${b1} 222 -8 ${m}`, bands[j % 7], ink, 0.8);
  }
  for (let j = 0; j < 22; j++) {
    const k = j / 21;
    paint(c, `M${380 - k * 79} ${66 + k * 24}C${229 - 121 * k} ${78 + k * 48} ${309 - 151 * k} ${303 + 18 * k} ${620 - k * 535} 315`, null, bands[(j + 3) % 7], 2 + rnd() * 5);
  }
  // Each foam finger has its own hooked tip and a few wind-borne drops.
  paint(c, 'M-9 199C89 171 159 -3 278 1Q387 -9 434 102Q369 47 314 62Q245 88 287 180Q245 164 250 96Q183 76 101 163Q33 234 -9 228Z', foam, ink, 3);
  for (let j = 0; j < 32; j++) {
    const k = j / 31, theta = (k * 1.23 - 1.01) * Math.PI;
    const x0 = 311 + 107 * Math.cos(theta), y0 = 110 + 90 * Math.sin(theta);
    c.save();
    if (j < 10) {
      c.translate(j * 22, 186 - j * 15);
      c.rotate(-0.85 + rnd() * 0.6);
    } else {
      c.translate(x0, y0);
      c.rotate(theta + 1.48);
    }
    const z = 0.5 + rnd() * 0.85;
    c.scale(z, z + Math.sin(t + j) * 0.08);
    paint(c, 'M-16 8Q-14 -13 9 -21Q39 -31 45 -9Q45 3 38 0Q32 -17 21 -11Q13 -7 10 7', foam, ink, 1.7);
    for (let i = 0; i < 4; i++) dot(c, 10 + rnd() * 75, -28 - rnd() * 48 + 6 * Math.sin(t + j), 1 + rnd() * 4, foam, ink, 0.8);
    c.restore();
  }
  for (let j = 0; j < 95; j++) {
    const a = rnd() * Math.PI, r = rnd() * 105;
    dot(c, 340 + (105 + r) * Math.cos(a), 151 - (77 + r) * Math.sin(a) + 5 * Math.sin(j + t), 1 + rnd() * 3.5, foam, ink, 0.75);
  }
  c.restore();
}

function back(v) {
  const { c, top, w, sky, t, wind, two } = v, rnd = rng(930);
  c.fillStyle = wash(c, top, 470, '#e1ca9f', '#fcf0ce', '#f4c485');
  c.fillRect(0, top, w, v.h);
  const r = Math.min(0.098 * w, Math.max(60, sky * 0.32));
  dot(c, w * 0.881, 464 - r * 0.92, r, red);
  for (let i = 0; i < 17; i++) {
    const y = 460 - rnd() * sky * 0.67;
    c.fillStyle = i % 3 ? '#fff3cc99' : '#a65c322b';
    c.fillRect(rnd() * w, y, rnd() * w * 0.33 + 35, 1 + rnd() * 6);
  }
  title(v, null, { at: two ? 0.2 : 0.12, split: true, width: 0.94, size: two ? 1 : 0.87, draw(b, word) {
    b.fillStyle = '#bc6a3a';
    b.fillText(word, 2.4, 1.9);
    b.fillStyle = ink;
    b.fillText(word, 0, 0);
  } });
  c.save();
  c.translate(w * 0.698, 479);
  const k = Math.min(w * 0.00069, Math.max(0.48, sky * 0.0031));
  c.scale(k, k);
  paint(c, 'M-360 0Q-143 -27 -18 -129L19 -129Q155 -28 349 0Z', '#647f92', ink, 2.8);
  paint(c, 'M-123 -58Q-60 -92 -18 -129L19 -129Q66 -93 134 -63L43 -92L71 -62L20 -95L29 -79L0 -100L-14 -76L-12 -97L-87 -56L-47 -91Z', foam, ink, 1.6);
  for (let i = 0; i < 21; i++) {
    const x = rnd() * 420 - 210;
    paint(c, `M${x * 0.2} ${Math.abs(x) * 0.19 - 93}q${x * 0.31} 49 ${x} 96`, null, '#1c4563', rnd() * 2);
  }
  c.restore();
  c.fillStyle = wash(c, 467, 606, '#6ca6ad', blue, ink);
  c.fillRect(0, 467, w, 140);
  for (let j = 0; j < 70; j++) {
    c.fillStyle = j % 3 ? '#f3e4ba96' : ink;
    c.fillRect(rnd() * w, 471 + rnd() * 125, rnd() * 178 + 3, 1 + rnd() * 3);
  }
  breaker(c, 0, 581, Math.min(w * (two ? 0.91 : 0.52), 925),
    Math.min(v.compact ? 171 : two ? 395 : 310, 121 + Math.max(0, sky) * 0.36) + Math.abs(wind) * (v.compact ? 14 : 23) + 7 * Math.sin(1.9 * t), t);
  for (let i = 0; i < 3; i++) {
    let d = `M-180 ${545 + i * 29}`;
    for (let x = -180; x < w; x += 203) {
      const dy = 16 * Math.sin(x + i + t);
      d += `q60 ${-58 + dy} 98 -13q-48 -21 -32 15q40 27 137 -2`;
    }
    paint(c, d + `V656H-180Z`, [blue, ink, '#327999'][i], foam, 4);
    paint(c, d, null, ink, 1.1);
  }
  c.fillStyle = '#eed29d';
  c.fillRect(0, 618, w, 118);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = [foam, '#b9865d', '#ad6346', ink][i];
    c.fillRect(0, [618, 632, 706, 715][i], w, [6, 2, 5, 9][i]);
  }
  for (let x = 0; x < w; x += 94) {
    c.fillStyle = ink;
    c.fillRect(x, 701, 7, 34);
  }
}

function fish({ c }, f, u, end) {
  const start = [f.from[0], 571], a = 1 - u, y = Math.min(520, end[1]) - 148;
  const x = start[0] * a + end[0] * u;
  for (let i = 0; i < 8; i++) dot(c, start[0] + Math.sin(i * 2.3) * (12 + u * 46), 572 - Math.sin(u * 3.14) * (26 + i * 8), a * 5, foam, blue);
  c.translate(x, a * a * start[1] + 2 * a * u * y + u * u * end[1]);
  c.rotate(Math.atan2(2 * ((y - start[1]) * a + u * (end[1] - y)), end[0] - start[0]));
  c.scale(1.45 - 0.55 * u, 1.45 - 0.55 * u);
  paint(c, 'M-18 0Q9 -19 25 -1Q16 18 -18 2L-34 10L-28 0L-34 -12Z', foam, ink, 1.8);
  dot(c, 10, -3, 6, red);
  dot(c, -6, 2, 5, red);
  dot(c, 18, -1, 2, ink);
}

export function enter(scene, world) {
  return mount(scene, world, 'ukiyo', ({ c }) => ({
    ink, paper: '#f9eac9', texture: paper(c, 22, true), back, fish,
    ground: { road: '#d8ad7e', curb: ink, apron: '#ebc794', apronD: '#b47855', paint: foam },
    color(s) {
      if (/^#(e[f0]|ff[78]|d[63])/.test(s)) return red;
      if (/^#(ffc|ff9|ffb|ffd)/.test(s)) return '#e8a03d';
      return tone(s) > 229 ? foam : tone(s) > 180 ? '#d1bb8c' : tone(s) > 99 ? blue : ink;
    },
    road({ c, w }) {
      const rnd = rng(423);
      for (let i = 0; i < 185; i++) {
        c.fillStyle = i % 2 ? '#66392645' : '#fff5cc66';
        c.fillRect(rnd() * w, 741 + 225 * rnd(), 3 + rnd() * 74, 1.2);
      }
    },
    front({ c, w, t, top, h, drift }) {
      const rnd = rng(142);
      for (let j = 0; j < 39; j++) {
        c.save();
        c.translate(mod(w * rnd() + 129 * drift + 34 * Math.cos(j + t), w + 20) - 10, top + mod(h * rnd() + 48 * t, h));
        c.rotate(j + t * 2);
        c.scale(0.65 + rnd(), 0.45 + Math.abs(Math.cos(j + t)));
        paint(c, 'M0 0Q-11 -8 -4 -15L0 -12L3 -16Q11 -9 0 0', '#ffc9b8', '#a44840', 0.95);
        c.restore();
      }
    },
  }));
}
