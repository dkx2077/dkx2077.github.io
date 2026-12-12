// Run with: npm test (plain Node, no dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { SPECIMENS, remix } from '../assets/js/scene/specimens.js';
import { paletteAt, contrast, moonUp, W } from '../assets/js/scene/scenery.js';
import { ROAD_TOP, ROAD_BOTTOM, LANES, depth, HORIZON, WIND_MAX, cruise, sailOf } from '../assets/js/scene/world.js';
import { STR } from '../assets/js/i18n.js';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const both = (o) => typeof o?.en === 'string' && o.en.trim() && typeof o?.zh === 'string' && o.zh.trim();

test('every specimen is complete and bilingual', () => {
  const ids = new Set();
  for (const d of SPECIMENS) {
    assert.ok(!ids.has(d.id), `duplicate id ${d.id}`);
    ids.add(d.id);
    for (const k of ['name', 'prompt', 'note', 'trick']) assert.ok(both(d[k]), `${d.id}.${k} needs en and zh`);
    assert.ok(both(d.verdict.text), `${d.id}.verdict.text`);
    assert.ok([true, false, null].includes(d.verdict.pass), `${d.id}.verdict.pass`);
    assert.equal(d.checks.length, 3, `${d.id} is marked on three criteria`);
    for (const c of d.checks) assert.match(c, /^[ynhq]$/);
    if (d.checks.some((c) => c !== 'y') && d.verdict.pass !== true) assert.ok(both(d.why), `${d.id} should explain the failed check`);
    assert.equal(typeof d.build, 'function');
    assert.ok(d.w > 0 && d.h > 0);
    for (const b of d.boxes) assert.ok(['pelican', 'bicycle'].includes(b[0]) && b.length === 5, `${d.id} box`);
  }
  assert.ok(SPECIMENS.length >= 20);
});

test('specimens live either in a named lane or on the road', () => {
  for (const d of SPECIMENS) {
    if (d.lane) assert.ok(LANES[d.lane], `${d.id}: unknown lane ${d.lane}`);
    else if (d.still) assert.ok(d.y > 730 && d.y < ROAD_TOP, `${d.id}: parked specimens sit on the far kerb`);
    else assert.ok(d.y >= ROAD_TOP && d.y <= ROAD_BOTTOM, `${d.id}: y ${d.y} is off the road`);
    assert.ok(d.x >= 0 && d.x < W);
  }
  // nobody shares a baseline, so overtaking reads as depth rather than a collision
  const ys = SPECIMENS.filter((d) => !d.lane).map((d) => d.y);
  assert.equal(new Set(ys).size, ys.length);
});

test('one vanishing line: size and scroll speed follow the ground row', () => {
  assert.equal(depth(HORIZON), 0);
  assert.equal(depth(890), 1);
  for (let y = HORIZON + 10; y < 1100; y += 10) assert.ok(depth(y + 10) > depth(y), 'nearer is always larger');
  assert.ok(depth(ROAD_TOP) < 0.8 && depth(ROAD_BOTTOM) > 1.1, 'the far lane is clearly smaller than the near one');
  // ground lanes sit below the horizon and need no scale of their own; only the flying lanes carry one
  for (const [name, lane] of Object.entries(LANES)) {
    if (lane.air) assert.ok(lane.k > 0 && lane.k < 1, `${name} needs a scale`);
    else assert.ok(lane.y > HORIZON && lane.k === undefined, `${name} takes its scale from depth(y)`);
  }
  for (const d of SPECIMENS) if (d.size) assert.ok(d.size > 0.5 && d.size < 1.6, `${d.id}.size`);
});

test('keep-left traffic: riders heading right use the far half of the road', () => {
  for (const d of SPECIMENS.filter((d) => !d.lane && !d.still)) {
    if (d.v > 0) assert.ok(d.y < 872, `${d.id} rides right but is in the near half`);
    else assert.ok(d.y > 872, `${d.id} rides left but is in the far half`);
  }
});

test('cards that link to a section point at a real one', () => {
  for (const d of SPECIMENS.filter((d) => d.link)) {
    assert.ok(html.includes(`id="${d.link}"`), `${d.id} links to #${d.link}`);
    assert.ok(both(d.linkLabel));
  }
});

test('generated remixes are deterministic and valid', () => {
  for (const seed of [1, 42, 20261119, 4294967295]) {
    const a = remix(seed, 30), b = remix(seed, 30);
    assert.deepEqual([a.y, a.v, a.size, a.prompt.en], [b.y, b.v, b.size, b.prompt.en]);
    assert.ok(a.y >= ROAD_TOP && a.y <= ROAD_BOTTOM);
    assert.ok(both(a.name) && both(a.note));
    assert.ok((a.v > 0 && a.y < 872) || (a.v < 0 && a.y > 872));
  }
});

test('interface text exists in both languages', () => {
  assert.deepEqual(Object.keys(STR.en).sort(), Object.keys(STR.zh).sort());
  const used = [...html.matchAll(/data-i18n(?:-html|-aria|-title)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(used.length > 30);
  for (const k of used) for (const l of ['en', 'zh']) assert.ok(STR[l][k], `missing ${l}.${k}`);
});

test('the clock always yields a full palette', () => {
  for (let h = 0; h <= 24; h += 0.25) {
    const p = paletteAt(h);
    for (const k of ['skyA', 'skyB', 'sea1', 'road', 'title', 'onSky']) assert.match(p[k], /^#[0-9a-f]{6}$/, `${k} at ${h}`);
    assert.ok(p.veil >= 0 && p.veil <= 0.5);
    assert.ok(['day', 'night'].includes(p.phase));
  }
  assert.equal(paletteAt(13).phase, 'day');
  assert.equal(paletteAt(23).phase, 'night');
  assert.deepEqual(paletteAt(0).skyA, paletteAt(24).skyA);
});

test('the page references files that exist and keeps its landmarks', async () => {
  const local = [...html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(local.length >= 4);
  for (const f of local) await access(new URL(f, root));
  // the icon: the drawing for browsers that take SVG, a bitmap for those that do not, and one for a phone's home screen
  for (const re of [/rel="icon" href="assets\/favicon\.svg"/, /rel="icon" href="assets\/favicon-48\.png" sizes="48x48"/, /rel="apple-touch-icon" href="assets\/apple-touch-icon\.png"/]) assert.match(html, re);
  for (const id of ['top', 'about', 'publications', 'awards', 'contact', 'appendix', 'generate', 'card', 'results']) assert.ok(html.includes(`id="${id}"`), `#${id}`);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  // a rider is a button that opens its card: it says whether the card is open, and the card is read out when it opens
  assert.match(html, /<p class="sr" id="say" role="status"><\/p>/);
  assert.match(html, /<section[^>]*id="appendix"[^>]*\shidden>/, 'the appendix is kept in the markup but hidden');
  assert.ok(!/href="#appendix"/.test(html), 'nothing links to the hidden appendix');
  assert.equal((html.match(/class="pub"/g) || []).length, 11, 'eleven publications');
  assert.equal((await readFile(new URL('CNAME', root), 'utf8')).trim(), 'www.dengkaixin.com');
});

test('the moon is a switch to the painted version, and only at night', async () => {
  for (const h of [19, 21.5, 0, 3, 5.5]) assert.ok(moonUp(h), `the moon should be up at ${h}`);
  for (const h of [5.6, 8, 12, 16, 18.9]) assert.ok(!moonUp(h), `the moon should be down at ${h}`);
  // whenever the moon is drawn the sky behind it is a night sky
  for (let h = 0; h < 24; h += 0.25) if (moonUp(h)) assert.equal(paletteAt(h).phase, 'night', `at ${h} the moon is up over a day sky`);

  assert.match(html, /<button[^>]*id="moon"[^>]*hidden[^>]*aria-pressed="false"/, 'the moon button starts hidden, so it is not offered without JavaScript');
  assert.match(html, /<button[^>]*id="starry-exit"[^>]*hidden/);
  for (const k of ['moonLabel', 'moonBack', 'starryOn', 'starryExit']) assert.ok(STR.en[k] && STR.zh[k], `${k} in both languages`);

  // the painter is fetched on demand: it must load on its own, and main.js must not import it up front
  const { enterStarry } = await import('../assets/js/starry/starry.js');
  assert.equal(typeof enterStarry, 'function');
  const main = await readFile(new URL('assets/js/main.js', root), 'utf8');
  assert.match(main, /await import\('\.\/starry\/starry\.js'\)/);
  assert.doesNotMatch(main, /from '\.\/starry\//);
});

test('the painted version is the same scene, not a second one', async () => {
  const read = (f) => readFile(new URL('assets/' + f, root), 'utf8');
  const [painter, world, css] = await Promise.all([read('js/starry/starry.js'), read('js/scene/world.js'), read('css/main.css')]);
  // it is laid out in the world's own view, so nothing moves when it takes over
  assert.match(painter, /s = view\.s\b/);
  assert.match(painter, /top = view\.top\b/);
  assert.doesNotMatch(painter, /\bs = Math\.min\(/, 'the painter must not work out a scale of its own');
  // it takes the sky from the scene and the wind from the world
  for (const k of ['moonAt()', 'cloudsAt()', 'leanAt()', 'sc.stars', 'state.wind']) assert.ok(painter.includes(k), `the painter should read ${k}`);
  // the world has one way of taking a step, whoever asks for it
  assert.equal(world.split('for (const i of instances) step(i, dt);').length - 1, 1);
  assert.match(world, /headless: \(dt\) => advance\(/);
  // the drawn scene stays underneath and stays in charge: the picture lets clicks through, and no control is hidden
  assert.match(css, /\.starry-canvas \{[^}]*pointer-events: none/);
  assert.doesNotMatch(css, /is-starry \.(hud|card|conditions|moon-btn)/);
  assert.match(css, /\.scene\.is-painted \.world-svg \{\s*opacity: 0;/, 'hidden by opacity, which still takes clicks, never by visibility');
});

test('nothing on the page or in the readme credits the drawing to a model', async () => {
  const readme = await readFile(new URL('README.md', root), 'utf8');
  for (const [name, text] of [['index.html', html], ['README.md', readme]]) assert.doesNotMatch(text, /(drawn|绘制|generated|生成)[^\n]{0,40}Claude|Claude[^\n]{0,40}(绘制|drew)/i, name);
});

test('the wind has a direction: it helps the riders it follows and hinders the ones it meets', () => {
  const moving = SPECIMENS.filter((d) => d.v && !d.still), road = moving.filter((d) => !d.lane);
  // how fast a rider gets on in its own direction when the wind is at its back (+) or in its face (-)
  const headway = (d, w) => cruise(d.v, Math.sign(d.v) * w, sailOf(d)) * Math.sign(d.v);

  for (const d of moving) {
    assert.equal(cruise(d.v, 0, sailOf(d)), d.v, `${d.id}: still air changes nobody`);
    for (const w of [0.3, 1, WIND_MAX]) {
      assert.ok(headway(d, w) > Math.abs(d.v), `${d.id} should gain from a tailwind of ${w}`);
      assert.ok(headway(d, -w) < Math.abs(d.v), `${d.id} should lose to a headwind of ${w}`);
    }
  }
  // the same wind, seen from the two lanes, and the whole thing mirrored
  assert.ok(cruise(90, 1) > 90 && cruise(-90, 1) > -90);
  assert.equal(cruise(90, 1.3, 1.2), -cruise(-90, -1.3, 1.2));
  // a breeze turns nobody round; a gale blows the slow ones backwards while the fast ones still make headway
  for (const d of road) assert.ok(headway(d, -0.5) > 0, `${d.id} is turned round by a mere breeze`);
  const gale = road.map((d) => headway(d, -WIND_MAX));
  assert.ok(gale.some((v) => v < 0) && gale.some((v) => v > 0));
  // small riders and anything airborne catch more of it
  assert.ok(sailOf({ size: 0.64 }) > sailOf({}) && sailOf({}) > sailOf({ size: 1.2 }));
  assert.ok(sailOf({ lane: 'sky' }) > 1);
  assert.equal(sailOf({ sail: 0.5, size: 0.64 }), 0.5);

  // the slider is centred on still air and spans one gale each way
  assert.match(html, new RegExp(`id="c-wind"[^>]*min="-${WIND_MAX}"[^>]*max="${WIND_MAX}"[^>]*value="0"`));
  for (const l of ['en', 'zh']) assert.notEqual(STR[l].windTo('x', true), STR[l].windTo('x', false));
});

test('nothing that moves is computed as time multiplied by a changing speed', async () => {
  // Such a position leaps when the speed changes. Motion that follows the wind is accumulated frame by frame instead.
  for (const f of ['scene/scenery.js', 'scene/specimens.js', 'scene/world.js']) {
    const src = await readFile(new URL('assets/js/' + f, root), 'utf8');
    assert.doesNotMatch(src, /\bt \* [\d.]+ \* \(?(f\.)?wind/, f);
  }
});

test('what is nearer hides what is farther: lamp light and spray included', async () => {
  const read = (f) => readFile(new URL('assets/js/scene/' + f, root), 'utf8');
  const [world, specimens] = await Promise.all([read('world.js'), read('specimens.js')]);
  // document order is depth, and the light of the street lamps sits at the depth of the lamps:
  // after the promenade they stand on, before the promenade lane, the signs and the road
  assert.match(world, /land: G\(svg\), lights: G\(svg\), farLane: G\(svg\)/);
  // water and dust are put next to whoever threw them up, and shrink with distance like everything else
  assert.match(world, /from\.root\.after\(node\)/);
  assert.match(world, /\* f\.k \* 100/);
  const splashes = [...specimens.matchAll(/world\.puff\([^;]*'(?:drop|dot)'[^;]*;/g)];
  assert.ok(splashes.length >= 3);
  for (const m of splashes) assert.match(m[0], /from: inst/, 'a splash with no owner would float in front of everything');
});

test('pedestrians and sign-writing: small things that are easy to get wrong', async () => {
  const read = (f) => readFile(new URL('assets/js/' + f, root), 'utf8');
  const [scenery, crossing, painter] = await Promise.all([read('scene/scenery.js'), read('scene/crossing.js'), read('starry/starry.js')]);
  // the family on the crossing is kept among the riders in order of distance, not parked in a layer on top
  assert.match(crossing, /road\.insertBefore\(root, before\)/);
  assert.doesNotMatch(crossing, /G\(walkG/);
  // figures on signs, in the signal and on the tarmac are marked as flat colour for any renderer that breaks colour up
  assert.match(scenery, /function pictogram\(g, fill\) \{\s*const p = G\(g, \{ class: 'flat' \}\)/);
  assert.equal(crossing.split("class: 'flat'").length - 1, 2);

  // the painter: scenery sinks into the blue by distance, nearest least
  const m = painter.match(/SINK = new Map\(\[\[L\.far, ([\d.]+)\], \[L\.sea, ([\d.]+)\], \[L\.land, ([\d.]+)\], \[L\.mid, ([\d.]+)\], \[L\.fore, ([\d.]+)\]\]\)/);
  assert.ok(m, 'one sink per layer of scenery');
  const sinks = m.slice(1).map(Number);
  for (let k = 1; k < sinks.length; k++) assert.ok(sinks[k] < sinks[k - 1], 'a nearer layer sinks less');
  // lamp halos and beams are laid in during the walk, at their own depth; nothing is painted over the finished picture
  assert.match(painter, /if \(n\.getAttribute\('data-f'\) === 'lamp'\) halo\(n\);/);
  // the one thing that goes on after the line work is laid: the evaluation boxes, which are not part of the picture
  const at = painter.indexOf('layLines(boil);');
  assert.ok(at > 0);
  const tail = painter.slice(at, painter.indexOf('/* ---', at));
  assert.match(tail, /walk\(L\.anno, 1\)/);
  assert.doesNotMatch(tail, /ctx\.(fill|stroke|arc)\(|batcher\(/);
  // sign-writing and tiny patches are laid on whole instead of being broken into strokes
  assert.match(painter, /if \(flats\) \{/);
  assert.match(painter, /tiny\(n, tag\)/);
});

test('the painting is painted in one manner throughout', async () => {
  const painter = await readFile(new URL('assets/js/starry/starry.js', root), 'utf8');
  // one brush: riders and scenery use the same brush as the sky and the ground, a little narrower, in three sizes
  assert.match(painter, /dw = clamp\(bw \* [\d.]+, [\d.]+, [\d.]+\);\s*BRUSH = \[dw \* [\d.]+, dw \* [\d.]+, dw\];/);
  // strokes follow the form they paint, from a map of edge directions, and only then fall back on a hatch
  assert.match(painter, /flowField\(\);/);
  assert.match(painter, /fPow\[f\] > [\d.]+ \? fAng\[f\]/);
  // outlines are brushed in Prussian blue, never the drawing's ink line, and never a rhythm of dashes
  assert.match(painter, /col = ink \? contour\(far\) : grade\(/);
  assert.doesNotMatch(painter, /setLineDash\(\[u \* 2\.3, gap/);
  // nothing is ruled: the whole of the line work is given a tremor when it goes over the paint
  assert.match(painter, /function layLines\(boil\)/);
});


test('the first screen fits a phone as a browser really shows it', async () => {
  const read = (f) => readFile(new URL('assets/' + f, root), 'utf8');
  const [css, world, main, specimens] = await Promise.all([read('css/main.css'), read('js/scene/world.js'), read('js/main.js'), read('js/scene/specimens.js')]);
  // the name takes the sky that is left under the words at the top, and the introduction steps aside when there is too little
  assert.match(css, /\.monument \{\s*font-size: min\(19\.4vw, 15vh, var\(--name-max, 100vw\)\);/);
  assert.match(css, /\.scene\.no-lede \.lede \{\s*display: none;/);
  assert.match(world, /function fitName\(bar, horizon\)/);
  assert.match(world, /setProperty\('--name-max'/);
  assert.match(world, /resized\.observe\(topbar\)/, 'the words at the top wrap differently in the other language');
  // The language switch never wraps.
  assert.match(css, /\.lang \{[^}]*flex: none;\s*white-space: nowrap;/);
  // Overlay positions follow the actual height of the controls.
  assert.match(main, /setProperty\('--hud'/);
  assert.ok(css.split('var(--hud,').length - 1 >= 5);
  // On compact screens the hint leaves the controls a single row. The full action stays accessible.
  assert.match(css, /@media \(max-width: 970px\) \{[^@]*\.hint \{\s*display: none;/);
  assert.match(html, /id="generate"[^>]*data-i18n-aria="run"/);
  for (const l of ['en', 'zh']) {
    assert.ok(STR[l].hint.length <= 32);
    assert.ok(STR[l].run.toLowerCase().includes(STR[l].runShort.toLowerCase()));
  }
  // a message centred by `left: 50%` can never be wider than half the screen
  assert.doesNotMatch(css.match(/\.toast \{[^}]*\}/)[0], /left: 50%/);
  // the panel is pale at any hour, so its sliders must not follow the dark scheme of the night page
  assert.match(css.match(/\.conditions \{[^}]*\}/)[0], /color-scheme: light/);
  // the banner is cut to the length of its words
  assert.match(specimens, /getComputedTextLength\(\)/);
});

test('the words on the sky can be read at every hour', () => {
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const grey = (c) => { const [r, g, b] = hex(c); return Math.max(r, g, b) > 110 && Math.min(r, g, b) < 190; }; // neither dark nor pale
  for (let minute = 0; minute < 1440; minute++) {
    const h = minute / 60;
    const p = paletteAt(h), at = `${h.toFixed(2)}h`;
    // at sunset and sunrise these colours used to be mixed half and half: a grey name on a half-lit sky (contrast 1.0)
    assert.ok(!grey(p.title), `the name is neither dark nor pale at ${at}: ${p.title}`);
    assert.ok(!grey(p.onSky), `the top bar is neither dark nor pale at ${at}: ${p.onSky}`);
    assert.ok(contrast(p.title, mix(p.skyA, p.skyB, 0.75)) >= 3, `the name against the low sky at ${at}`);
    assert.ok(contrast(p.onSky, mix(p.skyA, p.skyB, 0.15)) >= 4.5, `the top bar against the high sky at ${at}`);
    assert.ok(contrast(p.onApron, mix(p.apron, '#101a4d', p.veil)) >= 4.5, `the hint against the sand at ${at}`);
  }
});

test('paper, first paint, tablets and short phones', async () => {
  const read = (f) => readFile(new URL('assets/' + f, root), 'utf8');
  const [css, world, main, starry] = await Promise.all([read('css/main.css'), read('js/scene/world.js'), read('js/main.js'), read('js/starry/starry.js')]);
  // on paper the name is printed and the ink is dark whatever the hour
  const print = css.slice(css.indexOf('@media print'));
  assert.ok(print.length > 200 && css.includes('@media print'));
  assert.match(print, /html\[data-phase='night'\] \{[^}]*--text: #16204a;/);
  assert.match(print, /\.scene > :not\(\.monument\) \{\s*display: none !important;/);
  assert.match(print, /break-inside: avoid;/);
  // the stylesheet puts the horizon where the script will, so that the name does not jump when the script starts
  assert.match(css, /--horizon: max\(calc\(\(max\(100svh, 540px\) - var\(--hud0\)\) \* 0\.4111\), calc\(max\(100svh, 540px\) - var\(--hud0\) - var\(--road-height\)\)\);/);
  assert.ok(Math.abs((HORIZON - 100) / 900 - 0.4111) < 1e-4, 'the sky is 370 of the 900 units kept above the controls');
  assert.ok(Math.abs((1000 - HORIZON) / 1150 - 0.4609) < 1e-4 && Math.abs((1000 - HORIZON) / 800 - 0.6625) < 1e-4, '--road-height is the ground below the horizon, per unit of width');
  assert.match(world, /const minW = narrow\.matches \? 800 : 1150;/);
  assert.match(world, /let s = \(view\.h - view\.hud\) \/ 900;/);
  // an inspected rider is moved no further than it takes to show it
  assert.match(world, /clamp\(clamp\(rest, fr\.t \+ H \* 0\.3, fr\.t \+ H \* 0\.7\), lo, hi\)/);
  // One compact button and five controls fit alongside each other, also on tablets.
  assert.match(css, /@media \(max-width: 410px\) \{[^@]*\.prompt \.compact \{\s*display: inline;/);
  assert.match(css, /@media \(min-width: 541px\) and \(max-height: 539px\) \{[^@]*min-height: 320px;/);
  const narrowQuery = '(max-width: 720px) and (min-height: 540px), (max-width: 540px)';
  assert.ok(css.includes('@media ' + narrowQuery));
  for (const script of [main, world]) assert.ok(script.includes("matchMedia('" + narrowQuery + "')"));
  // a card that would take most of a phone's screen: its checks share a line, each under a one-word name
  assert.match(main, /card\.offsetHeight > scene\.clientHeight \* 0\.6\) scene\.classList\.add\('tight-card'\)/);
  assert.match(css, /\.scene\.tight-card \.checks li \{\s*display: contents;/);
  assert.match(main, /\[\['long', text\], \['short', short\]\]/);
  for (const l of ['en', 'zh']) for (const k of ['thPel', 'thBike', 'thRide']) assert.ok(STR[l][k].length <= 8, `${l}.${k} is the one-word name of a check`);
  // in the painting, the sky beside the letters of the name is sky too
  assert.match(starry, /title\?\.glyphs\.some\(/);
});

test('words over the sky keep clear of clouds and of each other', async () => {
  const read = (f) => readFile(new URL('assets/' + f, root), 'utf8');
  const [css, main] = await Promise.all([read('css/main.css'), read('js/main.js')]);
  // pale words carry a halo of the sky's own colour, so a cloud of nearly their colour cannot swallow them;
  // dark words carry none (on a white cloud or the sun it would only smudge)
  assert.match(css, /\.topbar \{[^}]*text-shadow: 0 0 3px var\(--halo, transparent\), 0 0 9px var\(--halo, transparent\);/);
  for (let h = 0; h < 24; h += 0.25) {
    const pal = paletteAt(h), pale = contrast(pal.onSky, '#000000') > contrast(pal.onSky, '#ffffff');
    assert.equal(pal.halo, pale ? pal.skyA : 'transparent', `halo at ${h}`);
  }
  assert.match(css, /\.lang \{[^}]*text-shadow: none;/, 'the language button has its own ground');
  // on a phone a message stands where the introduction is, and the introduction steps aside while it is up
  assert.match(main, /scene\.classList\.add\('has-toast'\)/);
  assert.match(main, /scene\.classList\.remove\('has-toast'\)/);
  const phone = css.slice(css.indexOf('@media (max-width: 720px) and (min-height: 540px)'));
  assert.match(phone, /\.scene\.has-toast \.lede \{\s*opacity: 0;/);
  // the marks on a card can be read: each at least 4.5:1 against the card
  const shell = css.match(/--shell: (#[0-9a-f]{6});/)[1];
  for (const k of ['y', 'n', 'h', 'q']) assert.ok(contrast(css.match(new RegExp(`\\.mk-${k} \\{ color: (#[0-9a-f]{6}); \\}`))[1], shell) >= 4.5, `.mk-${k}`);
  // a ruling at the edge of the screen slides along above its rider instead of being cut in two
  const w0 = await read('js/scene/world.js');
  assert.match(w0, /dx = clamp\(clamp\(0, 8 \+ h - sx, view\.vw - 8 - h - sx\), -h, h\);/);
  assert.match(w0, /const pill = \(i\.pill = G\(g\)\);/);
  // for those who do not see a card open: the rider says its card is open, and the card's gist is read out
  const world = await read('js/scene/world.js');
  assert.match(world, /i\.root\.setAttribute\('aria-expanded', 'true'\);/);
  assert.equal((world.match(/setAttribute\('aria-expanded', 'false'\)/g) || []).length, 2, 'closed again on deselect and when another is chosen');
  assert.match(main, /\$\('say'\)\.textContent = lang === 'zh' \?/);
  assert.match(main, /\$\('say'\)\.textContent = '';/);
  // links inside the page glide; an address that names a section opens at that section without a glide from the top
  assert.match(css, /html\.settled \{\s*scroll-behavior: smooth;/);
  assert.ok(!/^html \{[^}]*scroll-behavior: smooth/m.test(css), 'not before the page has loaded');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*html\.settled \{\s*scroll-behavior: auto;/);
  assert.match(main, /addEventListener\('load', settle\)/);
  // a message of two lines breaks near its middle, and never between a count and what it counts
  assert.match(css, /\.toast \{[^}]*text-wrap: balance;/);
  for (const l of ['en', 'zh']) assert.equal(STR[l].evalOn(11, 5, 5).match(/\d /g)?.length, 3, `${l}: each count stays with its word`);
});

test('the first paint: dark at night, and the scripts fetched together', async () => {
  const css = await readFile(new URL('assets/css/main.css', root), 'utf8');
  // a line in the head decides day or night before anything is painted; it must agree with the palette, minute by minute
  const m = html.match(/if \(h >= ([\d.]+) \|\| h < ([\d.]+)\) \(d\.dataset\.phase = 'night'\)/);
  assert.ok(m, 'the line that sets the phase before the first paint');
  assert.ok(html.indexOf(m[0]) < html.indexOf('rel="stylesheet"'), 'it runs before the stylesheet is applied');
  for (let min = 0; min < 1440; min++) {
    const h = Math.floor(min / 60) + (min % 60) / 60;
    assert.equal(h >= +m[1] || h < +m[2], paletteAt(h).phase === 'night', `night or day at ${Math.floor(min / 60)}:${min % 60}`);
  }
  // and the night sky that is ready for it is the night palette
  const night = css.match(/html\[data-phase='night'\] \.scene \{([^}]*)\}/)[1], pal = paletteAt(0);
  for (const k of ['skyA', 'skyB', 'sea1', 'onSky', 'title']) assert.match(night, new RegExp(`--${k}: ${pal[k]};`), k);
  assert.match(html, new RegExp(`\\.content = '${pal.skyA}'`), 'the browser bar takes the same sky');
  // the name waits for its own typeface instead of standing in another and changing shape; ordinary text does not wait
  const faces = [...css.matchAll(/@font-face \{([^}]*)\}/g)].map((x) => x[1]);
  assert.equal(faces.length, 2);
  assert.match(faces[0], /font-family: 'Archivo';[^]*font-display: swap;/);
  assert.match(faces[1], /font-family: 'Archivo Name';[^]*font-display: block;/);
  assert.equal(faces[0].match(/src: [^;]+;/)[0], faces[1].match(/src: [^;]+;/)[0], 'one file under two names');
  assert.match(css, /\.monument \{[^}]*font-family: 'Archivo Name', var\(--sans\);/);
  // every module main.js needs at the start is named in the head, so that none waits for another to be read first
  const seen = new Set(), walk = async (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const src = await readFile(new URL(file, root), 'utf8');
    for (const [, spec] of src.matchAll(/^import [^'"]*from '([^']+)';/gm)) await walk(new URL(spec, new URL(file, 'file:///')).pathname.slice(1));
  };
  await walk('assets/js/main.js');
  seen.delete('assets/js/main.js');
  const named = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)" \/>/g)].map((x) => x[1]);
  assert.deepEqual([...named].sort(), [...seen].sort());
  assert.ok(!named.some((f) => f.includes('starry')), 'the painted version is fetched only when the moon is pressed');
});

test('static English, translations and accessible names stay in sync', () => {
  const decode = (s) => s.replaceAll('&amp;', '&');
  for (const [, key, text] of html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)) {
    assert.equal(decode(text), STR.en[key], key);
  }
  for (const tag of html.match(/<[^>]+ data-i18n-(aria|title)="[^"]+"[^>]*>/g)) {
    for (const [, kind, key] of tag.matchAll(/data-i18n-(aria|title)="([^"]+)"/g)) {
      const attr = kind === 'aria' ? 'aria-label' : 'title';
      const value = tag.match(new RegExp(' ' + attr + '="([^"]+)"'));
      assert.ok(value, attr + ' for ' + key);
      assert.equal(decode(value[1]), STR.en[key], key);
    }
  }
  for (const [, item] of html.matchAll(/<li>([^]*?)<\/li>/g)) {
    assert.equal((item.match(/ data-zh="[^"]+"/g) || []).length, 2, 'each role or award has both translations');
  }
});

test('each publication has a single date and distinct, traceable links', () => {
  const ids = new Set();
  for (const [, item] of html.matchAll(/<li class="pub">([^]*?)<\/li>/g)) {
    assert.equal((item.match(/<time>\d{4}<\/time>/g) || []).length, 1);
    const links = [...item.matchAll(/href="(https:\/\/[^"]+)"[^>]+data-umami-event-publication_id="([^"]+)" data-umami-event-link_type="([^"]+)"/g)];
    assert.ok(links.length);
    const id = links[0][2];
    assert.ok(item.includes('id="' + id + '"'));
    assert.equal(item.split('aria-describedby="' + id + '"').length - 1, links.length);
    assert.ok(!ids.has(id), id);
    ids.add(id);
    const types = new Set();
    for (const [, href, key, type] of links) {
      assert.equal(key, id);
      assert.ok(!types.has(type));
      types.add(type);
      if (type === 'preprint') assert.equal(new URL(href).hostname, 'arxiv.org');
    }
  }
  assert.equal(ids.size, 11);
});

test('profile and share metadata describe the same static page', () => {
  const data = [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)];
  assert.equal(data.length, 1);
  const profile = JSON.parse(data[0][1]);
  assert.equal(profile['@type'], 'Person');
  assert.equal(profile.name, STR.en.title);
  assert.ok(STR.zh.title.includes(profile.alternateName));
  assert.ok(html.includes('rel="canonical" href="' + profile.url + '"'));
  for (const href of profile.sameAs) assert.ok(html.includes('href="' + href + '"'));
  assert.match(html, /<noscript><img src="assets\/og.jpg" width="1200" height="630" alt="[^"]+"/);
  assert.equal((html.match(/property="og:image:alt"/g) || []).length, 1);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
});
