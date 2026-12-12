import { pelican } from './parts.js';
import { depth, W, LAMP_HEAD, PEDAL_LAMP_X } from './scenery.js';
import { C, E, G, P, clamp, f1, lerp, set, shape, show, stroke, tr, wrapSigned } from './svg.js';

// The same gust lifts the top sheet and brings a second bird down to catch it.
// Anchor the flight to the road, so a visitor can pan past both of them.
function paperChase(world) {
  const cargo = world.find('papers');
  const scene = G(world.L.fx, { 'pointer-events': 'none', display: 'none', class: 'paper-chase' });
  const wing = G(scene), helper = pelican({ tips: true, hat: 'beret', hatColor: '#2f62e0' });
  wing.append(helper.far, helper.mid, helper.near);
  const page = G(scene, { class: 'loose-page', 'pointer-events': 'all' });
  E(page, 0, 0, 40, 44, { fill: 'none' });
  shape(page, 'M-17 -23H10L17 -16V23H-17Z', '#fffdf7', { 'stroke-width': 2.2 });
  stroke(page, 'M10 -23V-16H17M-11 -10H6M-11 -4H11M-11 1H11M-11 6H3', '#283f82', 1.8);
  P(page, 'M-11 16L-5 10L0 14L10 7V16Z', { fill: '#ef4b3b' });
  let start = -20, origin = 0, dir = 1;
  return (state, dt) => {
    const { view, cam } = world;
    const gust = Math.abs(state.wind) >= 1.25;
    const visible = cargo.vis && cargo.sx > 24 && cargo.sx < view.vw - 55;
    if (dt && visible && state.t - start > (cargo.waved ? 3.5 : 12) && (gust || cargo.waved)) {
      start = state.t;
      origin = cargo.x;
      dir = gust ? Math.sign(state.wind) : -1;
    }
    if (dt) cargo.waved = false;
    const t = state.t - start;
    show(scene, t < 3.5);
    if (t >= 3.5) return;

    const u = Math.min(1, t / 1.65), exit = Math.max(0, t - 1.65);
    const x0 = view.vw / 2 + wrapSigned(origin - cam.x, W) * cargo.par + 50 * cargo.k;
    const y0 = cargo.y - 145 * cargo.k;
    const flutter = Math.sin(t * 11), arc = Math.sin(u * Math.PI);
    // The helper sweeps in from behind the cart. At contact its bill and the paper share an anchor.
    const x = x0 + dir * (145 * u + exit * 240);
    const y = y0 - 175 - 24 * Math.sin(t * 4) - 65 * exit * exit;
    const bite = clamp((t - 1.2) / 0.45, 0, 1);
    const a = 0.48 + 0.08 * u;
    helper.pose({ hip: [0, 0], lean: 0.14, neckAng: 0.5, neckLen: 47, head: -0.12 + exit * 0.25,
      flap: 2.45 + Math.sin(t * 12) * 1.1, open: 0.42 * Math.sin(bite * Math.PI) });
    const [bx, by] = helper.beak();
    set(wing, 'transform', tr(x - dir * (a * (bx + 22) + 340 * (1 - u)), y - a * (by - 11) - 96 * (1 - u), 0, dir * a, a));
    set(page, 'transform', tr(x + 30 * arc * flutter, lerp(y0, y, u) - arc * 136, 12 * dir + arc * flutter * 58 + 15 * Math.sin(exit * 12), 0.95 - u * 0.2));
    set(wing, 'opacity', f1(Math.min(t * 4, 1)));
    set(scene, 'opacity', f1(clamp((3.5 - t) * 2, 0, 1)));
  };
}

function pedalLamp(world) {
  const generator = world.find('overfit');
  const boost = G(world.L.lights, { class: 'pedal-light', display: 'none' });
  C(boost, 0, 0, 174, { fill: 'url(#lampGlow)' });
  P(boost, 'M-14 0L-150 276H150L14 0Z', { fill: '#ffdd72', opacity: 0.28 });
  E(boost, 0, 276, 150, 12, { fill: '#ffdf81', opacity: 0.42 });
  return () => {
    const power = generator.vis && world.scenery.palette.lights > 0.1 ? generator.power : 0;
    show(boost, !!power);
    if (!power) return;
    const p = depth(662);
    const x = world.view.vw / 2 + (wrapSigned(PEDAL_LAMP_X - world.cam.x, W) + LAMP_HEAD[0]) * p;
    set(boost, 'transform', tr(x, 662 + LAMP_HEAD[1] * p));
    set(boost, 'opacity', Math.round(power * 50) / 50);
  };
}

function winterBreath(world) {
  // Short-lived vapour stays at the depth of its rider, behind any passing foreground traffic.
  const puffs = new Map();
  return (state) => {
    for (const [i, cloud] of puffs) {
      if (i.vis && state.season === 'winter') continue;
      cloud.remove();
      puffs.delete(i);
    }
    if (state.season !== 'winter') return;
    for (const i of world.instances) {
      if (!i.vis || !i.api.beak || i.k < 0.5) continue;
      const age = (state.t + i.phase) % 3.6;
      let cloud = puffs.get(i);
      if (age >= 0.92) {
        if (cloud) show(cloud, false);
        continue;
      }
      if (!cloud) {
        cloud = G(null, { fill: '#fffdf7', class: 'breath', 'pointer-events': 'none' });
        for (const [x, y, r] of [[-7, 2, 5], [2, 0, 7], [10, -4, 5]]) C(cloud, x, y, r, { fill: '#fffdf7' });
        i.root.after(cloud);
        puffs.set(i, cloud);
      }
      const [x, y] = world.toView(i, i.api.beak());
      // The thinker faces the parked bike, opposite the local drawing's forward axis.
      const direction = i.face * (i.def.beakDirection ?? 1);
      const drift = (direction * 26 + state.wind * 14 - i.v * 0.25) * age;
      show(cloud, !i.ghost);
      set(cloud, 'transform', tr(x + (direction * 40 + drift) * i.k, y - (14 + 46 * age) * i.k, -12 * direction, i.k * (0.5 + age)));
      set(cloud, 'opacity', f1(0.55 * Math.sin(Math.PI * age / 0.92)));
    }
  };
}

// A rider coming the other way waves back at the learner.
export function cheerAlongside(chick, riders, width, t) {
  let nearest, distance = Math.min(520, width);
  for (const i of riders) {
    if (!i.vis || i.ghost || i.sx < 0 || i.sx > width || i.face === chick.face ||
        i.def.still || !i.road || i.def.checks[2] !== 'y') continue;
    const gap = Math.abs(chick.sx - i.sx);
    if (gap < distance) {
      nearest = i;
      distance = gap;
    }
  }
  if (nearest) nearest.waveAt = t + 0.16;
}

export function setupEncounters(world) {
  world.tick(paperChase(world));
  world.tick(pedalLamp(world));
  world.tick(winterBreath(world));
  const chick = world.find('finetune');
  world.tick(({ t }) => {
    if (!chick.cheered) return;
    chick.cheered = false;
    cheerAlongside(chick, world.instances, world.view.vw, t);
  });
}
