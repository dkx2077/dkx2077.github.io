import { mount, dot, paint, tone } from './stage.js';
import { mod, TAU } from '../scene/svg.js';

const dark = '#18214d', light = '#fff9da', gold = '#ffca49', coral = '#fa5652', teal = '#22c4b5';
const palette = [dark, light, gold, coral, teal, '#161738', '#3c4b91', '#6955aa', '#3075bf',
  '#77ceff', '#a5edff', '#ffd49c', '#ff9064', '#fb91b4', '#e1a679', '#765977',
  '#98a4c9', '#586491', '#cdd7ed', '#4598e2', '#339aad', '#6bdbcc', '#35817e', '#f4c7c5'];
const font = {
  K: [17,18,20,24,20,18,17], A: [14,17,17,31,17,17,17], I: [31,4,4,4,4,4,31],
  X: [17,17,10,4,10,17,17], N: [17,25,25,21,19,19,17], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], G: [15,16,16,23,17,17,15], ' ': [0,0,0,0,0,0,0],
};

// Snap each bitmap edge to the low-resolution canvas, including both narrow I's.
// The columns can have different widths, but their edges never drift between letters.
function lettering({ c, w, h, top, name, canvas }) {
  if (!name) return;
  const sx = canvas.width / w, sy = canvas.height / h;
  const outline = Math.max(1, Math.round(name.cap * sy / 30));
  c.save();
  c.resetTransform();
  c.globalAlpha *= name.opacity;
  for (const pass of [0, 1, 2]) {
    const pad = pass === 2 ? 0 : outline;
    for (const glyph of name.glyphs) {
      const l = (glyph.x + glyph.w * 0.07) * sx, dx = glyph.w * sx * 0.86 / 5;
      const t = (glyph.y - name.cap - top) * sy, dy = name.cap * sy / 7;
      font[glyph.ch].forEach((row, y) => {
        c.fillStyle = pass === 0 ? '#6955aa' : pass === 1 ? dark : y < 3 ? light : y < 5 ? gold : '#ff9064';
        for (let x = 0; x < 5; x++) {
          if (!(row & (16 >> x))) continue;
          const u = Math.round(l + x * dx), v = Math.round(t + y * dy);
          const width = Math.round(l + (x + 1) * dx) - u, height = Math.round(t + (y + 1) * dy) - v;
          c.fillRect(u - (pass ? pad : 0), v + (pass ? -pad : pad), width + 2 * pad, height + 2 * pad);
        }
      });
    }
  }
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
  const { w, top, h, c, canvas, t, world } = v;
  const night = world.scenery.palette.phase === 'night';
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
  if (night) {
    for (const [x,y,r] of world.scenery.stars) {
      c.fillStyle = r > 2.6 ? gold : light;
      const side = (Math.floor(y) + frame) % 11 ? 4 : 8;
      c.fillRect(x, y, side, side);
    }
  }
  for (const { x, y, r } of v.clouds) {
    c.save();
    c.translate(x - r, y);
    c.scale(r / 90, r / 90);
    c.fillStyle = night ? '#3c4b91' : '#cdd7ed';
    c.fillRect(0, 0, 180, 19);
    c.fillStyle = night ? '#586491' : light;
    c.fillRect(0, -4, 180, 13);
    c.fillRect(16, -22, 138, 22);
    c.fillRect(47, -35, 67, 17);
    c.restore();
  }
  const { orb } = v;
  if (orb.y < 470) {
    const rows = world.scenery.moonAt().up ? ['..WWW..','.WW....','WW.....','WW.....','WW....W','.WWWWW.','..WWW..'] :
      ['..YYY..','.YYYYY.','YYYYYYY','YYYYYYY','OOOOOOO','.OOOOO.','..OOO..'];
    sprite(c, orb.x - orb.r, orb.y - orb.r, rows, 2 * orb.r / 7);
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
}

// These sprites live in the same local coordinate system as the SVG buildings.
function furniture({ c, world }, kind) {
  const night = world.scenery.palette.phase === 'night';
  if (kind === 'hut') {
    sprite(c, -25, -375, [
      '.....XX.....','....XRRX....','...XROORX...','..XROOOORX..','.XROWWOORX..','XXXXXXXXXXXX',
      '.XSSSSSSSSX.','.XWWWWWWWWX.','.XSSXXXXSSX.','.XWWXOOXWWX.','.XSSXOYXSSX.','.XWWXOOXWWX.',
      '.XSSXOOXSSX.','.XWWXOOXWWX.','.XXXXXXXXXX.',
    ], 25);
    if (night) {
      c.fillStyle = gold;
      c.fillRect(100, -125, 50, 50);
    }
  } else if (kind === 'lamp') {
    if (night) {
      c.fillStyle = '#ffca493d';
      c.fillRect(40, -490, 140, 128);
      c.fillRect(19, -461, 185, 66);
    }
    c.fillStyle = dark;
    c.fillRect(-10, -432, 20, 432);
    sprite(c, -10, -480, ['.XXXXXXX','XX..XYYX','X...XWWX','....XXXX'], 20);
  } else if (kind === 'parasol') {
    c.fillStyle = dark;
    c.fillRect(-9, -274, 18, 274);
    sprite(c, -168, -360, ['.....XXXX.....','...XXRWWRXX...','.XXRRWWWWRRXX.','XRRRRWWWWRRRRX','XRRXXWWWWXXRRX'], 24);
  } else return false;
  return true;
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
  if (n.torso && !n.querySelector('text')) sprite(c, 0, -42, ['..SSSSSS.', '.SSWWWWSS','SSWWWWWSS','.SSSSSS..','...SS....'], 5);
}
export function enter(scene, world, [x, y] = [0.5, 0.5]) {
  return mount(scene, world, 'pixel', () => ({
    fps: 18, back, furniture, before, after, ink: dark, paper: light, finish: quantizer(),
    reveal: [3, 12, 25, 45, 76, 150].map(r => ({ clipPath: `circle(${r}% at ${100 * x}% ${100 * y}%)`, easing: 'steps(3)' })),
    scale: ({ view }) => Math.max(0.23, Math.min(0.34, view.s / 2.8)),
    light: gold, ground: { sand: '#ffd49c', prom: '#e1a679', promLine: '#765977', verge: '#35817e', rail: dark, hill: '#586491', foam: light,
      road: '#98a4c9', paint: light, curb: dark, apron: '#6bdbcc', apronD: '#35817e' },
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
