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
  const { c, w, top, h, wind, drift, t } = v;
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
  for (let y = 470; y < 610; y += 17) {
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
  // Plot the same sun or moon as a surveyed point, with a radial dimension.
  if (v.orb.y < 470) {
    const { x, y, r } = v.orb;
    c.save();
    c.translate(x, y);
    dot(c, 0, 0, r, '#0c4a75bb', gold, 2);
    paint(c, `M-${r + 12} 0H${r + 12}M0 -${r + 12}V${r + 12}`, null, cyan, 1);
    arrow(c, 0, 0, r * 0.8, r * -0.6, gold, 2);
    c.setLineDash([7, 6]);
    dot(c, 0, 0, r + 8, null, cyan, 1.1);
    c.restore();
  }
  title(v, { draw(b, word, width, cap) {
    const w = width / 2;
    b.fillStyle = '#09437be6';
    b.fillText(word, 0, 0);
    b.lineWidth = 2.3;
    b.strokeStyle = white;
    b.strokeText(word, 0, 0);
    const d = cap + (v.two ? 8 : 15);
    paint(b, `M${-w - 20} 0H${w + 20}M${-w - 20} -${cap}H${w + 20}M-${w} 9V-${d + 6}M${w} 9V-${d + 6}`, null, cyan, 0.85);
    arrow(b, 0, -d, -w, 0, cyan, 1.25);
    arrow(b, 0, -d, w, 0, cyan, 1.25);
  } });
}

// The structures share the SVG's footing, roof pitch and lamp centre.
function furniture({ c, world }, kind) {
  if (kind === 'hut') {
    // A section through the truss and door frame, dimensioned between the two walls.
    paint(c, 'M0 0V-244H250V0ZM-28 -244L125 -372L278 -244Z', '#093972ef', white, 4);
    paint(c, 'M-4 -244L125 -351L254 -244M125 -351V-244M49 -287L125 -244L201 -287M-12 -231H262', null, cyan, 2.8);
    paint(c, 'M12 0V-230M238 0V-230M36 0V-141H111V0M48 0V-130H99V0M-10 -12H260', null, white, 3);
    paint(c, 'M144 -136H209V-68H144ZM176 -136V-68M144 -102H209', '#155b8c', cyan, 3);
    paint(c, 'M0 -165V-210M250 -165V-210M0 -186H88M162 -186H250M13 -192L0 -186L13 -180M237 -192L250 -186L237 -180', null, cyan, 2.6);
    c.fillStyle = cyan;
    c.font = '600 26px monospace';
    c.textAlign = 'center';
    c.fillText('250', 125, -177);
  } else if (kind === 'parasol') {
    // Ribs meet at the sliding ring. The dashed arc shows how far they open.
    paint(c, 'M0 0V-357', null, white, 6);
    paint(c, 'M-170 -262Q0 -436 170 -262Z', '#08447fc9', white, 4);
    paint(c, 'M-102 -262Q0 -436 102 -262M0 -349V-262M-125 -262L0 -184L125 -262', null, cyan, 3);
    dot(c, 0, -184, 7, blue, gold, 3);
    c.setLineDash([10, 8]);
    paint(c, 'M-170 -262A187 187 0 0 0 170 -262', null, cyan, 2.5);
  } else if (kind === 'lamp') {
    const pole = 'M0 0V-396Q0 -456 60 -456H106';
    paint(c, pole, null, white, 12);
    paint(c, pole, null, blue, 6);
    paint(c, 'M-18 0H18M-14 -21H14M0 -358L83 -456', null, cyan, 4);
    paint(c, 'M74 -460H146L132 -414H88Z', blue, white, 3.6);
    dot(c, 110, -430, 10, gold);
    c.setLineDash([9, 7]);
    paint(c, 'M110 -478V-383M60 -430H160', null, cyan, 2.5);
    if (world.scenery.palette.lights > 0.1) paint(c, 'M87 -414L-30 -184H250L133 -414', '#ffcf791c', gold, 2.5);
  } else return false;
  return true;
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
  const tracks = v.tracks ??= new WeakMap();
  const track = tracks.get(n) || [];
  if (!track.length) tracks.set(n, track);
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
    ink: white, paper: blue, letter: white, back, furniture, after, fish, texture: paper(c, 16),
    light: gold, ground: {
      sand: '#14609d88', prom: '#0c3d73c2', promLine: '#62c9e478', verge: '#20679c80',
      rail: '#85cef1bb', foam: '#d6f4ff', hill: '#2583a979',
      curb: cyan, paint: '#85dfff73', apronD: '#83d4e38c',
    },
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
