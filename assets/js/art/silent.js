import { mount, dot, paint, title, wash, paper, tone } from './stage.js';
import { mod, rng } from '../scene/svg.js';

const black = '#201f1d', silver = '#d4d1c9', white = '#f8f6ee';
function back(v) {
  const { c, w, h, top, t, two } = v;
  const rnd = rng(873);
  c.fillStyle = wash(c, top, 470, '#8c8b87', silver, white);
  c.fillRect(0, top, w, h);
  const orb = v.orb;
  if (orb.y < 470) {
    dot(c, orb.x, orb.y, orb.r, white);
    dot(c, orb.x, orb.y, orb.r + 6, null, '#fffcf965', 1.6);
  }
  for (const { x, y, r } of v.clouds) {
    c.save();
    c.translate(x - r, y + r * 0.28);
    c.scale(r / 121, r / 121);
    paint(c, 'M0 0q15 -32 57 -29q44 -69 96 -2q44 -20 89 31Z', '#f9f9f170');
    c.restore();
  }
  c.fillStyle = wash(c, 470, 614, '#86857f', '#b5b5b0', silver);
  c.fillRect(0, 470, w, 149);
  for (let j = 0; j < 165; j++) {
    c.fillStyle = j % 4 ? '#f6f3ec9c' : '#575754aa';
    c.fillRect(rnd() * w + Math.sin(t * 2 + j) * 12, 473 + rnd() * 135, 22 + rnd() * 79, 2);
  }
  // A bandstand on a distant pier.
  const pier = mod(w * 0.83 - v.world.cam.x * 0.06, w + 500);
  c.save();
  c.translate(pier, 571);
  c.scale(two ? 0.64 : 0.73, 0.56);
  paint(c, 'M-106 -110H106L36 -143L0 -173L-36 -143ZM-117 -100H117V-109H-117Z', black);
  paint(c, 'M0 -169V-211', null, black, 4);
  dot(c, 0, -212, 5.4, black);
  for (let i = -2; i <= 2; i++) {
    paint(c, `M${i * 46} 4v-107m0 24l-21 -22m21 22l21 -22`, null, black, 5);
  }
  paint(c, 'M-128 0H900', null, black, 12);
  for (let i = -110; i < 900; i += 58) paint(c, `M${i} 0v46m0 -1l58 -45m-58 0l58 45`, null, black, 4);
  c.restore();
  title(v, { font: 'bold 150px Georgia, serif', draw(b, word, width, cap) {
    b.lineWidth = 6;
    b.strokeStyle = white;
    b.strokeText(word, 0, 0);
    b.fillStyle = black;
    b.fillText(word, 0, 0);
    b.lineWidth = 1.2;
    b.strokeStyle = silver;
    b.strokeText(word, 0, 0);
    if (!two || word === 'KAIXIN') return;
    for (const dir of [-1, 1]) {
      b.save();
      b.scale(dir, 1);
      b.translate(width / 2 + 22, -cap / 2);
      paint(b, 'M0 0L13 -11L26 0L13 11ZM11 -16L13 -45L15 -16ZM11 16L13 45L15 16Z', black);
      b.restore();
    }
  } });
}

// Turn-of-the-century bathing cabins, scalloped valances and gas lanterns.
function furniture({ c }, kind) {
  if (kind === 'hut') {
    paint(c, 'M0 0V-250H250V0Z', white, black, 7);
    paint(c, 'M-28 -243L125 -372L278 -243Z', '#464440', black, 7);
    paint(c, 'M-11 -250L125 -358L261 -250ZM125 -370V-395', null, silver, 4);
    dot(c, 125, -288, 30, silver, black, 5);
    paint(c, 'M125 -315V-262M98 -288H153M-22 -241H272', null, black, 6);
    paint(c, 'M71 0V-130A54 54 0 0 1 179 -130V0Z', '#56544f', black, 7);
    paint(c, 'M88 0V-122A37 37 0 0 1 162 -122V0M87 -112H163M125 -160V-112', null, silver, 6);
    dot(c, 152, -70, 6, white);
    for (const x of [17, 44, 206, 233]) paint(c, `M${x} -235V-7`, null, '#797873', 9);
    for (let x = 0; x < 250; x += 50) paint(c, `M${x} -236q25 61 50 0`, silver, black, 5);
    paint(c, 'M-9 0H260', null, black, 9);
  } else if (kind === 'lamp') {
    paint(c, 'M0 0V-470M-14 -458H111V-448M0 -351Q14 -444 78 -458', null, black, 11);
    paint(c, 'M-19 0L-7 -104H7L19 0ZM70 -444L110 -468L150 -444Z', black);
    paint(c, 'M76 -443H144L130 -378H90Z', white, black, 7);
    paint(c, 'M110 -442V-372M85 -375H135', null, black, 6);
    dot(c, 0, -477, 12, silver, black, 5);
  } else if (kind === 'parasol') {
    paint(c, 'M0 0V-369', null, black, 7);
    paint(c, 'M-168 -262Q0 -445 168 -262Z', white, black, 6);
    for (let x = -168; x < 165; x += 48) paint(c, `M${x} -262Q0 -440 ${x + 48} -262q-24 48 -48 0`, black);
  } else return false;
  return true;
}

function before(v, n) {
  if (n.hat !== 'top') return;
  // A gust plucks the real hat off the rider. Its local arc ends back on the head.
  const hats = v.hats ??= new WeakMap();
  let flight = hats.get(n);
  if (!flight && Math.abs(v.wind) > 1 && !v.world.still) {
    flight = { start: v.t, direction: Math.sign(v.wind * v.c.getTransform().a) };
    hats.set(n, flight);
  }
  if (!flight) return;
  const u = (v.t - flight.start) / 3.6;
  if (u >= 1) {
    if (u > 1.85) hats.delete(n);
    return;
  }
  const arc = Math.sin(u * Math.PI);
  v.c.translate(flight.direction * 165 * arc * (1.5 - u), -arc * (110 + 15 * Math.sin(14 * u)));
  v.c.rotate(flight.direction * 2 * Math.PI * u);
}
function after({ c, t }, n) {
  if (n.wheel) {
    // Whitewall tyres with the open spokes of an early roadster.
    const { r } = n.wheel;
    dot(c, 0, 0, r - 6, null, white, 4);
    dot(c, 0, 0, r - 9, null, black, 1.8);
    dot(c, 0, 0, 5, silver, black, 2);
  }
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
      ink: black, paper: silver, back, furniture, before, after, fps: 17, signal: false,
      hold: t => mod(t, 8.5) > 8.39,
      front(v) { front(v); this.texture = frames[Math.floor(v.t * 17) % frames.length]; },
      light: white, ground: { sand: '#d3cec3', prom: '#b6b3aa', promLine: '#7c7772', verge: '#706d66', rail: black, hill: '#646465', foam: white,
        road: '#989795', curb: black, paint: silver, apron: '#b9b6ad', apronD: '#787774' },
      color(s) {
        if (s === '#ff5a4a' || s === '#5df0a0') return white;
        const a = tone(s);
        return a < 68 ? black : a < 119 ? '#53524f' : a < 160 ? '#83817e' : a < 195 ? '#adaba4' : a < 223 ? silver : white;
      },
    };
  });
}
