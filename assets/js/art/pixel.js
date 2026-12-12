import { mount, dot, paint, tone } from './stage.js';
import { mod, rng, TAU } from '../scene/svg.js';

const dark = '#18214d', light = '#fff9da', gold = '#ffca49', coral = '#fa5652', teal = '#22c4b5';
const palette = [dark, light, gold, coral, teal, '#161738', '#3c4b91', '#6955aa', '#3075bf',
  '#77ceff', '#a5edff', '#ffd49c', '#ff9064', '#fb91b4', '#e1a679', '#765977',
  '#98a4c9', '#586491', '#cdd7ed', '#4598e2', '#339aad', '#6bdbcc', '#35817e', '#f4c7c5'];
const font = {
  K: [17,18,20,24,20,18,17], A: [14,17,17,31,17,17,17], I: [31,4,4,4,4,4,31],
  X: [17,17,10,4,10,17,17], N: [17,25,25,21,19,19,17], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], G: [15,16,16,23,17,17,15], ' ': [0,0,0,0,0,0,0],
};

function lettering({ c, w, roof, sky, two, canvas, compact, nameBand }) {
  if (compact) two = false;
  const k = canvas.width / w, m = Math.floor(Math.min(canvas.width * 0.93 / (two ? 35 : 65), sky * k / (two ? 22 : 15)));
  if (m < 1) return;
  const rows = two ? ['KAIXIN','DENG'] : ['KAIXIN DENG'];
  const y0 = compact ? Math.round((sky - nameBand + 14) * k) : Math.round((sky * k - (two ? 16 : 8) * m) * (two ? 0.22 : 0.93));
  c.save();
  c.translate(0, roof);
  c.scale(1 / k, 1 / k);
  rows.forEach((word, line) => {
    const l = Math.round((canvas.width - m * (word.length * 6 - 1)) / 2);
    for (const pass of [0, 1, 2]) {
      [...word].forEach((letter, i) => {
        font[letter].forEach((row, y) => {
          for (let x = 0; x < 5; x++) {
            if (!(row & (16 >> x))) continue;
            const u = l + m * (i * 6 + x), v = y0 + m * (line * 9 + y);
            const d = pass === 2 ? 0 : Math.max(1, Math.round(m / 4));
            c.fillStyle = pass === 0 ? '#6955aa' : pass === 1 ? dark : y < 3 ? light : y < 5 ? gold : '#ff9064';
            c.fillRect(u - d + (pass ? 0 : d), v - d + (pass ? 0 : d * 2), m + 2 * d, m + 2 * d);
          }
        });
      });
    }
  });
  c.restore();
}

// Snap the live linework to a cartridge palette. Cache the nearest colour
// for each 5-bit RGB triple, including partially covered edge pixels.
function quantizer() {
  const colors = palette.map(h => parseInt(h.slice(1), 16));
  const lut = new Uint32Array(32768);
  return ({ canvas, c }) => {
    const img = c.getImageData(0, 0, canvas.width, canvas.height), a = img.data;
    for (let i = 0; i < a.length; i += 4) {
      const key = (a[i] >> 3) << 10 | (a[i+1] >> 3) << 5 | (a[i+2] >> 3);
      if (!lut[key]) {
        let min = Infinity;
        for (const b of colors) {
          const dist = (a[i] - (b >> 16)) ** 2 * 2 + (a[i+1] - (b >> 8 & 255)) ** 2 * 3 + (a[i+2] - (b & 255)) ** 2;
          if (dist < min) { min = dist; lut[key] = b; }
        }
      }
      const b = lut[key];
      a[i] = b >> 16; a[i+1] = b >> 8 & 255; a[i+2] = b & 255;
    }
    c.putImageData(img, 0, 0);
  };
}
const swatch = { X: dark, W: light, S: '#cdd7ed', O: '#ff9064', Y: gold, R: coral };
function sprite(c, x, y, rows, k) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (!swatch[row[i]]) continue;
      c.fillStyle = swatch[row[i]];
      c.fillRect(x + i * k, y + j * k, k + 0.25, k + 0.25);
    }
  });
}
const heart = ['.RR.RR.', 'RRRWRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];
function back(v) {
  const { w, top, h, c, canvas, drift, t, world } = v;
  const night = world.scenery.palette.phase === 'night', rnd = rng(233);
  const k = canvas.width / w, frame = Math.floor(t * 5);
  const sky = night ? ['#161738','#3c4b91','#6955aa'] : ['#4598e2','#77ceff','#a5edff'];
  c.fillStyle = sky[0];
  c.fillRect(0, top, w, h);
  for (let j = 1; j < 3; j++) {
    const y = top + (470 - top) * j * 0.335;
    c.fillStyle = sky[j];
    c.fillRect(0, y, w, 470 - y);
    for (let row = 0; row < 7; row++) {
      for (let x = row % 2; x < canvas.width; x += row < 3 ? 2 : 4) c.fillRect(x / k, y - row / k, 1 / k, 1.1 / k);
    }
  }
  for (let j = 0; j < (night ? 54 : 9); j++) {
    const y = top + (470 - top) * rnd();
    const x = mod(w * rnd() + (night ? 0 : drift * 24), w + 260) - 170;
    if (night) {
      c.fillStyle = j % 4 === 0 ? gold : light;
      const side = (j + frame) % 11 ? 4 : 8;
      c.fillRect(x, y, side, side);
    } else {
      c.fillStyle = '#cdd7ed';
      c.fillRect(x, y, 180, 19);
      c.fillStyle = light;
      c.fillRect(x, y - 4, 180, 13);
      c.fillRect(x + 16, y - 22, 138, 22);
      c.fillRect(x + 47, y - 35, 67, 17);
    }
  }
  lettering(v);
  c.fillStyle = night ? '#18214d' : '#3075bf';
  c.fillRect(0, 470, w, 147);
  for (let j = 0; j < 6; j++) {
    c.fillStyle = night ? '#3c4b91' : j < 3 ? teal : '#6bdbcc';
    c.fillRect(0, 489 + j * 20, w, 18);
    for (let x = -160 + mod((frame % 8) * 10 + j * 29, 80); x < w; x += 80) {
      c.fillStyle = night ? '#4598e2' : light;
      c.fillRect(x, 491 + j * 20, 36, 5);
      c.fillRect(x + 36, 486 + j * 20, 14, 5);
    }
  }
  c.fillStyle = night ? '#6955aa' : '#ffd49c';
  c.fillRect(0, 610, w, 127);
  c.fillStyle = dark;
  c.fillRect(0, 703, w, 8);
  for (let x = mod(-world.cam.x * 0.57, 350) - 90; x < w; x += 350) {
    c.fillStyle = dark;
    c.fillRect(x, 556, 9, 175);
    c.fillRect(x - 7, 548, 24, 9);
    c.fillRect(x + 8, 540, 62, 9);
    if (night) {
      c.fillStyle = '#ffca4940';
      c.fillRect(x + 13, 519, 80, 73);
      c.fillRect(x + 24, 527, 56, 54);
    }
    c.fillStyle = night ? gold : light;
    c.fillRect(x + 38, 550, 31, 13);
  }
}
function before({ c }, n) {
  if (n.wheel) {
    const { r, spin } = n.wheel;
    const turn = parseFloat(spin.getAttribute('transform')?.slice(7)) || 0;
    const step = Math.round(turn / 15) * Math.PI / 12;
    dot(c, 0, 0, r - 4, null, dark, 9);
    dot(c, 0, 0, r - 9, null, light, 3);
    for (let i = 0; i < 6; i++) {
      const a = step + i * TAU / 6;
      paint(c, `M0 0L${Math.cos(a) * (r - 10)} ${Math.sin(a) * (r - 10)}`, null, '#586491', 3.2);
    }
    dot(c, 0, 0, 6, gold, dark, 3);
    return true;
  }
}
function after({ c }, n) {
  if (n.face) sprite(c, -18, -16, ['..XXXX..','.XWWWWX.','XWWWWXWX','XWWWXWXX','XWWWWXX.','XWSWW...','.XSS....'], 4.8);
  if (n.torso) sprite(c, 0, -42, ['..SSSSSS.', '.SSWWWWSS','SSWWWWWSS','.SSSSSS..','...SS....'], 5);
}
export function enter(scene, world, [x, y] = [0.5, 0.5]) {
  return mount(scene, world, 'pixel', () => ({
    fps: 18, back, before, after, ink: dark, paper: light, finish: quantizer(),
    reveal: [3, 12, 25, 45, 76, 150].map(r => ({ clipPath: `circle(${r}% at ${100 * x}% ${100 * y}%)`, easing: 'steps(3)' })),
    scale: ({ view }) => Math.max(0.23, Math.min(0.34, view.s / 2.8)),
    ground: { road: '#98a4c9', paint: light, curb: dark, apron: '#6bdbcc', apronD: '#35817e' },
    color(s) {
      if (s.startsWith('#ff8') || s === '#ff9a2e') return '#ff9064';
      if (/^#ff[b-d]/.test(s)) return gold;
      if (/^#(ef|e0|d4)/.test(s)) return coral;
      return tone(s) < 78 ? dark : s;
    },
    fish({ c }, f, u) {
      sprite(c, f.x - 24, f.y - 12, ['...XXXX..', 'X.XOOYYX.', 'OXYYYXXYX','X.XOOYYX.','...XXXX..'], 5);
      if (u > 0.2) sprite(c, f.x - 14, f.y - 30 - u * 42, heart, 4);
    },
  }));
}
