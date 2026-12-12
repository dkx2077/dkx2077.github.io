import { createWorld, W, depth } from './scene/world.js';
import { baselineSequence, gale, ridgeOpen, sunsetOpen } from './scene/triggers.js';
import { SPECIMENS, remix } from './scene/specimens.js';
import { setupCrossing } from './scene/crossing.js';
import { setupEncounters } from './scene/encounters.js';
import { setupSeasons } from './scene/seasons.js';
import { setupStarlight } from './scene/starlight.js';
import { mod } from './scene/svg.js';
import { STR, applyLang, detectLang } from './i18n.js';
import { sfx } from './scene/audio.js';

const $ = (id) => document.getElementById(id);
const scene = $('top'), card = $('card'), hud = $('hud'), hint = $('hint'), cond = $('conditions');
const narrow = matchMedia('(max-width: 720px) and (min-height: 540px), (max-width: 540px)');
const MARK = { y: '✓', n: '✗', h: '½', q: '?' };

const query = new URLSearchParams(location.search);
const langParam = query.get('lang');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let lang = ['zh', 'en'].includes(langParam) ? langParam : detectLang();
let S = STR[lang];
let current = null;
const baseline = baselineSequence();
let art = null, starry = null, loading = null, leaving = null;
const available = () => !art && !starry && !loading;
const canSeeRidge = () => ridgeOpen(world.scenery.hour, world.state.windT);
const canSeeSunset = () => sunsetOpen(world.scenery.hour, world.state.season);
function tapBaseline(i, point) {
  if (!available() || !baseline.tap(point, performance.now())) return false;
  return requestArt('pixel', [i.sx / world.view.vw, (i.y - i.k * 120 - world.view.top) / world.view.vh]);
}

/* ------------------------------------------------------------------ world */

const world = createWorld(scene, {
  words: () => S,
  onSelect(i) {
    if (i?.def.id !== 'baseline') baseline.reset();
    if (!art && !starry) loading = null;
    showCard(i);
  },
  onHill: () => requestArt('ink', null, canSeeRidge),
  onPaper: () => requestArt('sketch'),
  onInspect: () => requestArt('blueprint'),
  repeatTap: (i, point) => available() && i.def.id === 'baseline' && baseline.follows(point, performance.now()),
  onActivate(i, point) {
    if (!available()) return false;
    if (i.def.id === 'baseline') return tapBaseline(i, point);
    baseline.reset();
    const wave = i.def.id === 'ood' && gale(world.state.windT);
    if (!wave && i.def.id !== 'legacy') return false;
    world.trick(i);
    return requestArt(wave ? 'ukiyo' : 'silent');
  },
  onTrick(i) {
    if (i.def.id === 'merge') sfx.honk();
    else if (i.def.id === 'crossing') sfx.beep();
    else if (!i.def.noBell) sfx.bell(0, 0.85 + Math.random() * 0.4);
    else sfx.pop();
  },
  onFed(n) {
    sfx.gulp();
    if (S.fed[n]) announce(S.fed[n]);
  },
  onThrow() {
    baseline.reset();
    sfx.toss();
    dropHint();
  },
  onPan() {
    baseline.reset();
    loading = null;
    dropHint();
  },
  onRing: () => sfx.bell(0, 0.8 + Math.random() * 0.5),
});
world.state.lang = lang;
const preview = query.get('season');
const setSeason = setupSeasons(world, preview);
const season = $('c-season');
season.value = preview === world.state.season || preview === 'newyear' ? world.state.season : '';
season.addEventListener('change', () => {
  setSeason(season.value);
  const url = new URL(location.href);
  if (season.value) url.searchParams.set('season', season.value);
  else url.searchParams.delete('season');
  history.replaceState(history.state, '', url);
});

const roster = [];
const enroll = (def) => {
  def.no = roster.push(def);
  return world.add(def);
};
SPECIMENS.forEach(enroll);
const crossing = setupCrossing(world, {
  onState(s) {
    if (s === 'wait') announce(S.crossWait), sfx.beep(), sfx.beep(0.18);
    else if (s === 'walk') announce(S.crossGo);
    else if (s === 'busy') toast(S.crossBusy);
  },
});
enroll(crossing.def);
setupEncounters(world);
setupStarlight(world);
let highest = roster.length;

world.cam.x = 640;

/* ------------------------------------------------------------------ clock */

const themeMeta = document.querySelector('meta[name="theme-color"]');
const clockHour = () => {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
};
function setHour(h) {
  const pal = world.setTime(h);
  document.documentElement.dataset.phase = pal.phase;
  themeMeta?.setAttribute('content', pal.skyA);
  $('c-time').value = h;
  const min = Math.round(h * 60) % 1440; // whole minutes first: 12.995 hours is 13:00, not 12:60
  $('c-time-out').textContent = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  $('c-time').setAttribute('aria-valuetext', $('c-time-out').textContent);
}
const hour = query.get('hour')?.trim();
let followClock = !hour || !Number.isFinite(+hour);
setHour(followClock ? clockHour() : mod(+hour, 24));
document.addEventListener('visibilitychange', () => {
  if (followClock && !document.hidden) setHour(clockHour());
});
setInterval(() => followClock && !document.hidden && setHour(clockHour()), 60000);
$('c-time').addEventListener('input', (e) => {
  followClock = false;
  setHour(+e.target.value);
});
$('c-now').addEventListener('click', () => {
  followClock = true;
  setHour(clockHour());
});

// the wind has a strength and a direction; which riders it helps depends on which way they are going
function windWord(v) {
  const a = Math.abs(v);
  return a < 0.15 ? S.windCalm : S.windTo(gale(v) ? S.windGale : a < 0.9 ? S.windBreeze : S.windStrong, v > 0);
}
$('c-wind').addEventListener('input', (e) => {
  world.setWind(+e.target.value);
  updateWindLabel();
});

/* -------------------------------------------------------------- overlays */

function updateWindLabel() {
  const v = world.state.windT;
  const value = windWord(v) + ' · ' + (v > 0 ? '+' : '') + v;
  $('c-wind-out').textContent = value;
  $('c-wind').setAttribute('aria-valuetext', value);
}

let toastTimer = 0;
function clearToast() {
  clearTimeout(toastTimer);
  $('toast').classList.remove('is-on');
  scene.classList.remove('has-toast');
}
function announce(text) {
  $('say').textContent = text;
}
function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('is-on');
  scene.classList.add('has-toast'); // on a phone it stands where the introduction is, and the introduction steps aside (main.css)
  clearTimeout(toastTimer);
  toastTimer = setTimeout(clearToast, 2200);
}

let hintGone = false;
function dropHint() {
  if (hintGone) return;
  hintGone = true;
  hint.classList.add('is-gone');
}
setTimeout(dropHint, 8000);
hud.addEventListener('click', dropHint); // whoever has found the controls no longer needs it

function measureHud() {
  const open = !card.hidden, w = scene.clientWidth, h = scene.clientHeight;
  const px = hud.offsetHeight + 10;
  scene.style.setProperty('--hud', hud.offsetHeight + 'px');
  world.setHud(px);
  if (!open) world.setFree(null);
  else if (narrow.matches) world.setFree({ l: 0, r: w, t: 64, b: card.offsetTop - 8 });
  else world.setFree({ l: card.offsetLeft + card.offsetWidth + 10, r: w, t: 84, b: h - px });
}
const resize = new ResizeObserver(measureHud);
for (const element of [scene, hud, card]) resize.observe(element);
narrow.addEventListener('change', measureHud);

// One line of the card's marking. It carries the check as a sentence and as one word: a short phone shows the word.
const li = (mark, text, short, why) => {
  const n = document.createElement('li');
  const m = document.createElement('span');
  m.className = 'mk mk-' + mark;
  m.textContent = MARK[mark];
  m.setAttribute('aria-hidden', 'true');
  const t = document.createElement('span');
  for (const [cls, words] of [['long', text], ['short', short]]) {
    const w = document.createElement('span');
    w.className = cls;
    w.textContent = words;
    t.appendChild(w);
  }
  const sr = document.createElement('span');
  sr.className = 'sr';
  sr.textContent = ': ' + { y: S.pass, n: S.fail, h: '½', q: '?' }[mark];
  t.appendChild(sr);
  n.append(m, t);
  if (why) {
    const w = document.createElement('span');
    w.className = 'why';
    w.textContent = why;
    n.appendChild(w);
  }
  return n;
};

function showCard(i) {
  const previous = current;
  current = i;
  if (!i) {
    if (card.contains(document.activeElement)) {
      const trigger = previous?.root;
      (trigger?.isConnected ? trigger : world.svg).focus({ preventScroll: true });
    }
    card.hidden = true;
    scene.classList.remove('has-card', 'tight-card');
    $('say').textContent = '';
    measureHud();
    return;
  }
  const d = i.def;
  // Announce the new card even when focus stays on the scene.
  $('say').textContent = lang === 'zh' ? d.name.zh + '。' + d.note.zh : d.name.en + '. ' + d.note.en;
  if (world.state.evalOn) $('say').textContent += ' ' + d.verdict.text[lang];
  $('card-no').textContent = S.no(d.no);
  $('card-name').textContent = d.name[lang];
  $('card-prompt').textContent = d.prompt[lang];
  $('card-note').textContent = d.note[lang];
  const rows = [S.rowPelican, S.rowBicycle, S.rowRiding], short = [S.thPel, S.thBike, S.thRide];
  const firstOdd = d.checks.findIndex((c) => c !== 'y');
  $('card-checks').replaceChildren(...d.checks.map((c, n) => li(c, rows[n], short[n], n === firstOdd && d.why ? d.why[lang] : null)));
  const v = $('card-verdict');
  v.textContent = d.verdict.text[lang];
  v.className = 'card-verdict ' + (d.verdict.pass === true ? 'is-pass' : d.verdict.pass === false ? 'is-fail' : 'is-na');
  $('card-eval').hidden = !world.state.evalOn;
  $('card-trick').textContent = world.state.paused ? S.tPlay : d.trick[lang];
  const a = $('card-link');
  a.hidden = !d.link;
  if (d.link) {
    a.href = '#' + d.link;
    a.textContent = d.linkLabel[lang];
  }
  card.hidden = false;
  scene.classList.add('has-card');
  // On a phone the card lies under the rider it describes. If it would take more than three fifths of the screen it
  // folds its three checks into one line (main.css, .tight-card), which leaves the rider fifty pixels more.
  scene.classList.remove('tight-card');
  if (narrow.matches && card.offsetHeight > scene.clientHeight * 0.6) scene.classList.add('tight-card');
  cond.hidden = true;
  $('t-cond').setAttribute('aria-expanded', 'false');
  dropHint();
  measureHud();
  if (i !== previous) {
    card.scrollTop = 0;
    if (document.activeElement === i.root && i.root.matches(':focus-visible')) $('card-name').focus({ preventScroll: true });
  }
}
$('card-close').addEventListener('click', () => world.deselect());
$('card-trick').addEventListener('click', () => {
  if (!current) return;
  if (current.def.id === 'baseline' && tapBaseline(current)) return;
  if (world.state.paused) setPaused(false);
  else world.trick(current);
});
$('card-link').addEventListener('click', () => setTimeout(() => world.deselect(), 50));
$('card-copy').addEventListener('click', () => {
  if (!current) return;
  const d = current.def;
  const clone = current.inner.cloneNode(true);
  // Keep text and lights self-contained. The headlight beam uses a page-level gradient.
  const parts = current.inner.querySelectorAll('text, .lights');
  clone.querySelectorAll('text, .lights').forEach((node, i) => {
    const style = getComputedStyle(parts[i]);
    node.setAttribute('opacity', style.opacity);
    if (node.localName === 'text') {
      node.setAttribute('fill', style.fill);
      node.style.font = style.fontWeight + ' ' + style.fontSize + ' system-ui, sans-serif';
    }
  });
  clone.querySelectorAll('.hit, .shadow, .beam').forEach((node) => node.remove());
  // The current pose can extend past the hit area. Measure the cleaned drawing in SVG units.
  clone.removeAttribute('id');
  clone.setAttribute('visibility', 'hidden');
  let box;
  try {
    current.inner.ownerSVGElement.append(clone);
    box = clone.getBBox({ stroke: true });
  } catch {
    box = current.inner.getBBox();
  } finally {
    clone.remove();
  }
  const pad = 18; // includes room for outlines in browsers that ignore the stroke option
  const x = Math.floor(box.x) - pad, y = Math.floor(box.y) - pad;
  const w = Math.ceil(box.x + box.width) + pad - x, h = Math.ceil(box.y + box.height) + pad - y;
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * 2}" height="${h * 2}">` +
    `<title>${esc(d.prompt[lang])}</title>${clone.innerHTML}</svg>`;
  try {
    navigator.clipboard.writeText(svg).then(() => toast(S.copied), () => toast(S.copyFail));
  } catch {
    toast(S.copyFail);
  }
});

/* ------------------------------------------------------------------ tools */

function generate() {
  const n = ++highest;
  const def = remix((Math.random() * 2 ** 32) >>> 0, n);
  def.no = n;
  const from = world.heading(def) || Math.sign(def.v) || 1;
  // Even with motion disabled or a headwind, the new rider should be visible immediately.
  world.deselect();
  const x = world.cam.x - from * world.view.vw * 0.29 / depth(def.y);
  const inst = world.add(def, { x: mod(x, W) });
  generated.push(inst);
  if (generated.length > 10) world.remove(generated.shift());
  sfx.pop();
  announce(S.generated(n));
  dropHint();
}
const generated = [];
$('generate').addEventListener('click', generate);

function ring() {
  announce(S.bells(world.ringAll()));
}
$('t-bell').addEventListener('click', ring);

function toggleEval() {
  const b = $('t-eval'), on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  world.setEval(on);
  if (current) showCard(current);
  const tally = { true: 0, false: 0, null: 0 };
  for (const i of world.instances) tally[i.def.verdict.pass]++;
  announce(on ? S.evalOn(tally.true, tally.false, tally.null) : S.evalOff);
}
$('t-eval').addEventListener('click', toggleEval);

$('t-cond').addEventListener('click', (e) => {
  const open = cond.hidden;
  cond.hidden = !open;
  e.currentTarget.setAttribute('aria-expanded', open);
  if (open) $('c-time').focus({ preventScroll: true });
});
function closeConditionsOutside(e) {
  if (!cond.hidden && !e.target.closest('#conditions, #t-cond')) {
    cond.hidden = true;
    $('t-cond').setAttribute('aria-expanded', 'false');
  }
}
document.addEventListener('pointerdown', closeConditionsOutside);
document.addEventListener('focusin', closeConditionsOutside);
cond.addEventListener('submit', (e) => e.preventDefault());

$('t-sound').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  sfx.enable(on);
  e.currentTarget.setAttribute('aria-pressed', sfx.on);
  if (sfx.on) sfx.bell();
  if (on && !sfx.on) toast(S.soundUnavailable);
  else announce(sfx.on ? S.soundOn : S.soundOff);
});

function setPaused(p) {
  const b = $('t-pause');
  b.setAttribute('aria-pressed', p);
  b.setAttribute('aria-label', p ? S.tPlay : S.tPause);
  b.title = p ? S.tPlay : S.tPause;
  world.setPaused(p);
  if (current) $('card-trick').textContent = p ? S.tPlay : current.def.trick[lang];
}
$('t-pause').addEventListener('click', () => setPaused(!world.state.paused));

// Listening on the way down, so that one press of Escape closes one thing: the panel, then the card, then the painting.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (e.repeat) return;
    world.cancelGesture();
    baseline.reset();
    loading = null;
    if (!cond.hidden) (cond.hidden = true), $('t-cond').setAttribute('aria-expanded', 'false'), $('t-cond').focus();
    else if (world.selected) world.deselect();
    else if (art) closeArt();
    else if (starry) closeStarry();
    return;
  }
  if (e.defaultPrevented || e.repeat || e.isComposing || e.metaKey || e.ctrlKey || e.altKey ||
      e.target.isContentEditable || e.target.closest('input, textarea, select, a, button:not(#starry-exit, #moon, #ink, #citypop)')) return;
  if (scene.getBoundingClientRect().bottom < 120) return;
  const k = e.key.toLowerCase();
  if (k === 'b') ring();
  else if (k === 'e') toggleEval();
  else if (k === 'g') generate();
}, true);

/* -------------------------------------------------------------- paintings */
const moonBtn = $('moon'), exitBtn = $('starry-exit');
// Only the trigger is on the initial path. A late import cannot reopen a closed picture.
const editions = new Map([
  ['ukiyo', () => import('./art/ukiyo.js')],
  ['blueprint', () => import('./art/blueprint.js')],
  ['sketch', () => import('./art/sketch.js')],
  ['pixel', () => import('./art/pixel.js')],
  ['citypop', () => import('./art/citypop.js')],
  ['silent', () => import('./art/silent.js')],
  ['ink', () => import('./art/ink.js')],
]);
function requestArt(name, origin, eligible) {
  if (!available() || (eligible && !eligible())) return false;
  const request = loading = { name, eligible };
  baseline.reset();
  openArt(request, origin);
  return true;
}
function finishExit() {
  leaving?.dispose();
  leaving = null;
}
async function openArt(request, origin) {
  const { name, eligible } = request;
  const load = editions.get(name);
  try {
    const module = await load();
    if (loading !== request || (eligible && !eligible())) return;
    finishExit();
    // Closing a card changes the camera. In still mode snap both views to that
    // framing before the first painted frame, so no stale, zoomed frame flashes.
    if (world.selected) {
      world.deselect();
      if (world.still) world.renderOnce();
    }
    art = module.enter(scene, world, origin);
    sfx.edition = name;
    cond.hidden = true;
    $('t-cond').setAttribute('aria-expanded', 'false');
    clearToast();
    dropHint();
    exitBtn.hidden = false;
    exitBtn.focus({ preventScroll: true });
    world.requestFrame();
  } catch (error) {
    console.warn('Scene', error);
    if (loading === request) toast(S.artFail);
  } finally {
    if (loading === request) loading = null;
  }
}
function closeArt() {
  loading = null;
  if (!art) return;
  art.exit();
  sfx.edition = null;
  art = null;
  if (document.activeElement === exitBtn) world.svg.focus({ preventScroll: true });
  exitBtn.hidden = true;
  world.requestFrame();
}
Object.defineProperty(world, 'art', { get: () => art?.id ?? null });

let moonKey = '';
// A transparent keyboard target follows the exact scene coordinates.
function artTarget(name, location, eligible, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'moon-btn';
  button.id = name;
  button.hidden = true;
  moonBtn.before(button);
  world.bindSkyButton(button, () => requestArt(name, null, eligible));
  let key = '';
  world.tick(() => {
    const m = location(), v = world.view;
    const x = m.x * v.s, y = (m.y - v.top) * v.s;
    const show = m.up && !art && !starry && x > 0 && x < v.w && y > v.roof && y < v.h;
    if (button.hidden === show) button.hidden = !show;
    if (!show) return;
    const d = Math.max(46, 2 * m.r * v.s);
    const next = [x, y, d, lang].join();
    if (next === key) return;
    key = next;
    button.setAttribute('aria-label', label[lang]);
    button.style.transform = `translate(${x - d / 2}px, ${y - d / 2}px)`;
    button.style.width = button.style.height = d + 'px';
  });
}
artTarget('citypop', world.scenery.sunsetAt, canSeeSunset, { en: 'Summer sunset', zh: '夏日落日' });
artTarget('ink', world.scenery.ridgeAt, canSeeRidge, { en: 'Misty ridge', zh: '晨雾中的山峰' });
const moonPx = () => {
  const m = world.scenery.moonAt(), v = world.view;
  return [m.x * v.s, (m.y - v.top) * v.s];
};
function syncMoon() {
  moonBtn.setAttribute('aria-pressed', !!starry);
  moonBtn.setAttribute('aria-label', starry ? S.moonBack : S.moonLabel);
}
world.tick(() => {
  const m = world.scenery.moonAt();
  if (loading?.eligible && !loading.eligible()) loading = null;
  if (starry && !m.up) closeStarry(); // the painting lasts as long as the moon does
  const show = m.up && !art;
  if (moonBtn.hidden === show) moonBtn.hidden = !show;
  if (!m.up) return;
  const [x, y] = moonPx(), d = Math.max(48, m.r * 2 * world.view.s);
  const key = `translate(${Math.round(x - d / 2)}px, ${Math.round(y - d / 2)}px)`;
  if (key !== moonKey || moonBtn.style.width !== Math.round(d) + 'px') {
    moonKey = key;
    moonBtn.style.transform = key;
    moonBtn.style.width = moonBtn.style.height = Math.round(d) + 'px';
  }
});
// the moon leans in under a pointer, or under keyboard focus
for (const [ev, on] of [['pointerenter', true], ['pointerleave', false], ['focus', null], ['blur', false]])
  moonBtn.addEventListener(ev, () => scene.classList.toggle('moon-hot', on ?? moonBtn.matches(':focus-visible')));

async function openStarry() {
  if (!available() || !world.scenery.moonAt().up) return;
  const request = loading = { name: 'starry', eligible: () => world.scenery.moonAt().up };
  baseline.reset();
  try {
    const { enterStarry } = await import('./starry/starry.js');
    if (loading !== request || !request.eligible()) return;
    finishExit();
    starry = enterStarry({ scene, world, origin: moonPx() });
    scene.classList.add('is-starry');
    exitBtn.hidden = false;
    syncMoon();
    dropHint();
    toast(S.starryOn);
  } catch (error) {
    console.warn('Starry Night', error);
    if (loading === request) toast(S.starryFail);
  } finally {
    if (loading === request) loading = null;
  }
}
function closeStarry() {
  if (!starry) return;
  clearToast();
  leaving = starry;
  starry.exit(moonPx(), () => { leaving = null; });
  starry = null;
  scene.classList.remove('is-starry');
  if (document.activeElement === exitBtn && !moonBtn.hidden) moonBtn.focus({ preventScroll: true });
  exitBtn.hidden = true;
  syncMoon();
}
world.bindSkyButton(moonBtn, () => (starry ? closeStarry() : openStarry()));
exitBtn.addEventListener('click', () => art ? closeArt() : closeStarry());

/* ------------------------------------------------------------------ table */

function renderTable() {
  const body = document.querySelector('#results tbody');
  const cell = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  body.replaceChildren(
    ...roster.map((d) => {
      const tr = document.createElement('tr');
      const sub = cell('td');
      sub.append(cell('span', 'sub-name', d.name[lang]), cell('span', 'sub-prompt', d.prompt[lang]));
      const marks = d.checks.map((c) => {
        const td = cell('td');
        const m = cell('span', 'mk mk-' + c, MARK[c]);
        m.setAttribute('aria-label', { y: S.pass, n: S.fail, h: '½', q: '?' }[c]);
        m.setAttribute('role', 'img');
        td.appendChild(m);
        return td;
      });
      const act = cell('td');
      const b = cell('button', 'show', S.show);
      b.type = 'button';
      b.setAttribute('aria-label', `${S.show}: ${d.name[lang]}`);
      b.addEventListener('click', () => {
        scene.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        const i = world.find(d.id);
        if (i) world.select(i, { trick: false });
      });
      act.appendChild(b);
      tr.append(cell('td', null, String(d.no).padStart(2, '0')), sub, ...marks, cell('td', null, d.verdict.text[lang]), act);
      return tr;
    }),
  );
}

/* --------------------------------------------------------------- language */

function setLang(l) {
  lang = l;
  S = applyLang(l);
  world.setLang(l);
  const b = $('lang');
  b.textContent = S.langButton;
  b.setAttribute('aria-label', S.langAria);
  b.lang = l === 'zh' ? 'en' : 'zh';
  updateWindLabel();
  clearToast();
  clearEmailStatus();
  setPaused(world.state.paused);
  if (!$('appendix').hidden) renderTable();
  if (current) showCard(current);
  syncMoon();
}
$('lang').addEventListener('click', () => {
  setLang(lang === 'zh' ? 'en' : 'zh');
  try {
    localStorage.setItem('lang', lang);
  } catch {}
  if (query.has('lang')) {
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);
  }
});

const copyEmail = $('copy-email');
let emailTimer;
function clearEmailStatus() {
  clearTimeout(emailTimer);
  copyEmail.textContent = S.copyEmail;
  $('email-status').textContent = '';
}
copyEmail.hidden = !navigator.clipboard?.writeText;
copyEmail.addEventListener('click', async () => {
  clearEmailStatus();
  try {
    await navigator.clipboard.writeText(document.querySelector('.mail a').textContent);
    copyEmail.textContent = S.emailCopied;
  } catch {
    copyEmail.textContent = S.copyFail;
  }
  $('email-status').textContent = copyEmail.textContent;
  emailTimer = setTimeout(clearEmailStatus, 2200);
});
setLang(lang);

/* ------------------------------------------------------------------ start */

if (reducedMotion.matches || query.has('paused')) setPaused(true);
reducedMotion.addEventListener('change', (e) => {
  if (e.matches) setPaused(true);
});
world.svg.setAttribute('tabindex', '0');
document.documentElement.classList.add('js');
measureHud();
world.start();
// Optional links to individual vignettes leave the normal landing view unchanged.
if (query.has('eval')) toggleEval();
const featured = world.find(query.get('rider'));
if (featured) {
  world.cam.x = featured.x;
  world.select(featured);
  world.renderOnce();
}
// Links inside the page glide (main.css, html.settled). The browser's own first jump, to a section named in the
// address, should not: the class arrives after that jump has been made.
const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('settled')));
if (document.readyState === 'complete') settle();
else addEventListener('load', settle);
if (query.get('wind') && Number.isFinite(+query.get('wind'))) {
  $('c-wind').value = query.get('wind');
  world.setWind(+$('c-wind').value);
  updateWindLabel();
}
if (editions.has(query.get('art'))) requestArt(query.get('art'));
else if (query.has('starry')) requestAnimationFrame(() => requestAnimationFrame(openStarry)); // for testing: opens the painted version once the moon is up
window.pelicans = world; // for the curious: open the console
Object.defineProperty(world, 'starry', { get: () => starry });
