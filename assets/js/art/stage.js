// The original SVG remains the hit map and the accessibility tree. The canvas reads
// its live poses in world units, including the camera, lane depth and wind transforms.
import { rng, TAU } from '../scene/svg.js';
import { applyTf, num, shapePath, neckEnd } from './geometry.js';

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

export function title(v, color, options = {}) {
  const { c, w, sky, roof, compact } = v;
  const two = v.two && !compact;
  if (sky < 45) return;
  // In prints with a high title the flying rider passes through the gap between words.
  const split = !v.two && options.split;
  const lines = two || split ? ['KAIXIN', 'DENG'] : ['KAIXIN DENG'];
  const h = Math.min(w * (two ? 0.18 : compact ? 0.078 : 0.1), sky * (two ? 0.255 : 0.42)) * (options.size || 1);
  const top = compact ? 470 - v.nameBand + 14 : roof + (sky - h * (two ? 2.1 : 1)) * (options.at ?? 0.4);
  c.save();
  c.font = options.font || '900 150px "Archivo Name", Archivo, sans-serif';
  c.textAlign = 'center';
  for (const [i, word] of lines.entries()) {
    const m = c.measureText(word), cap = m.actualBoundingBoxAscent || 106;
    const width = split ? w * (i ? 0.293 : 0.437) : Math.min(w * (i ? 0.7 : 0.91), m.width * h / cap * 1.48) * (options.width || 1);
    c.save();
    c.translate(w * (split ? (i ? 0.749 : 0.262) : (options.x ?? 0.5)), top + h + (two ? i * h * 1.09 : 0));
    c.scale(width / m.width, h / cap);
    if (options.draw) options.draw(c, word);
    else { c.fillStyle = color; c.fillText(word, 0, 0); }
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

const skip = new Set(['veil', 'beam', 'lights', 'starlight']);
function walk(v, n) {
  const { c, style, layer } = v;
  const tag = n.localName, cls = n.getAttribute('class') || '';
  if (n.getAttribute('display') === 'none' || skip.has(cls) || tag === 'defs') return;
  if (cls === 'hit' && n.parentNode.parentNode !== v.focus) return;
  const opacity = n.getAttribute('opacity');
  if (opacity === '0' && cls !== 'hit') return;
  c.save();
  if (opacity !== null) c.globalAlpha *= +opacity;
  if (cls.includes('is-ghost')) c.globalAlpha *= 0.16;
  const tf = n.getAttribute('transform');
  if (tf) applyTf(n, tf, c);
  if (tag === 'use') {
    c.translate(num(n, 'x'), num(n, 'y'));
    walk(v, n.parentNode.firstElementChild);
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
        const stroke = color(n.getAttribute('stroke'), true), width = num(n, 'stroke-width') || 1;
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
    two: v.narrow.matches, nameBand: (view.nameHeight * 0.95 + 5) / s, focus: focus?.matches('.spec:focus-visible') ? focus : null });
  // On short phones the flying lane crosses the usual two-line lockup.
  // Place one row just below the real flight baseline and above the scenery.
  v.compact = v.two && v.sky < w * 1.05 && v.nameBand < v.sky;
  c.setTransform(W / w, 0, 0, H / h, 0, -top * H / h);
  c.lineCap = c.lineJoin = 'round';
  c.save();
  style.back(v);
  c.restore();
  for (const layer of ['seaLane', 'farLane', 'mid', 'road', 'fore', 'skyLane', 'fx', 'anno']) {
    if (layer === 'anno' && !style.drawAnno) continue;
    if (layer === 'farLane') {
      const lamp = v.lamp;
      if (lamp && lamp.getAttribute('display') !== 'none') {
        c.save();
        applyTf(lamp, lamp.getAttribute('transform'), c);
        const power = num(lamp, 'opacity');
        c.globalAlpha *= power;
        paint(c, 'M-48 191V-10H0', null, style.ink, 6);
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
  const narrow = matchMedia('(max-width: 720px) and (min-height: 540px), (max-width: 540px)');
  const v = { c, world, canvas, view: world.view, drift: 0, narrow };
  v.lamp = world.L.lights.querySelector('.pedal-light');
  const style = v.style = create(v);
  draw(v);
  scene.dataset.art = id;
  scene.style.setProperty('--art-ink', style.ink);
  scene.style.setProperty('--art-paper', style.paper);
  world.svg.after(canvas);
  if (!world.still && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const intro = canvas.animate?.(style.reveal || [{ opacity: 0 }, { opacity: 1 }], { duration: style.reveal ? 760 : 380, easing: 'ease-out' });
    if (intro) {
      scene.classList.add('revealing');
      intro.onfinish = () => { if (canvas.isConnected) scene.classList.remove('revealing'); };
    }
  }
  let elapsed = 0;
  const detach = world.useRenderer(dt => {
    elapsed += dt;
    if (!world.still && elapsed < 1 / (style.fps || 36) - 0.001) return;
    world.headless(elapsed);
    v.drift += world.still ? 0 : world.state.wind * elapsed;
    elapsed = 0;
    if (world.still || !style.hold?.(world.state.t)) draw(v);
  });
  return { id, exit() {
    detach();
    canvas.remove();
    scene.classList.remove('revealing');
    delete scene.dataset.art;
    scene.style.removeProperty('--art-ink');
    scene.style.removeProperty('--art-paper');
  } };
}
