import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInitialState, normalizeState } from '../game.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('five fixed main navigation destinations are present', () => {
  const actions = [...html.matchAll(/class="nav-item[^\"]*" data-action="([^\"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(actions, ['home', 'board', 'workshop', 'orders', 'more']);
});

test('all five destinations have independent views and route handlers', () => {
  for (const page of ['home', 'board', 'workshop', 'orders', 'more']) {
    assert.match(html, new RegExp(`class="app-page[^\"]*"[^>]*data-page="${page}"`));
  }
  for (const page of ['home', 'board', 'workshop', 'more']) {
    assert.match(app, new RegExp(`case '${page}':[\\s\\S]*setMainPage\\('${page}'\\)`));
  }
  assert.match(app, /function renderOrders\(\)[\s\S]*setMainPage\('orders'\)/);
  assert.match(app, /const allowed = \['home', 'board', 'workshop', 'orders', 'more'\]/);
  assert.match(app, /view\.hidden = !active/);
});

test('daily gift is a separate home card, not part of the greeting banner', () => {
  assert.match(html, /home-daily-card/);
  const bannerStart = html.indexOf('<div class="town-banner">');
  const shortcutsStart = html.indexOf('<div class="home-shortcuts"');
  assert.ok(bannerStart >= 0 && shortcutsStart > bannerStart);
  assert.doesNotMatch(html.slice(bannerStart, shortcutsStart), /هدیه روزانه/);
  assert.match(html, /data-action="daily"/);
});

test('cafe name is a backward-compatible saved field and stays separate from the game title', () => {
  const fresh = createInitialState();
  assert.equal(fresh.cafeName, 'غذامذا');
  const oldSave = { ...fresh, cafeName: undefined, coins: 123456, level: 4 };
  const restored = normalizeState(oldSave);
  assert.equal(restored.cafeName, 'غذامذا');
  assert.equal(restored.coins, 123456);
  assert.deepEqual(restored.board, fresh.board);
  const named = normalizeState({ ...fresh, cafeName: '<کافه نارنج>', level: 5 });
  assert.equal(named.cafeName, 'کافه نارنج');
});

test('service worker cache is versioned and points to the source modules', () => {
  assert.match(worker, /ghazamaza-full-v320/);
  assert.match(worker, /\.\/app\.mjs/);
  assert.match(worker, /\.\/game\.mjs/);
  assert.match(worker, /\.\/online\.mjs/);
});
