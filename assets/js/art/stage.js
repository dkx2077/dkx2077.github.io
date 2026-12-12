// The original SVG remains the hit map and the accessibility tree. The canvas reads
// its live poses in world units, including the camera, lane depth and wind transforms.
import { rng, TAU } from '../scene/svg.js';
import { readMonument, monumentKey, applyTf, num, shapePath, neckEnd } from './geometry.js';

export function paint(c, p, fill, stroke, width = 1) {
  if (typeof p === 'string') p = new Path2D(p);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
}
export function dot(c, x, y, r, fill, stroke, width) {
  const p = new Path2D();
  p.arc(x, y, r, 0, TAU);
  paint(c, p, fill, stroke, width);
}
export function wash(c, y, bottom, ...colors) {
  const g = c.createLinearGradient(0, y, 0, bottom);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// A small, repeatable print texture. No per-frame readback of the scene.
export function paper(c, strength, fibers = false, seed = 342) {
  const tile = document.createElement('canvas'), n = tile.width = tile.height = 256;
  const b = tile.getContext('2d'), rnd = rng(seed), img = b.createImageData(n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const tone = rnd() > 0.5 ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = tone;
    img.data[i + 3] = rnd() * strength;
  }
  b.putImageData(img, 0, 0);
  if (fibers) {
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * n, y = rnd() * n, d = rnd() * 10;
      b.fillStyle = rnd() > 0.35 ? '#fff9da40' : '#53280818';
      b.fillRect(x, y, d, rnd() * 1.4);
    }
  }
  return c.createPattern(tile, 'repeat');
}

// Keep the page's actual line breaks and baselines. Reading layout is expensive, so
// only remeasure on a new layout or camera transform, not on every animation frame.
function positionName(v) {
  const { c, scene, world, view, s, top } = v;
  const key = monumentKey(view);
  if (key !== v.nameKey) {
    v.nameKey = key;
    v.measured = readMonument(scene, world.monument, c, view.mz);
  }
  if (!v.measured) return null;
  if (v.name && v.name.layout === v.measured && v.name.s === s && v.name.origin === top) return v.name;
  const { glyphs, words, cap, y0 } = v.measured;
  const project = g => ({ ch: g.ch, x: g.x / s, w: g.w / s, y: top + g.y / s });
  return {
    layout: v.measured, s, origin: top, glyphs: glyphs.map(project), cap: cap / s, top: top + y0 / s,
    opacity: parseFloat(world.monument.style.opacity || 1),
    words: words.map(row => {
      const first = row[0], last = row.at(-1);
      return { text: row.map(g => g.ch).join(''), x: first.x / s,
        w: (last.x + last.w - first.x) / s, y: top + first.y / s };
    }),
  };
}

export function title({ c, name }, { font = '900 expanded 150px "Archivo Name", Archivo, sans-serif', draw }) {
  if (!name) return;
  c.save();
  c.globalAlpha *= name.opacity;
  c.font = font;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  for (const { text, x, w, y } of name.words) {
    const m = c.measureText(text), cap = m.actualBoundingBoxAscent || 106;
    c.save();
    c.translate(x + w / 2, y);
    c.scale(w / m.width, name.cap / cap);
    draw(c, text, m.width, cap);
    c.restore();
  }
  c.restore();
}

export function tone(hex) {
  if (!hex || hex[0] !== '#') return 30;
  if (hex.length === 4) hex = hex.replace(/[^#]/g, '$&$&');
  const a = parseInt(hex.slice(1, 7), 16);
  return ((a >> 16) * 3 + ((a >> 8) & 255) * 6 + (a & 255)) / 10;
}

const skip = new Set(['c-sea1', 'veil', 'lights']);
function walk(v, n) {
  const { c, style, layer } = v;
  const tag = n.localName, cls = n.getAttribute('class') || '';
  if (n.getAttribute('display') === 'none' || skip.has(cls) || tag === 'defs') return;
  if (cls === 'hit' && n.parentNode.parentNode !== v.focus) return;
  // The stylesheet controls real headlights and the lighthouse independently of SVG opacity.
  const opacity = cls === 'beam' ? v.world.scenery.palette.lights * 0.35 : n.getAttribute('opacity');
  if ((opacity === '0' || opacity === 0) && cls !== 'hit') return;
  c.save();
  if (opacity !== null) c.globalAlpha *= +opacity;
  if (cls.includes('is-ghost')) c.globalAlpha *= 0.16;
  const tf = n.getAttribute('transform');
  if (tf) applyTf(n, tf, c);
  // The original boardwalk wraps around the camera, with two <use> copies.
  // Cull whole strips and hidden buildings before painting their detail.
  const kind = tag === 'g' && n.getAttribute('data-f');
  if (kind || n.id?.startsWith('tile-')) {
    const { a, e } = c.getTransform();
    const extent = kind ? 360 : Math.abs(num(n.nextElementSibling, 'x')) + 360;
    if (e - 360 * a > v.canvas.width || e + extent * a < 0) {
      c.restore();
      return;
    }
  }
  if (cls.startsWith('pennant') || cls === 'tuft') {
    const pivot = cls === 'tuft' ? 0 : (n._my ??= parseFloat(n.getAttribute('d').split(' ')[1]));
    const deg = cls === 'tuft' ? -v.lean.b * 0.45 : cls === 'pennant' ? v.lean.a : v.lean.b;
    const skew = Math.tan(deg * Math.PI / 180);
    c.transform(1, 0, skew, 1, -skew * pivot, 0);
  }
  if (cls === 'beam') {
    const beacon = layer === 'far';
    const g = c.createLinearGradient(beacon ? 0 : 78, 0, beacon ? -520 : 228, 0);
    g.addColorStop(0, style.light || '#fff4b9');
    g.addColorStop(1, 'transparent');
    paint(c, shapePath(n, tag), g);
  } else if (tag === 'use') {
    c.translate(num(n, 'x'), num(n, 'y'));
    walk(v, n.parentNode.firstElementChild);
  } else if (kind && style.furniture?.(v, kind, n)) {
    // Snow is a separate live attachment, including when a season changes mid-scene.
    const roof = n.lastElementChild;
    if (roof?.getAttribute('data-weather') === 'snow') walk(v, roof);
  } else if (style.before?.(v, n, cls)) {
    // Replaced by a hand-drawn detail in this edition.
  } else if (tag === 'g') {
    for (let child = n.firstElementChild; child; child = child.nextElementSibling) walk(v, child);
    style.after?.(v, n, cls);
  } else {
    const color = (s, outline) => {
      if (!s || s === 'none' || s.startsWith('url')) return null;
      if (s.startsWith('var(')) return style.ground[s.slice(6, -1)];
      if (style.signal !== false && ['#ff5a4a', '#5df0a0', '#3a1f33', '#17332f'].includes(s)) return s; // signal lamps
      return style.color(s, outline, layer);
    };
    if (tag === 'text') {
      if (!n._letter) {
        const cs = getComputedStyle(n);
        n._letter = {
          font: cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily,
          align: cs.textAnchor === 'middle' ? 'center' : cs.textAnchor === 'end' ? 'right' : 'left',
        };
      }
      c.font = n._letter.font;
      c.textAlign = n._letter.align;
      c.fillStyle = style.letter || color(n.getAttribute('fill') || '#16204a');
      c.fillText(n.textContent, num(n, 'x'), num(n, 'y'));
    } else {
      const cap = n.hasAttribute('pathLength');
      const p = cap ? neckEnd(n.getAttribute('d')) : shapePath(n, tag);
      if (p && cls === 'hit') {
        c.globalAlpha = 1;
        paint(c, p, null, '#faad20', 5 / v.s);
      } else if (p) {
        const fill = cls.startsWith('c-') ? style.ground[cls.slice(2)] : color(n.getAttribute('fill'));
        const stroke = cls === 's-rail' ? style.ground.rail : cls === 's-promline' ? style.ground.promLine : color(n.getAttribute('stroke'), true);
        const width = num(n, 'stroke-width') || 1;
        const dash = n.getAttribute('stroke-dasharray');
        if (dash && !cap) c.setLineDash(dash.split(/[ ,]+/).map(Number));
        if (n.hasAttribute('fill-opacity')) c.globalAlpha *= num(n, 'fill-opacity');
        if (style.shape && !cls.startsWith('c-')) style.shape(v, p, fill, stroke, width, n);
        else paint(c, p, fill, stroke, width);
      }
    }
  }
  c.restore();
}

// Render each fish with the original endpoints, including a moving beak.
function feeds(v) {
  for (const f of v.world.effects) {
    if (!f.fish) continue;
    const to = f.aim || f.end;
    v.c.save();
    v.style.fish(v, f, f.life / f.ttl, to);
    v.c.restore();
  }
}
function draw(v) {
  const { c, world, style, view, canvas } = v, { state, L } = world;
  const { vw: w, vh: h, top, s } = view;
  const scale = style.scale?.(v) ?? Math.min(devicePixelRatio || 1, 2, Math.sqrt(2400000 / (view.w * view.h))) * s;
  const W = Math.max(1, Math.round(w * scale)), H = Math.max(1, Math.round(h * scale));
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const roof = top + view.roof / s;
  const focus = document.activeElement;
  Object.assign(v, { w, h, s, top, bottom: top + h, roof, sky: 470 - roof, t: state.t, wind: state.wind,
    lean: world.scenery.leanAt(), focus: focus?.matches('.spec:focus-visible') ? focus : null });
  const moon = world.scenery.moonAt();
  v.orb = moon.up ? moon : world.scenery.sunsetAt();
  v.clouds = world.scenery.cloudsAt().filter(({ x, y, r }) => x >= -r && x <= w + r && y >= top - r && y < 470);
  v.name = positionName(v);
  v.two = !!v.name && v.name.words[0].y !== v.name.words.at(-1).y;
  c.setTransform(W / w, 0, 0, H / h, 0, -top * H / h);
  c.lineCap = c.lineJoin = 'round';
  c.save();
  style.back(v);
  c.restore();
  if (state.meteor) {
    const { x, y, tx, ty, alpha } = state.meteor;
    c.save();
    c.globalAlpha = alpha;
    const color = style.light || style.ink;
    paint(c, `M${tx} ${ty}L${x} ${y}`, null, color, 1.5 / s);
    dot(c, x, y, 2.5 / s, color);
    c.restore();
  }
  for (const layer of ['far', 'seaLane', 'land', 'farLane', 'mid', 'road', 'fore', 'skyLane', 'fx', 'anno']) {
    if (layer === 'anno' && !style.drawAnno) continue;
    if (layer === 'farLane') {
      const lamp = v.lamp;
      if (lamp && lamp.getAttribute('display') !== 'none') {
        c.save();
        applyTf(lamp, lamp.getAttribute('transform'), c);
        const power = num(lamp, 'opacity');
        c.globalAlpha *= power;
        paint(c, 'M-10 0L-134 268H134L10 0Z', '#ffdd724d');
        dot(c, 0, 0, 24 + power * 48, '#ffef8d55');
        dot(c, 0, 0, 11, '#fff7b8');
        c.restore();
      }
    }
    v.layer = layer;
    for (let n = L[layer].firstElementChild; n; n = n.nextElementSibling) {
      if (n.isFeed && style.fish) continue;
      walk(v, n);
    }
    if (layer === 'far' && v.reflections) walk(v, v.reflections);
    if (layer === 'mid') style.road?.(v);
    if (layer === 'fx' && style.fish) feeds(v);
  }
  c.save();
  style.front?.(v);
  c.restore();
  style.finish?.(v);
  if (style.texture) {
    c.save();
    c.resetTransform();
    c.fillStyle = style.texture;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
}

export function mount(scene, world, id, create) {
  const canvas = document.createElement('canvas');
  canvas.className = 'art-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d', { willReadFrequently: id === 'pixel' });
  const v = { c, scene, world, canvas, view: world.view, drift: 0 };
  v.reflections = world.L.sea.querySelector('.starlight');
  v.lamp = world.L.lights.querySelector('.pedal-light');
  const style = v.style = create(v);
  draw(v);
  scene.dataset.art = id;
  scene.style.setProperty('--art-ink', style.ink);
  scene.style.setProperty('--art-paper', style.paper);
  world.svg.after(canvas);
  let intro;
  if (!world.still && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    intro = canvas.animate?.(style.reveal || [{ opacity: 0 }, { opacity: 1 }], { duration: style.reveal ? 760 : 380, easing: 'ease-out' });
    if (intro) {
      scene.classList.add('revealing');
      intro.onfinish = () => {
        if (canvas.isConnected) scene.classList.remove('revealing');
        intro = null;
      };
    }
  }
  let elapsed = 0;
  const detach = world.useRenderer(dt => {
    if (world.still && intro) intro.finish();
    elapsed += dt;
    if (!world.still && elapsed < 1 / (style.fps || 36) - 0.001) return;
    world.headless(elapsed);
    v.drift += world.still ? 0 : world.state.wind * elapsed;
    elapsed = 0;
    if (world.still || !style.hold?.(world.state.t)) draw(v);
  });
  return { id, exit() {
    detach();
    intro?.cancel();
    canvas.remove();
    scene.classList.remove('revealing');
    delete scene.dataset.art;
    scene.style.removeProperty('--art-ink');
    scene.style.removeProperty('--art-paper');
  } };
}
