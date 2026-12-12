import { mount, dot, paint, title, paper, wash, tone } from './stage.js';
import { TAU, mod } from '../scene/svg.js';

const blue = '#062f64', white = '#e5faff', cyan = '#74e8f5', gold = '#ffcf79';

function arrow(c, x, y, dx, dy, col, w = 1.5) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(dy, dx));
  const d = Math.hypot(dx, dy);
  paint(c, `M0 0H${d}l-7 -3.2m0 6.4l7 -3.2`, null, col, w);
  c.restore();
}

function back(v) {
  const { c, w, top, h, wind, drift, t, two } = v;
  c.fillStyle = wash(c, top, top + h, '#06234f', '#094e87', '#052757');
  c.fillRect(0, top, w, h);
  for (const step of [22, 110]) {
    const p = new Path2D();
    for (let x = mod(-v.world.cam.x, step); x < w; x += step) { p.moveTo(x, top); p.lineTo(x, top + h); }
    for (let y = Math.floor(top / step) * step; y < top + h; y += step) { p.moveTo(0, y); p.lineTo(w, y); }
    paint(c, p, null, step === 22 ? '#94dbff22' : '#94dbff4d');
  }
  for (let x = 0; x < w; x += 20) {
    paint(c, `M${x} 470v${x % 100 === 0 ? -17 : -6}`, null, cyan, 1.1);
  }
  for (let y = 470; y < 728; y += 17) {
    const p = new Path2D();
    for (let x = 0; x <= w + 10; x += 10) {
      const k = y - 470;
      p.lineTo(x, y + 0.046 * k * Math.cos(x * 0.024 - t - drift * 0.3) + 0.029 * k * Math.sin((x - y) / 14 + t));
    }
    paint(c, p, null, y === 470 ? white : '#9edfff85', y === 470 ? 2.2 : 1.2);
  }
  // Wind vectors translate with the integral of the gust, even as it changes sign.
  for (let y = 426; y >= v.roof; y -= 68) {
    for (let x = mod(drift * 42 + y, 115) - 60; x < w; x += 115) {
      if (Math.abs(wind) < 0.1) dot(c, x, y, 1.75, cyan);
      else arrow(c, x, y, wind * 23, wind * Math.sin(t * 2 + x / 110 + y) * 3, '#76e4f8aa');
    }
  }
  title(v, null, { at: two ? 0.20 : 0.86, width: 0.91, draw(b, word) {
    const m = b.measureText(word), w = m.width / 2, cap = m.actualBoundingBoxAscent;
    b.fillStyle = '#09437be6';
    b.fillText(word, 0, 0);
    b.lineWidth = 2.3;
    b.strokeStyle = white;
    b.strokeText(word, 0, 0);
    const d = cap + 16;
    paint(b, `M${-w - 20} 0H${w + 20}M${-w - 20} -${cap}H${w + 20}M-${w} 9V-${d + 6}M${w} 9V-${d + 6}`, null, cyan, 0.85);
    arrow(b, 0, -d, -w, 0, cyan, 1.25);
    arrow(b, 0, -d, w, 0, cyan, 1.25);
  } });
}

function wheel(c, { r, spin }) {
  const a = (parseFloat(spin.getAttribute('transform')?.slice(7)) || 0) * Math.PI / 180;
  const p = new Path2D();
  for (let j = 0; j <= 48; j++) {
    const k = a - j * TAU / 48;
    p.lineTo((k - a + Math.cos(k)) * r, Math.sin(k) * r);
  }
  c.save();
  c.setLineDash([4, 4]);
  paint(c, p, null, '#6adcffe0', 1.6);
  dot(c, 0, 0, r + 6, null, cyan);
  c.restore();
  paint(c, `M0 -${r + 11}V${r + 11}M-${r + 10} 0H${r + 10}`, null, '#b2f9ffac', 1);
  dot(c, r * Math.cos(a), r * Math.sin(a), 3.6, gold);
  dot(c, 0, 0, 6, blue, white, 1.5);
}

function after(v, n) {
  const { c, t } = v;
  if (n.wheel) wheel(c, n.wheel);
  if (n.crank) {
    c.setLineDash([2.3, 1.45]);
    dot(c, 0, 0, n.crank * 0.67, null, white, 3.9);
    c.setLineDash([]);
    dot(c, 0, 0, n.crank, null, gold, 1.45);
    dot(c, n.crank, 0, 3, gold);
  }
  if (!n.joints) return;
  const { hip, shoulder, neck, head, knee, foot, hand } = n.joints;
  const marks = [head, neck, shoulder, hip, knee, foot, hand].filter(Boolean);
  const line = new Path2D();
  for (const [a, b] of [[head, neck], [neck, shoulder], [shoulder, hip], [hip, knee], [knee, foot], [shoulder, hand]]) {
    if (a && b) { line.moveTo(...a); line.lineTo(...b); }
  }
  paint(c, line, null, blue, 4.6);
  paint(c, line, null, gold, 2.15);
  for (const m of marks) dot(c, m[0], m[1], 3.9, blue, gold, 1.9);
  if (!knee) return;
  // Knee positions are sampled from the actual IK solution in local space.
  const track = n.track ??= [];
  if (!track.length || track.at(-1).t !== t) track.push({ t, knee });
  while (track.length && track[0].t < t - 1.5) track.shift();
  const path = new Path2D();
  for (const q of track) path.lineTo(...q.knee);
  paint(c, path, null, gold, 1.45);
}

function fish({ c }, f, u, [x, y]) {
  const [a, b] = f.from, mid = Math.min(b, y) - 150;
  c.setLineDash([7, 5]);
  paint(c, `M${a} ${b}Q${(x + a) / 2} ${mid} ${x} ${y}`, null, white, 2.2);
  c.setLineDash([]);
  const dx = x - a, dy = 2 * ((1 - u) * (mid - b) + u * (y - mid));
  arrow(c, f.x, f.y, 0.2 * dx / f.ttl, 0.2 * dy / f.ttl, gold, 2.4);
  c.translate(f.x, f.y);
  c.rotate(Math.atan2(dy, dx));
  paint(c, 'M21 0Q6 -16 -13 -1L-26 -9V9L-13 1Q6 16 21 0Z', blue, white, 2.6);
  dot(c, 11, -2, 2, gold);
}

export function enter(scene, world) {
  return mount(scene, world, 'blueprint', ({ c }) => ({
    ink: white, paper: blue, letter: white, back, after, fish, texture: paper(c, 16),
    ground: { curb: cyan, paint: '#85dfff73', apronD: '#83d4e38c' },
    color(s, outline) {
      if (outline || s === '#16204a') return white;
      if (tone(s) < 90) return blue;
      return tone(s) > 215 ? '#0c4881e6' : '#337ea1cc';
    },
    shape({ c }, p, fill, stroke, width) {
      if (fill) paint(c, p, fill, stroke ? null : cyan, 0.8);
      if (stroke && width >= 4.5) {
        paint(c, p, null, white, width);
        paint(c, p, null, blue, width - 2.5);
      } else if (stroke) paint(c, p, null, stroke, Math.min(2, width));
    },
  }));
}
