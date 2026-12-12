import { TAU, lerp } from '../scene/svg.js';

// An element's transform, parsed once for as long as the attribute stays the same, applied to two canvases.
const TF = /(translate|rotate|scale)\(([^)]*)\)/g;
function applyTf(n, str, ...contexts) {
  if (n._tfs !== str) {
    const ops = [];
    TF.lastIndex = 0;
    let m;
    while ((m = TF.exec(str))) {
      const a = m[2].trim().split(/[\s,]+/).map(Number);
      if (m[1] === 'translate') ops.push(0, a[0], a[1] || 0, 0);
      else if (m[1] === 'scale') ops.push(1, a[0], a.length > 1 ? a[1] : a[0], 0);
      else ops.push(2, (a[0] * Math.PI) / 180, a[1] || 0, a[2] || 0);
    }
    n._tfs = str;
    n._tfo = ops;
  }
  const o = n._tfo;
  for (const c of contexts) {
    for (let i = 0; i < o.length; i += 4) {
      if (o[i] === 0) c.translate(o[i + 1], o[i + 2]);
      else if (o[i] === 1) c.scale(o[i + 1], o[i + 2]);
      else {
        c.translate(o[i + 2], o[i + 3]);
        c.rotate(o[i + 1]);
        c.translate(-o[i + 2], -o[i + 3]);
      }
    }
  }
}
const num = (n, k) => +n.getAttribute(k) || 0;
// the outline of a shape element; a path keeps its Path2D for as long as its `d` stays the same
function shapePath(n, tag) {
  if (tag === 'path') {
    const d = n.getAttribute('d');
    if (!d) return null;
    if (n._d !== d) (n._d = d), (n._p = new Path2D(d));
    return n._p;
  }
  const p = new Path2D();
  if (tag === 'circle') p.arc(num(n, 'cx'), num(n, 'cy'), num(n, 'r'), 0, TAU);
  else if (tag === 'ellipse') p.ellipse(num(n, 'cx'), num(n, 'cy'), num(n, 'rx'), num(n, 'ry'), 0, 0, TAU);
  else if (tag === 'rect') {
    const rx = num(n, 'rx');
    if (rx && p.roundRect) p.roundRect(num(n, 'x'), num(n, 'y'), num(n, 'width'), num(n, 'height'), rx);
    else p.rect(num(n, 'x'), num(n, 'y'), num(n, 'width'), num(n, 'height'));
  } else return null;
  return p;
}
// The rig hides the seam between neck and head with a dashed copy of the neck: the last 28% of its curve.
function neckEnd(d) {
  const q = (d.match(/-?\d*\.?\d+/g) || []).map(Number);
  if (q.length < 8) return null;
  const t = 0.72, L = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const p1 = [q[2], q[3]], p2 = [q[4], q[5]], p3 = [q[6], q[7]];
  const a = L([q[0], q[1]], p1), b = L(p1, p2), e = L(p2, p3), f = L(a, b), g = L(b, e), h = L(f, g);
  const p = new Path2D();
  p.moveTo(h[0], h[1]);
  p.bezierCurveTo(g[0], g[1], e[0], e[1], p3[0], p3[1]);
  return p;
}

export { applyTf, num, shapePath, neckEnd };

// Read the laid-out heading, including CSS wrapping, kerning and camera zoom.
// Starry paints a mask in CSS pixels. The other renderers project it into world units.
export function readMonument(scene, monument, ctx, zoom = 1) {
  const base = scene.getBoundingClientRect(), cs = getComputedStyle(monument), range = document.createRange(), glyphs = [];
  const fs = (parseFloat(cs.fontSize) || 100) * zoom;
  const words = [];
  for (const sp of monument.querySelectorAll('span')) {
    const node = sp.firstChild, box = sp.getBoundingClientRect();
    if (!node || node.nodeType !== 3) continue;
    const start = glyphs.length;
    for (let n = 0; n < node.data.length; n++) {
      range.setStart(node, n);
      range.setEnd(node, n + 1);
      const r = range.getBoundingClientRect();
      glyphs.push({ ch: node.data[n].toUpperCase(), x: r.left - base.left, w: r.width, top: box.top - base.top, h: box.height });
    }
    if (glyphs.length > start) words.push(glyphs.slice(start));
  }
  if (!glyphs.length) return null;
  const font = `${cs.fontWeight} expanded ${fs}px ${cs.fontFamily}`;
  ctx.save();
  ctx.font = font;
  const m = ctx.measureText('K'), asc = m.fontBoundingBoxAscent || fs * 0.88, desc = m.fontBoundingBoxDescent || fs * 0.21, cap = m.actualBoundingBoxAscent || fs * 0.7;
  ctx.restore();
  let y0 = 1e9, y1 = -1e9;
  for (const g of glyphs) {
    g.y = g.top + (g.h - asc - desc) / 2 + asc; // its baseline
    y0 = Math.min(y0, g.y - cap);
    y1 = Math.max(y1, g.y);
  }
  return { glyphs, words, font, fs, cap, y0, y1 };
}

export function monumentKey(view) {
  return [view.layout, view.hz, view.mz, view.w, view.h].join('|');
}
