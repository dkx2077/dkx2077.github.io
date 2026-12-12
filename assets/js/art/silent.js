import { mount, dot, paint, title, wash, paper, tone } from './stage.js';
import { mod, rng } from '../scene/svg.js';

const black = '#201f1d', silver = '#d4d1c9', white = '#f8f6ee';
function back(v) {
  const { c, w, h, top, t, two } = v;
  const rnd = rng(873);
  c.fillStyle = wash(c, top, 470, '#8c8b87', silver, white);
  c.fillRect(0, top, w, h);
  for (let j = 0; j < 8; j++) {
    const x = mod(rnd() * (w + 450) + v.drift * 18, w + 450) - 250;
    const y = v.roof + rnd() * v.sky;
    paint(c, `M${x} ${y}q15 -32 57 -29q44 -69 96 -2q44 -20 89 31Z`, '#f9f9f145');
  }
  title(v, null, { at: two ? 0.18 : 0.82, width: two ? 0.8 : 0.87, font: 'bold 150px Georgia, serif', draw(b, word) {
    b.fillStyle = white;
    b.fillText(word, 3.5, 3);
    b.fillStyle = black;
    b.fillText(word, 0, 0);
    const x = b.measureText(word).width / 2;
    for (const dir of [-1, 1]) {
      b.save();
      b.scale(dir, 1);
      b.translate(x + 15, -48);
      paint(b, 'M-3 0L9 -9L21 0L9 9ZM8 -16L9 -47L11 -16ZM8 16L9 47L11 16Z', black);
      b.restore();
    }
  } });
  c.fillStyle = wash(c, 470, 614, '#86857f', '#b5b5b0', silver);
  c.fillRect(0, 470, w, 149);
  for (let j = 0; j < 165; j++) {
    c.fillStyle = j % 4 ? '#f6f3ec9c' : '#575754aa';
    c.fillRect(rnd() * w + Math.sin(t * 2 + j) * 12, 473 + rnd() * 135, 22 + rnd() * 79, 2);
  }
  // A pier, bandstand and rows of cast-iron balusters.
  c.fillStyle = '#b6b3aa';
  c.fillRect(0, 614, w, 126);
  const pier = mod(w * 0.83 - v.world.cam.x * 0.06, w + 500);
  c.save();
  c.translate(pier, 571);
  if (!two) c.scale(0.67, 0.59);
  paint(c, 'M-106 -110H106L36 -143L0 -173L-36 -143ZM-117 -100H117V-109H-117Z', black);
  paint(c, 'M0 -169V-211', null, black, 4);
  dot(c, 0, -212, 5.4, black);
  for (let i = -2; i <= 2; i++) {
    paint(c, `M${i * 46} 4v-107m0 24l-21 -22m21 22l21 -22`, null, black, 5);
  }
  paint(c, 'M-128 0H900', null, black, 12);
  for (let i = -110; i < 900; i += 58) paint(c, `M${i} 0v46m0 -1l58 -45m-58 0l58 45`, null, black, 4);
  c.restore();
  paint(c, `M0 651H${w}M0 710H${w}`, null, '#5a5955', 6);
  for (let x = 0; x < w; x += 41) {
    dot(c, x, 644, 6, black);
    paint(c, `M${x} 645v73m0 -16q30 -24 0 -42q-30 18 0 42`, null, '#484741', 4);
  }
}

function before(v, n) {
  if (n.hat !== 'top') return;
  // A gust plucks the real hat off the rider. Its local arc ends back on the head.
  if (Math.abs(v.wind) > 1 && n.flight == null && !v.world.still) {
    n.flight = v.t;
    n.direction = Math.sign(v.wind);
  }
  if (n.flight == null) return;
  const u = (v.t - n.flight) / 3.6;
  if (u >= 1) {
    if (u > 1.85) n.flight = null;
    return;
  }
  const arc = Math.sin(u * Math.PI);
  v.c.translate(n.direction * 165 * arc * (1.5 - u), -arc * (110 + 15 * Math.sin(14 * u)));
  v.c.rotate(n.direction * 2 * Math.PI * u);
}
function after({ c, t }, n) {
  if (!n.face || mod(t + 1.5, 9.5) > 0.88) return;
  // A quick double take towards the camera.
  dot(c, -3, -3, 5.6, white, black, 1.5);
  dot(c, 7, -3, 5.6, white, black, 1.5);
  dot(c, -1, -3, 2.7, black);
  dot(c, 6, -3, 2.7, black);
  paint(c, 'M-8 -12q4 -5 9 -2M5 -14q5 -2 9 2', null, black, 1.9);
}

function front(v) {
  const { c, t, w, top, h, s, bottom } = v, rnd = rng(Math.floor(t * 17) + 121);
  // Move the film gate by less than a pixel. The hit map stays registered.
  const x = (rnd() - 0.5) * 1.6 / s, y = (rnd() - 0.5) * 1.6 / s;
  c.translate(x, y);
  c.save();
  c.translate(w / 2, top + h / 2);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0.24, 0, 0, 0.72);
  g.addColorStop(0, '#16151400');
  g.addColorStop(0.66, '#16151422');
  g.addColorStop(1, '#161514c4');
  c.fillStyle = g;
  c.fillRect(-0.52, -0.52, 1.05, 1.05);
  c.restore();
  const a = (v.two ? 9 : 14) / s;
  c.fillStyle = black;
  for (const left of [-3, w - a]) {
    c.fillStyle = black;
    c.fillRect(left, top - 4, a + 4, h + 8);
    c.fillStyle = '#b9b4a5';
    for (let dy = 4; dy < h; dy += a * 2.25) c.fillRect(left + a * 0.32, top + dy, a * 0.54, a * 0.87);
  }
  const gate = new Path2D();
  gate.roundRect(a, top + 5, Math.max(1, w - a * 2), Math.max(1, h - 10), 36);
  paint(c, gate, null, black, 9);
  for (let i = 0; i < 24; i++) dot(c, rnd() * w, top + rnd() * h, 0.3 + rnd() * 2, i % 2 ? '#fffefa88' : '#14141466');
  if (Math.sin(t * 2.2) > 0.7) {
    const sx = (0.84 + 0.028 * Math.sin(t * 6)) * w;
    paint(c, `M${sx} ${top}L${sx + 3} ${bottom}`, null, '#fcfaf162', 1.4);
  }
}
export function enter(scene, world) {
  return mount(scene, world, 'silent', ({ c }) => {
    const frames = [81, 41, 176, 17].map(seed => paper(c, 29, false, seed));
    return {
      ink: black, paper: silver, back, before, after, fps: 17, signal: false,
      hold: t => mod(t, 8.5) > 8.39,
      front(v) { front(v); this.texture = frames[Math.floor(v.t * 17) % frames.length]; },
      ground: { road: '#989795', curb: black, paint: silver, apron: '#b9b6ad', apronD: '#787774' },
      color(s) {
        if (s === '#ff5a4a' || s === '#5df0a0') return white;
        const a = tone(s);
        return a < 68 ? black : a < 119 ? '#53524f' : a < 160 ? '#83817e' : a < 195 ? '#adaba4' : a < 223 ? silver : white;
      },
    };
  });
}
