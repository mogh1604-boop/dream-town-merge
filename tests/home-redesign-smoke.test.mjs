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
  assert.match(app, /const allowed = \['home', 'cafe', 'board', 'workshop', 'orders', 'more'\]/);
  assert.match(html, /data-action="cafe"/);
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
  assert.match(worker, /ghazamaza-full-v340/);
  assert.match(worker, /\.\/app\.mjs/);
  assert.match(worker, /\.\/game\.mjs/);
  assert.match(worker, /\.\/online\.mjs/);
});

test('splash content is centered as one group and version stays at the bottom', () => {
  const splash = html.match(/<div id="splash-screen"[\s\S]*?<\/div>\s*<\/div>/)?.[0] || '';
  assert.match(splash, /class="splash-content"/);
  assert.match(splash, /class="splash-art"/);
  assert.match(splash, /class="splash-intro"/);
  assert.match(splash, /id="splash-progress"/);
  assert.match(splash, /id="splash-tip"/);
  assert.match(splash, /class="splash-version"/);
  assert.ok(splash.indexOf('class="splash-content"') < splash.indexOf('class="splash-version"'));
  assert.match(cssForSplash(), /grid-template-rows:minmax\(0,1fr\) auto/);
  assert.match(cssForSplash(), /#splash-screen \.splash-version[\s\S]*grid-row:2/);
});

function cssForSplash() {
  return readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
}

test('orders navigation click calls renderOrders and activates the dedicated page', () => {
  assert.match(app, /case 'orders':\s*(?:if \(currentModal\) closeModal\(\);\s*)?renderOrders\(\);\s*break;/);
  assert.match(app, /function renderOrders\(\)\s*\{\s*renderOrderList\(\);\s*setMainPage\('orders'\);/);
});


test('sort control exists only on the board page and workshop keeps only collection', () => {
  const board = html.match(/<section class="app-page board-page"[\s\S]*?<\/section>\s*<section class="app-page workshop-page"/)?.[0] || '';
  const workshop = html.match(/<section class="app-page workshop-page"[\s\S]*?<\/section>\s*<section class="app-page orders-page"/)?.[0] || '';
  assert.match(board, /data-action="sort-board"/);
  assert.match(board, /id="stamina-count"/);
  assert.doesNotMatch(workshop, /data-action="sort-board"/);
  assert.match(workshop, /data-action="collect-all"/);
});

test('merge assistant offers a batch action only for the chosen exact stage', () => {
  assert.match(app, /data-action="merge-pairs" data-chain="\$\{target\.chain\}" data-level="\$\{nextStep\.level\}"/);
  assert.match(app, /case 'merge-pairs':[\s\S]*تأیید ادغام گروهی/);
  assert.match(app, /case 'confirm-merge-pairs':[\s\S]*mergeAllPairsAtLevel\(state, pending\.chain, pending\.level\)/);
  assert.match(app, /جفت‌های دقیقاً مشابهِ همین زنجیره و همین سطح/);
});

test('settings expose concise real controls and keep reset explicitly dangerous', () => {
  assert.match(app, /function renderSettings\(\)[\s\S]*settings-theme-picker/);
  assert.match(app, /data-setting="autoDelivery"/);
  assert.match(app, /data-action="tutorial-restart"/);
  assert.match(app, /data-action="privacy"/);
  assert.match(app, /settings-danger-group[\s\S]*data-action="reset"/);
  assert.match(app, /case 'reset':[\s\S]*data-action=\"confirm-reset\"/);
  assert.match(app, /case 'confirm-reset':[\s\S]*saveState\(\)/);
  assert.match(app, /case 'reset':[\s\S]*data-action=\"confirm-reset\"/);
  assert.match(app, /case 'confirm-reset':[\s\S]*saveState\(\)/);
  assert.doesNotMatch(app.slice(app.indexOf('function renderSettings()'), app.indexOf('function renderLegalDocument')), /data-action="restore"|data-action="rate"/);
});

test('splash percentage is tied to actual resource milestones, not an elapsed-time fake', () => {
  const boot = app.slice(app.indexOf('function bootGame()'), app.indexOf('bootGame();'));
  assert.match(boot, /splash-screen \.splash-art/);
  assert.match(boot, /Promise\.all\(\[imageReady, audioReady\]\)/);
  assert.doesNotMatch(boot, /bootStartedAt|progressTimer|Math\.pow/);
});
