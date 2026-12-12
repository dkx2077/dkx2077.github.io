// One season at a time. Everything here lives in the ordinary SVG layers, so the
// painting can read it too. All animation uses the road's clock and its wind.
import { G, P, C, INK, shape, stroke, show, set, tr, clamp, mod, wrapSigned, f1, rng } from './svg.js';
import { W, HORIZON, depth } from './scenery.js';

const seasons = ['winter', 'spring', 'summer', 'autumn'];
export function seasonAt(date, override) {
  if (seasons.includes(override)) return { season: override, newYear: false };
  if (override === 'newyear') return { season: 'winter', newYear: true };
  const month = date.getMonth(), day = date.getDate();
  const season = seasons[Math.floor(((month + 1) % 12) / 3)];
  return { season, newYear: (month === 11 && day === 31) || (month === 0 && day === 1) };
}

function maple(g, i) {
  return shape(g, 'M-10 -8L-4 -5L-1 -13L2 -6L9 -9L7 -2L13 0L4 6L1 5L0 12L-1 5L-4 6L-12 0L-8 -1Z',
    ['#f99c31', '#f2603b', '#f9c849'][i % 3], { 'stroke-width': 1.2 });
}

function falling(world, layer) {
  const snow = world.state.season === 'winter', leaves = world.state.season === 'autumn';
  const g = layer(world.L.mid, 'falling'), rnd = rng(104);
  const count = snow ? 28 : 10, speed = snow ? 49 : leaves ? 70 : 44;
  const flakes = Array.from({ length: count }, (_, i) => {
    const node = snow ? C(g, 0, 0, 2.2 + rnd() * 2.2, { fill: '#fffcf4' }) : leaves ? maple(g, i) :
      P(g, 'M0 10Q-13 2 -7 -7Q-4 -11 0 -6Q4 -11 7 -7Q12 2 0 10Z',
        { fill: i % 2 ? '#ffc6d5' : '#ffdfdf', stroke: '#dc6e90', 'stroke-width': 1.4 });
    return { node, u: (i + rnd()) / count, v: (0.14 + i * 0.618) % 1, drift: 0, k: 0.58 + rnd() * 0.54 };
  });

  return ({ t, wind }, dt) => {
    const { vw, w, roof, top, s, nameHeight, base } = world.view;
    const width = w / base + 60; // fixed at resting zoom so a close-up cannot pull distant flakes into view
    const start = top + roof / s, span = Math.max(100, 965 - start);
    const letters = HORIZON - nameHeight / base;
    for (const p of flakes) {
      p.drift += (wind * 66 + 7) * p.k * dt;
      if (dt) p.v = (p.v + speed * p.k * dt / span) % 1;
      const phase = p.u * 30 + t * (1.2 + p.k), y = start + span * p.v;
      const sway = Math.sin(phase) * (snow ? 9 : 24);
      const x = vw / 2 + wrapSigned(width * (p.u - 0.5) + p.drift + sway - world.cam.x * p.k * 0.46, width);
      // Leave the name readable while something is passing in front of it.
      const fade = clamp(Math.min(p.v, 1 - p.v) * 14, 0, 1);
      const clear = clamp(Math.max(letters - y, y - HORIZON) / 32, 0, 1);
      set(p.node, 'opacity', f1(fade * (0.25 + clear * 0.65)));
      set(p.node, 'transform', snow ? tr(x, y) : tr(x, y, Math.sin(phase) * 66 + p.u * 360, f1(p.k), f1(p.k * (0.75 + 0.25 * Math.cos(phase)))));
    }
  };
}

// Fallen leaves stay put on their own lane until a rear wheel passes. Lift them
// in that wheel's wake, then let them settle at their new place on the road.
function roadLeaves(world, layer) {
  const g = layer(world.L.mid, 'leaves'), rnd = rng(942);
  const leaves = Array.from({ length: 32 }, (_, n) => {
    const y = 804 + rnd() * 150;
    return { node: maple(g, n), y, par: depth(y), x: n * W / 32 + rnd() * 130, angle: rnd() * 360, z: 0, vy: 0, vx: 0 };
  });
  const axle = { tandem: 125, papers: 112, inversion: 0, unicycle: 0, carrier: 0 };
  return ({ wind }, dt) => {
    const { vw } = world.view;
    for (const l of leaves) {
      let x = vw / 2 + wrapSigned(l.x - world.cam.x, W) * l.par;
      const visible = x >= -18 && x <= vw + 18;
      show(l.node, visible);
      if (dt && visible && !l.z) {
        for (const i of world.instances) {
          if (!i.vis || !i.road || Math.abs(i.y - l.y) > 20 || Math.abs(i.v) < 26) continue;
          const rear = i.sx - Math.sign(i.v) * (axle[i.def.id] ?? 75) * i.k;
          if (Math.abs(x - rear) > 15 + Math.abs(i.v) * i.par * dt) continue;
          l.vy = 160 + Math.abs(i.v) * 0.55;
          l.vx = -i.v * 0.45;
          break;
        }
      }
      if (dt && (l.z || l.vy)) {
        l.vy -= 390 * dt;
        l.z = Math.max(0, l.z + l.vy * dt);
        const dx = (l.vx + wind * 51) * dt;
        l.x = mod(l.x + dx, W);
        x += dx * l.par;
        l.angle += Math.sign(l.vx) * 386 * dt;
        if (!l.z) l.vy = 0;
      }
      if (visible) set(l.node, 'transform', tr(x, l.y - l.z * l.par, l.angle, f1(l.par), f1(l.par * (l.z ? 1 : 0.65))));
    }
  };
}

function summer(world, layer) {
  const sea = layer(world.L.seaLane, 'summer');
  // The sailboat stays behind the pedal boat even when switching seasons mid-ride.
  if (world.L.seaLane.firstChild !== sea) world.L.seaLane.prepend(sea);
  const boat = G(sea);
  shape(boat, 'M0 -5V-70Q26 -37 6 -5Z', '#fffdf7', { 'stroke-width': 2.6 });
  shape(boat, 'M-4 -8V-55Q-31 -30 -29 -8Z', '#ffbd3d', { 'stroke-width': 2.6 });
  P(boat, 'M-7 -39Q-22 -29 -24 -22H-7Z', { fill: '#ef594a' });
  shape(boat, 'M-35 -4H34L25 6H-26Z', '#e9664a', { 'stroke-width': 2.6 });
  const wake = stroke(sea, 'M-68 2q24 -5 41 0t47 0M-56 10q14 -4 32 0', '#fffdf7', 2.6, { opacity: 0.8 });
  const haze = G(sea);
  const heat = stroke(haze, 'M-68 0q18 -4 36 0t40 0m12 0q18 3 35 -1', '#fff9e5', 3);
  const shimmers = Array.from({ length: 7 }, (_, i) =>
    stroke(haze, 'M-20 0q9 -2 17 0t16 0m8 0h5', i % 2 ? '#fff9ca' : '#ffffff', 2.6));
  let drift = 0;
  return ({ t, wind }, dt) => {
    drift += (12 + 11 * wind) * dt;
    const { vw, w, base } = world.view;
    const x = vw / 2 + wrapSigned((1740 - world.cam.x) * depth(536) + drift, w / base + 200);
    const y = 536 + Math.sin(t * 2) * 2;
    set(boat, 'transform', tr(x, y, 3 * Math.sin(1.9 * t)));
    set(wake, 'transform', tr(x, y + 5, 0, f1(1 + 0.13 * Math.sin(3 * t)), 1));
    const sun = clamp(1 - Math.abs(world.scenery.hour - 13) / 5, 0, 1);
    show(haze, sun > 0);
    if (!sun) return;
    // Short, wavering bands of reflected heat below the sun.
    const sx = vw * (0.1 + 0.8 * (world.scenery.hour - 5.5) / 13.5);
    const rise = mod(t, 2.2) / 2.2;
    set(heat, 'transform', tr(sx + 14 * Math.sin(t * 2), HORIZON + 5 - 10 * rise, 0, f1(0.7 + rise), 1));
    set(heat, 'opacity', f1(0.45 * sun * Math.sin(rise * Math.PI)));
    for (const [i, line] of shimmers.entries()) {
      const phase = t * 2.2 + i * 3.6;
      set(line, 'transform', tr(sx + 22 * Math.cos(phase) + 41 * Math.sin(i * 12), 476 + i * 14 + Math.sin(phase) * 2, 0, f1(0.82 + Math.cos(phase) * 0.5), 1));
      set(line, 'opacity', f1(sun * (0.46 + 0.35 * Math.sin(phase))));
    }
  };
}

function snowCover(world, layer) {
  const land = world.L.land;
  // Add the snow to the furniture itself, so wrapping, parallax and ghosting
  // while inspecting the boat all carry it along with the roofs.
  for (const hut of land.querySelectorAll('[data-f="hut"]')) {
    const g = layer(hut, 'snow');
    shape(g, 'M-31 -242Q-42 -254 -16 -274L98 -372Q126 -397 151 -373L267 -276Q297 -252 279 -244Q266 -238 249 -252L186 -304Q169 -309 164 -323L125 -355L79 -316Q79 -293 57 -299L-8 -245Q-21 -235 -31 -242Z',
      '#f7fdff', { 'stroke-width': 6 });
  }
  for (const bench of land.querySelectorAll('[data-f="bench"]')) {
    stroke(layer(bench, 'snow'), 'M-4 -148Q94 -153 240 -148', '#f7fdff', 14);
  }
  // The beach umbrellas are packed away for the winter.
  const parasols = land.querySelectorAll('[data-f="parasol"]');
  parasols.forEach((umbrella, i) => {
    show(umbrella, false);
    if (i % 3) return;
    const g = layer(umbrella.parentNode, 'snowman');
    set(g, 'transform', umbrella.getAttribute('transform') + ' translate(307 0)');
    const ink = { fill: '#f7fdff', stroke: INK, 'stroke-width': 5 };
    C(g, 0, -40, 46, ink);
    C(g, 0, -108, 34, ink);
    stroke(g, 'M-25 -80q23 11 52 0l19 25', '#e44f42', 13);
    C(g, 1, -114, 4, { fill: INK });
    shape(g, 'M13 -111l42 7l-42 5Z', '#ffa635', { 'stroke-width': 3 });
    C(g, 7, -50, 4, { fill: INK });
    C(g, 7, -29, 4, { fill: INK });
  });
  return () => parasols.forEach(n => show(n, true));
}

function fireworks(world, layer) {
  const g = layer(world.L.far, 'newyear');
  for (let i = 0; i < 16; i++) {
    const k = i % 2 ? 0.67 : 1;
    stroke(g, 'M0 -36V-49M0 -58v-1', i % 2 ? '#ff9c8a' : '#ffdf7b', 3.4, { transform: tr(0, 0, i * 360 / 16, k) });
  }
  return ({ t }) => {
    const { vw, top, roof, s, base, nameHeight } = world.view;
    const sky = top + roof / s, room = HORIZON - nameHeight / base - sky;
    const u = mod(t + 0.6, 10) / 1.9, moon = world.scenery.moonAt();
    const visible = moon.up && u < 1 && room > 90;
    show(g, visible);
    if (!visible) return;
    const radius = Math.min(room * 0.32, vw * 0.11, 58 / s);
    const x = moon.x < vw / 2 ? 0.77 : 0.23;
    const expansion = 1 - (1 - u) ** 3;
    set(g, 'transform', tr(x * vw, sky + room * 0.42 + radius * u * u * 0.5, 0, (radius * expansion / 60).toFixed(3)));
    set(g, 'opacity', (Math.min(1, u * 7) * (1 - u * u)).toFixed(2));
  };
}

export function setupSeasons(world, override) {
  const { state } = world;
  const groups = [];
  function layer(parent, name) {
    const node = G(parent, { 'data-weather': name, 'aria-hidden': 'true', 'pointer-events': 'none' });
    groups.push(node);
    return node;
  }
  let nextMidnight, restore, updates;
  function refresh(now) {
    const date = new Date(now);
    nextMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const { season, newYear } = seasonAt(date, override);
    if (state.season === season && state.newYear === newYear) return;
    for (const group of groups) group.remove();
    groups.length = 0;
    restore?.();
    restore = null;
    Object.assign(state, { season, newYear });
    for (const i of world.instances) i.drawn = false;
    updates = [season === 'summer' ? summer(world, layer) : falling(world, layer)];
    if (season === 'autumn') updates.push(roadLeaves(world, layer));
    if (season === 'winter') restore = snowCover(world, layer);
    if (newYear) updates.push(fireworks(world, layer));
  }
  refresh(Date.now());
  world.tick((state, dt) => {
    const now = Date.now();
    if (now >= nextMidnight) refresh(now);
    for (const update of updates) update(state, dt);
  });
  return (season) => {
    override = season;
    refresh(Date.now());
    world.requestFrame();
  };
}
