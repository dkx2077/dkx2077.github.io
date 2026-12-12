import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { contrast } from '../assets/js/scene/scenery.js';

const css = await readFile(new URL('../assets/css/main.css', import.meta.url), 'utf8');
const [screen, print] = css.split('@media print');
const colors = (sheet, selector) => {
  const start = sheet.indexOf(selector);
  assert.notEqual(start, -1, selector);
  const rules = sheet.slice(start, sheet.indexOf('}', start));
  const palette = {};
  for (const [, key, hex] of rules.matchAll(/--([\w-]+):\s*#([\da-f]{3}|[\da-f]{6});/gi)) {
    palette[key] = '#' + (hex.length === 3 ? hex.replace(/./g, '$&$&') : hex);
  }
  return palette;
};

test('body text and highlighted venues remain readable when printing at night', () => {
  const day = colors(screen, ':root');
  const night = { ...day, ...colors(screen, "html[data-phase='night']") };
  // Print overrides inherit any custom property they omit from the current screen palette.
  const paper = colors(print, "html[data-phase='night']");
  for (const [mode, palette] of Object.entries({ day, night, printDay: { ...day, ...paper }, printNight: { ...night, ...paper } })) {
    for (const key of ['text', 'link', 'muted']) {
      assert.ok(contrast(palette[key], palette.paper) >= 4.5, `${mode} ${key} on paper`);
    }
    assert.ok(contrast(palette.text, palette.mark) >= 4.5, `${mode} venue highlight`);
  }
});
