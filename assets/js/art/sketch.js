import { mount, dot, paint, paper, title, tone } from './stage.js';
import { rng, TAU } from '../scene/svg.js';

const lead = '#393933', page = '#f7f2e3', guide = '#655e5078', red = '#b33127';
function pencil(c, d, size = 1, ink = lead) {
  const p = typeof d === 'string' ? new Path2D(d) : d;
  c.save();
  c.globalAlpha *= 0.72;
  paint(c, p, null, ink, size);
  c.globalAlpha *= 0.65;
  c.translate(-1.6, 1.45);
  paint(c, p, null, ink, size * 0.55);
  c.restore();
}
function hatch(c, x, y, w, h, step, rnd) {
  for (let i = 0; i < w; i += step) {
    paint(c, `M${x + i} ${y - rnd() * 5}l${-h * 0.69} ${h + rnd() * 4}`, null, guide, rnd() * 1.8);
  }
}
function back(v) {
  const { c, w, h, top, t, wind, two } = v, rnd = rng(23);
  c.fillStyle = page;
  c.fillRect(0, top, w, h);
  for (let y = 450; y > top; y -= 54) paint(c, `M0 ${y}h${w}`, null, '#98b5c16a');
  paint(c, `M${w * 0.06} ${top}v${h}`, null, '#d06d5f80', 1.4);
  title(v, null, { at: two ? 0.16 : 0.9, width: 0.89, draw(b, word) {
    const m = b.measureText(word), w = m.width / 2, y = m.actualBoundingBoxAscent;
    b.rotate(-0.013);
    for (const a of [0, -y, -y / 2]) pencil(b, `M-${w + 18} ${a}h${2 * w + 47}`, 1.3, guide);
    b.fillStyle = '#89837222';
    b.fillText(word, 0, 0);
    for (let j = 0; j < 5; j++) {
      b.strokeStyle = j === 0 ? lead : '#49443b77';
      b.lineWidth = 1.3 + rnd() * 1.3;
      b.strokeText(word, j ? rnd() * 7 - 3 : 0, j ? rnd() * 5 - 2.5 : 0);
    }
    pencil(b, `M${w * 0.12} 12q${w * 0.36} -10 ${w * 0.89} -6l${-w * 0.41} 8`, 2.5, red);
  } });
  for (let i = 0; i < 3; i++) {
    let d = 'M-72 470';
    for (let x = -72; x < w; x += 130) d += `q46 ${-42 * rnd()} 130 ${rnd() * 21 - 10}`;
    pencil(c, d, 1.6);
  }
  for (let i = 0; i < 102; i++) {
    const y = 482 + rnd() * 118;
    pencil(c, `M${w * rnd() + Math.sin(i + t) * 6} ${y}q27 ${-5 + Math.cos(i + t) * wind} ${rnd() * 92} 0`, 1.3, guide);
  }
  pencil(c, `M0 610Q${w / 2} 592 ${w} 611M0 711H${w}M0 727L${w} 731`, 2.5);
  hatch(c, 0, 715, w, 12, 4, rnd);
  for (let x = 0; x < w; x += 132) {
    pencil(c, `M${x} 704v-56m5 52v-52m-8 7h142m-137 24h136`, 2.1);
  }
}
function after({ c }, n) {
  if (n.torso) {
    const a = new Path2D();
    a.ellipse(28, -27, 51, 34, -0.09, 0, TAU);
    paint(c, a, null, guide, 1.35);
    paint(c, 'M-32 -25L91 -31M27 -70V16', null, guide, 1.3);
  }
  if (n.face) {
    dot(c, 0, 0, 20, null, guide, 1.4);
    paint(c, 'M-25 -1H32M3 -26L5 26', null, guide);
  }
  if (n.wheel) {
    const r = n.wheel.r + 6;
    dot(c, -1, 0, r, null, guide, 1.5);
    dot(c, 2, 2, r + 2, null, guide, 1.1);
    paint(c, `M0 -${r + 13}V${r + 11}M-${r + 8} 0H${r + 14}`, null, guide, 1.6);
    hatch(c, -r / 2, r - 6, r, 9, 3.8, rng(62));
  }
}
function fish({ c }, f, u) {
  c.translate(f.x, f.y);
  c.rotate(u * TAU);
  c.scale(1.6, 1.6);
  const d = 'M-14 1Q1 -16 21 0Q3 15 -14 1L-28 10L-24 0L-28 -9L-14 1';
  c.setLineDash([160 * u, 200]);
  pencil(c, d, 2.6);
  if (u > 0.56) dot(c, 10, -1, 2, lead);
}
export function enter(scene, world) {
  return mount(scene, world, 'sketch', ({ c }) => ({
    back, after, fish, ink: lead, paper: page, texture: paper(c, 22, true), drawAnno: true,
    reveal: Array.from({ length: 11 }, (_, i) => {
      const points = Array.from({ length: 21 }, (_, j) => `${i * 12 - (j % 2 ? 19 : 0)}% ${j * 5}%`);
      return { clipPath: `polygon(0 0,${points.join(',')},0 100%)` };
    }),
    ground: { paint: '#86786564', curb: '#c2b9a3', apronD: '#a79f91' },
    color(s, outline, layer) {
      if (layer === 'anno') return s === '#fff' ? page : red;
      if (outline) return tone(s) > 145 ? page : lead;
      return tone(s) > 228 ? page : tone(s) > 169 ? '#ded9cd' : tone(s) > 92 ? '#96948a' : lead;
    },
    shape(v, p, fill, line, width, n) {
      const { c, layer } = v;
      if (n.classList.contains('shadow')) {
        c.clip(p);
        c.globalAlpha = 0.88;
        hatch(c, -160, -5, 320, 19, 3, rng(447));
        return;
      }
      if (fill) paint(c, p, fill);
      if (line && width > 5) paint(c, p, null, line, width);
      else if (line) {
        // A small, slow registration error between the pencil passes.
        c.translate(0.6 * Math.cos(v.t * 2.7), 0.55 * Math.sin(v.t * 2));
        pencil(c, p, Math.max(1, width * 0.76), line);
      }
      if (layer === 'anno' && n.getAttribute('fill') === '#19865f') {
        const x = +n.getAttribute('x') - 22, y = +n.getAttribute('y') + 12;
        pencil(c, `M${x} ${y}l6 7l14 -21`, 3.4, red);
      }
    },
    front({ c, bottom: b, w, wind, t }) {
      const d = 88 + 21 * Math.abs(wind) + 5 * Math.sin(3 * t);
      paint(c, `M${w - d - 12} ${b}q${d * 0.2} -${d} ${d + 12} -${d + 14}v${d + 14}Z`, '#463b2b22');
      paint(c, `M${w - d} ${b}q${d * 0.24} -${d} ${d} -${d}L${w - d} ${b}Z`, '#fffdf1', guide, 1.4);
    },
  }));
}
