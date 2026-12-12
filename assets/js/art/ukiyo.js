import { mount, dot, paint, paper, wash, title, tone } from './stage.js';
import { mod, rng } from '../scene/svg.js';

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
  const { orb } = v, moon = v.world.scenery.moonAt().up;
  const r = Math.min(w * 0.092, Math.max(58, sky * 0.25));
  dot(c, orb.x, orb.y, r, moon ? foam : red, moon ? ink : null, 2);
  // Long, flat cloud bars cut into the sky. The cloud centres move with the same wind as the road.
  for (const { x, y, r } of v.clouds) {
    c.save();
    c.translate(x, y);
    c.scale(r / 100, r / 100);
    paint(c, 'M-167 6H-38q17 0 17 -10t-15 -10h-53q-8 0 -8 -5t8 -5H45q9 0 9 5t-9 5H16q-13 0 -13 10t15 10h124q9 0 9 5t-9 5h-309q-8 0 -8 -5t8 -5', '#fff6d7ba', '#95664963', 1);
    paint(c, 'M-56 24H127M-67 -32H26', null, '#b7824e70', 1.8);
    c.restore();
  }
  c.save();
  c.translate(w * 0.685, 470);
  const k = Math.min(w * 0.00072, Math.max(0.56, sky * 0.0047));
  c.scale(k, k);
  paint(c, 'M-360 0Q-143 -27 -18 -129L19 -129Q155 -28 349 0Z', '#647f92', ink, 2.8);
  paint(c, 'M-123 -58Q-60 -92 -18 -129L19 -129Q66 -93 134 -63L43 -92L71 -62L20 -95L29 -79L0 -100L-14 -76L-12 -97L-87 -56L-47 -91Z', foam, ink, 1.6);
  for (let i = 0; i < 21; i++) {
    const x = rnd() * 420 - 210;
    paint(c, `M${x * 0.2} ${Math.abs(x) * 0.19 - 93}q${x * 0.31} 49 ${x} 96`, null, '#1c4563', rnd() * 2);
  }
  c.restore();
  c.fillStyle = wash(c, 470, 606, '#6ca6ad', blue, ink);
  c.fillRect(0, 470, w, 140);
  for (let j = 0; j < 70; j++) {
    c.fillStyle = j % 3 ? '#f3e4ba96' : ink;
    c.fillRect(rnd() * w, 471 + rnd() * 125, rnd() * 178 + 3, 1 + rnd() * 3);
  }
  breaker(c, 0, 581, Math.min(w * (two ? 0.91 : 0.52), 925),
    Math.min(two ? 397 : 361, 154 + Math.max(0, sky) * 0.53) + Math.abs(wind) * 17 + 7 * Math.sin(1.9 * t), t);
  for (let i = 0; i < 3; i++) {
    let d = `M-180 ${545 + i * 29}`;
    for (let x = -180; x < w; x += 203) {
      const dy = 16 * Math.sin(x + i + t);
      d += `q60 ${-58 + dy} 98 -13q-48 -21 -32 15q40 27 137 -2`;
    }
    paint(c, d + `V656H-180Z`, [blue, ink, '#327999'][i], foam, 4);
    paint(c, d, null, ink, 1.1);
  }
  // The paper keyline separates the type from the wave and the peak.
  title(v, { draw(b, word, width, cap) {
    b.strokeStyle = ink;
    b.lineWidth = 11;
    b.strokeText(word, 0, 0);
    b.strokeStyle = foam;
    b.lineWidth = 8;
    b.strokeText(word, 0, 0);
    b.fillStyle = '#bc5436';
    b.fillText(word, 2.4, 1.9);
    b.fillStyle = wash(b, -cap, 0, blue, ink, '#0c243b');
    b.fillText(word, 0, 0);
  } });
}

function furniture({ c, wind, t }, kind, n) {
  if (kind === 'hut') {
    const cloth = ['#86d3bf', '#93aef0', '#b7a6f7'].includes(n.children[1].getAttribute('stroke')) ? blue : red;
    paint(c, 'M0 0V-250H250V0Z', foam, ink, 8);
    paint(c, 'M18 -198H232V-8H18Z', '#ebc891', ink, 6);
    for (let x = 35; x < 243; x += 20) paint(c, `M${x} -13V-181`, null, ink, 3);
    paint(c, 'M18 -43H232M18 -105H232M18 -164H232M125 -198V0', null, ink, 6);
    paint(c, 'M-34 -252Q46 -256 125 -372Q204 -256 284 -252L250 -224H0Z', blue, ink, 6);
    for (let x = -21; x < 280; x += 19) paint(c, `M${x} -242l${(125 - x) * 0.4} -31`, null, '#a5c4b7', 3.5);
    paint(c, 'M-32 -250Q125 -235 282 -250M11 -221H241', null, ink, 7);
    for (let i = 0; i < 3; i++) {
      const x = 16 + i * 74;
      paint(c, `M${x} -211h69l-3 66q-31 9 -65 0Z`, cloth);
      dot(c, x + 35, -179, 13, null, foam, 4);
    }
  } else if (kind === 'lamp') {
    paint(c, 'M0 0V-491M-22 -470H138M0 -392L71 -470M110 -470v17', null, ink, 10);
    c.translate(110, -457);
    c.rotate(-wind * 0.085 + 0.04 * Math.sin(t * 2));
    paint(c, 'M-23 2C-47 8 -47 60 -23 67H23C47 60 47 8 23 2Z', red, ink, 5);
    paint(c, 'M-31 15H31M-35 31H35M-34 48H34', null, '#ffd893', 4);
    paint(c, 'M-22 1H22M-22 67H22M0 70V83', null, ink, 8);
  } else if (kind === 'parasol') {
    paint(c, 'M0 0V-361', null, ink, 7);
    paint(c, 'M-165 -263L0 -347L165 -263Z', red, ink, 6);
    for (let x = -127; x <= 140; x += 23) paint(c, `M0 -347L${x} -263`, null, foam, 3.5);
    paint(c, 'M-127 -279H127', null, ink, 5);
  } else return false;
  return true;
}

function after({ c }, n) {
  if (n.torso) {
    // Leave the race number on a jersey uncovered.
    if (n.querySelector('text')) return;
    for (let i = 0; i < 4; i++) paint(c, `M${28 - i * 8} ${-32 + i * 3}q-11 17 -32 14q21 -4 32 -14`, blue);
  }
  if (n.wheel) {
    const { r } = n.wheel;
    dot(c, 0, 0, r - 6, null, '#966140', 2);
    dot(c, 0, 0, 6, red, ink, 2.5);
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
    ink, paper: '#f9eac9', texture: paper(c, 18, true), back, furniture, after, fish,
    light: foam, ground: { sand: '#e6c692', prom: '#eed29d', promLine: '#b47855', rail: ink, verge: '#668f87', hill: '#45667b', foam,
      road: '#d8ad7e', curb: ink, apron: '#ebc794', apronD: '#b47855', paint: foam },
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
