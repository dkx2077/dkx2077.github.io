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
  const light = new Path2D(), dark = new Path2D();
  for (let i = 0; i < w; i += step) {
    const p = rnd() > 0.42 ? light : dark;
    p.moveTo(x + i, y - rnd() * 5);
    p.lineTo(x + i - h * 0.69, y + h + rnd() * 4);
  }
  paint(c, light, null, guide, 1.1);
  paint(c, dark, null, guide, 2.3);
}
function back(v) {
  const { c, w, h, top, t, wind } = v, rnd = rng(23);
  c.fillStyle = page;
  c.fillRect(0, top, w, h);
  for (let y = 450; y > top; y -= 54) paint(c, `M0 ${y}h${w}`, null, '#98b5c16a');
  paint(c, `M${w * 0.06} ${top}v${h}`, null, '#d06d5f80', 1.4);
  for (const { x, y, r } of v.clouds) {
    c.save();
    c.translate(x, y);
    c.scale(r / 90, r / 90);
    pencil(c, 'M-89 16q-1 -32 41 -29q24 -49 68 -10q42 -20 47 14q32 -2 28 28l-157 1', 1.6, guide);
    pencil(c, 'M-75 27h48m25 1h62', 1.2, guide);
    c.restore();
  }
  if (v.orb.y < 470) {
    const { x, y, r } = v.orb;
    c.save();
    c.translate(x, y);
    dot(c, 0, 0, r, page, lead, 1.8);
    dot(c, -1, 2, r + 1, null, guide, 2);
    for (let i = 0; i < 12; i++) {
      c.rotate(TAU / 12);
      pencil(c, `M${r + 8} 0h${i % 2 ? 8 : 17}`, 2.2, red);
    }
    c.restore();
  }
  title(v, { draw(b, word, width, cap) {
    const w = width / 2;
    for (const a of [0, -cap, -cap / 2]) pencil(b, `M-${w + 18} ${a}h${2 * w + 47}`, 1.3, guide);
    b.fillStyle = '#89837222';
    b.fillText(word, 0, 0);
    for (let j = 0; j < 5; j++) {
      b.strokeStyle = j === 0 ? lead : '#49443b77';
      b.lineWidth = 1.3 + rnd() * 1.3;
      b.strokeText(word, j ? rnd() * 7 - 3 : 0, j ? rnd() * 5 - 2.5 : 0);
    }
    pencil(b, `M${w * 0.12} 12q${w * 0.36} -10 ${w * 0.89} -6l${-w * 0.41} 8`, 2.5, red);
  } });
  for (let i = 0; i < 2; i++) {
    let d = 'M-72 482';
    for (let x = -72; x < w; x += 130) d += `q46 ${-18 * rnd()} 130 ${rnd() * 8 - 4}`;
    pencil(c, d, 1.6);
  }
  for (let i = 0; i < 102; i++) {
    const y = 482 + rnd() * 118;
    pencil(c, `M${w * rnd() + Math.sin(i + t) * 6} ${y}q27 ${-5 + Math.cos(i + t) * wind} ${rnd() * 92} 0`, 1.3, guide);
  }
}

// The graphite stays fixed to the paper as the camera pans.
function shade(c, outline, x, y, w, h) {
  c.save();
  c.clip(new Path2D(outline));
  hatch(c, x, y, w + h * 0.7, h, 8, rng(175));
  c.restore();
}
function furniture({ c, world }, kind) {
  if (kind === 'hut') {
    const walls = 'M0 1L1 -249L250 -246L249 0Z';
    const roof = 'M-28 -244L125 -372L278 -244Z';
    paint(c, walls, page);
    pencil(c, walls, 4);
    pencil(c, 'M-12 2L264 -1M18 -258L21 6M226 -255L228 5M128 -242V6', 2.4, guide);
    shade(c, 'M0 -247H250V-193L0 -225Z', 0, -248, 250, 57);
    paint(c, roof, '#e3daca');
    shade(c, roof, -28, -374, 306, 136);
    pencil(c, roof, 4.5);
    pencil(c, 'M-36 -249L126 -382L287 -249', 3.1, red);
    const door = 'M47 0L44 -156L113 -153L111 0';
    paint(c, door, '#bac1bd');
    shade(c, door, 43, -156, 72, 158);
    pencil(c, door, 4);
    dot(c, 96, -71, 4, lead);
    pencil(c, 'M151 -155L209 -156L208 -97L152 -96ZM180 -160L179 -93M145 -125L214 -127M148 -90H214', 3.2);
  } else if (kind === 'parasol') {
    const canopy = 'M-170 -262Q0 -436 170 -262Q145 -228 115 -262Q87 -223 54 -262Q22 -226 -9 -262Q-40 -226 -69 -262Q-94 -229 -117 -262Q-147 -233 -170 -262Z';
    pencil(c, 'M-2 2L1 -359M4 -9L7 -271', 4.8);
    paint(c, canopy, page);
    shade(c, canopy, -170, -359, 340, 122);
    pencil(c, canopy, 4);
    pencil(c, 'M-117 -262Q0 -435 115 -262M-69 -262Q0 -436 54 -262M-9 -262L1 -348', 3, red);
    dot(c, 1, -350, 6, lead);
  } else if (kind === 'lamp') {
    pencil(c, 'M-5 0L-4 -389Q-5 -465 57 -461L119 -460M4 2L3 -391Q3 -454 57 -452L108 -452M-16 0H18', 5);
    const glass = 'M74 -460H146L132 -414H88Z';
    paint(c, glass, '#f4deb1');
    shade(c, glass, 74, -463, 72, 54);
    pencil(c, glass, 4);
    pencil(c, 'M68 -466L155 -467M85 -411H137', 4.5);
    if (world.scenery.palette.lights > 0.1) {
      dot(c, 110, -431, 14, '#fffbee');
      pencil(c, 'M75 -406L55 -382M110 -396V-358M143 -406L166 -383', 3.6, red);
    }
  } else return false;
  return true;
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
    back, furniture, after, fish, ink: lead, paper: page, texture: paper(c, 22, true), drawAnno: true,
    reveal: Array.from({ length: 11 }, (_, i) => {
      const points = Array.from({ length: 21 }, (_, j) => `${i * 12 - (j % 2 ? 19 : 0)}% ${j * 5}%`);
      return { clipPath: `polygon(0 0,${points.join(',')},0 100%)` };
    }),
    ground: {
      sand: '#eee0c4bc', prom: '#e0d5c4', promLine: '#96866d91', verge: '#b8bfaa',
      rail: '#6d695d', foam: '#fffdf9', hill: '#adb9b461',
      paint: '#86786564', curb: '#c2b9a3', apronD: '#a79f91',
    },
    color(s, outline, layer) {
      if (layer === 'anno') {
        // Keep the direction of “rides” legible against a graphite band.
        if (s === '#fff' || s === '#ffda64') return page;
        return s === '#16204a' ? lead : red;
      }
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
      if (layer === 'anno' && line === page) paint(c, p, null, page, 2.5);
      else if (line && width > 5) paint(c, p, null, line, width);
      else if (line) {
        // A small, slow registration error between the pencil passes.
        c.translate(0.6 * Math.cos(v.t * 2.7), 0.55 * Math.sin(v.t * 2));
        const weight = layer === 'anno' && n.hasAttribute('vector-effect') ? width / v.s : Math.max(1, width * 0.76);
        pencil(c, p, weight, line);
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
