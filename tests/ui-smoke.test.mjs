import test from 'node:test';
import assert from 'node:assert/strict';

class FakeElement {
  constructor(selector) {
    this.selector = selector;
    this.dataset = {};
    this.style = {};
    this.className = '';
    this.textContent = '';
    this.innerHTML = '';
    this.hidden = false;
    this.value = '';
    this.checked = false;
    this.classList = {
      add: () => {},
      remove: () => {},
      toggle: () => {},
    };
  }
  setPointerCapture() {}
  closest(selector) { return this.matches?.[selector] || null; }
  remove() { this.removed = true; }
}

const ids = [
  'board','board-occupancy','board-selected-actions','bronze-keys','coins','collection-display',
  'event-mini','gems','generators','glass-keys','level','order-dot','overlay-root','region-build-panel',
  'region-caption','region-progress-bar','region-progress-count','region-progress-label','region-scene-emoji',
  'silver-keys','splash-screen','stamina-count','toast-root','tutorial-resume',
];
const nodes = new Map(ids.map((id) => [`#${id}`, new FakeElement(`#${id}`)]));
nodes.set('.town-banner', new FakeElement('.town-banner'));
const nav = Array.from({ length: 6 }, (_, i) => new FakeElement(`.nav-item-${i}`));
const listeners = new Map();
const store = new Map();

globalThis.document = {
  hidden: false,
  querySelector(selector) { return nodes.get(selector) || null; },
  querySelectorAll(selector) { return selector === '.nav-item' ? nav : []; },
  addEventListener(type, callback) {
    if (!listeners.has(type)) listeners.set(type, []);
    listeners.get(type).push(callback);
  },
};
globalThis.window = {
  addEventListener() {},
  AudioContext: undefined,
  webkitAudioContext: undefined,
};
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
globalThis.localStorage = {
  getItem(key) { return store.has(key) ? store.get(key) : null; },
  setItem(key, value) { store.set(key, String(value)); },
  removeItem(key) { store.delete(key); },
};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis.confirm = () => false;

await import('../app.mjs');

function clickAction(action, dataset = {}) {
  const target = new FakeElement('action-target');
  target.dataset = { action, ...dataset };
  target.matches = { '[data-action]': target };
  const event = { target, preventDefault() {} };
  for (const listener of listeners.get('click') || []) listener(event);
}

function clickCell(index) {
  const target = new FakeElement('board-cell');
  target.dataset = { index: String(index) };
  target.matches = { '.board-cell': target };
  const event = { target, preventDefault() {} };
  for (const listener of listeners.get('click') || []) listener(event);
}

test('UI renders the board and all principal screens without missing selectors or runtime errors', () => {
  assert.match(nodes.get('#board').innerHTML, /board-cell/);
  assert.match(nodes.get('#generators').innerHTML, /generator-card/);
  for (const [action, expected] of [
    ['orders','تابلوی سفارش‌ها'], ['regions','نقشه مناطق'], ['shop','فروشگاه شهرک'],
    ['warehouse','انبار'], ['settings','تنظیمات'], ['help','راهنمای بازی'],
    ['profile','پروفایل بازیکن'], ['chests','صندوقچه‌ها'], ['daily','هدیه روزانه'],
    ['market','مغازه کوچک'], ['season','گذر فصل'], ['achievements','دستاوردها'],
  ]) {
    clickAction(action);
    assert.ok(nodes.get('#overlay-root').innerHTML.includes(expected), `screen ${action} should render`);
  }
  clickAction('event');
  assert.match(nodes.get('#toast-root').innerHTML, /رویداد فصلی/);
});

test('touch-style board selection and merge persist the resulting game state', () => {
  const before = JSON.parse(store.get('dreamtown-merge-save-v2'));
  const pair = [];
  before.board.forEach((item, index) => {
    if (item?.chain === 'wood' && item.level === 1) pair.push(index);
  });
  assert.ok(pair.length >= 2);
  clickCell(pair[0]);
  clickCell(pair[1]);
  const after = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(after.merges, before.merges + 1);
  assert.ok(after.board.some((item) => item?.chain === 'wood' && item.level === 2));
});

test('two-finger board gesture applies bounded zoom and pan', () => {
  const viewport = new FakeElement('board-viewport');
  const cellA = new FakeElement('board-cell-a');
  const cellB = new FakeElement('board-cell-b');
  const targetA = new FakeElement('target-a');
  targetA.matches = { '.board-viewport': viewport, '.board-cell': cellA };
  const targetB = new FakeElement('target-b');
  targetB.matches = { '.board-viewport': viewport, '.board-cell': cellB };
  const fire = (type, target, pointerId, x, y) => {
    const event = { target, pointerId, clientX: x, clientY: y };
    for (const listener of listeners.get(type) || []) listener(event);
  };
  fire('pointerdown', targetA, 1, 100, 150);
  fire('pointerdown', targetB, 2, 200, 150);
  fire('pointermove', targetA, 1, 70, 145);
  fire('pointermove', targetB, 2, 230, 155);
  assert.match(nodes.get('#board').style.transform, /scale\(1\.55\)/);
  fire('pointerup', targetA, 1, 70, 145);
  fire('pointerup', targetB, 2, 230, 155);
});

test('original art appears in board, region and resident order cards', () => {
  assert.match(nodes.get('#board').innerHTML, /item-atlas/);
  clickAction('orders');
  assert.match(nodes.get('#overlay-root').innerHTML, /assets\/npcs\//);
  clickAction('regions');
  assert.match(nodes.get('#overlay-root').innerHTML, /assets\/regions\/bazaar\.svg/);
});

test('store tabs expose six demo tiers and sandbox purchases update local balances', () => {
  clickAction('shop', { tab: 'gems' });
  assert.match(nodes.get('#overlay-root').innerHTML, /پرفروش‌ترین/);
  assert.match(nodes.get('#overlay-root').innerHTML, /بهترین ارزش/);
  const before = JSON.parse(store.get('dreamtown-merge-save-v2'));
  clickAction('shop-test-grant', { pack: 'gem-0' });
  const after = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(after.gems, before.gems + 40);
  clickAction('shop', { tab: 'keys' });
  const keyBefore = JSON.parse(store.get('dreamtown-merge-save-v2'));
  clickAction('shop-test-grant', { pack: 'key-0' });
  const keyAfter = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(keyAfter.keys.glass, keyBefore.keys.glass + 1);
  clickAction('shop', { tab: 'pass' });
  clickAction('shop-test-grant', { pack: 'pass' });
  const passState = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(passState.season.premium, true);
});

test('dark theme can be selected and tutorial can be relaunched from settings', () => {
  clickAction('settings');
  assert.match(nodes.get('#overlay-root').innerHTML, /رنگ‌بندی روشن یا تاریک/);
  assert.match(nodes.get('#overlay-root').innerHTML, /اجرای دوباره آموزش بازی/);
  clickAction('set-theme', { theme: 'dark' });
  const themed = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(themed.settings.theme, 'dark');
  clickAction('tutorial-restart');
  assert.match(nodes.get('#overlay-root').innerHTML, /راهنمای قدم‌به‌قدم/);
  assert.match(nodes.get('#overlay-root').innerHTML, /من نرگس هستم/);
});

test('tutorial has a persistent resume entry and backdrop does not dismiss it', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  assert.match(source, /currentModal !== 'tutorial'/);
  assert.match(source, /tutorial-resume/);
  assert.match(source, /case 'tutorial-resume'/);
});

test('mobile scrolling and Persian UI badges have explicit readability safeguards', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /overflow-y:auto/);
  assert.match(css, /-webkit-overflow-scrolling:touch/);
  assert.match(css, /\.level-mark[^}]*z-index:8/s);
  assert.match(css, /generator-card[^}]*overflow:hidden/s);
});


test('mission panel gives a live order target and item-by-item progress', () => {
  clickAction('mission');
  const panel = nodes.get('#overlay-root').innerHTML;
  assert.match(panel, /ماموریت من/);
  assert.match(panel, /مأموریت جاری/);
  assert.match(panel, /برای پیشرفت/);
  assert.match(panel, /از/);
});

test('helper stamina explains its use, capacity and regeneration', () => {
  clickAction('stamina-help');
  const panel = nodes.get('#overlay-root').innerHTML;
  assert.match(panel, /توان کمکی چیست/);
  assert.match(panel, /۵ واحد/);
  assert.match(panel, /۱ واحد در هر ۵ دقیقه/);
  assert.match(panel, /ادغام دستی/);
});

test('tutorial can be paused without losing the current step and resumed from bottom navigation', () => {
  clickAction('tutorial-restart');
  const current = JSON.parse(store.get('dreamtown-merge-save-v2')).tutorial.step;
  clickAction('tutorial-pause');
  assert.equal(nodes.get('#tutorial-resume').hidden, false);
  assert.equal(JSON.parse(store.get('dreamtown-merge-save-v2')).tutorial.step, current);
  assert.equal(JSON.parse(store.get('dreamtown-merge-save-v2')).tutorial.paused, true);
  clickAction('tutorial-resume');
  assert.equal(nodes.get('#tutorial-resume').hidden, true);
  assert.match(nodes.get('#overlay-root').innerHTML, /آموزش شهرک/);
});


test('Noto Kufi Arabic typography is bundled and cached for offline Android play', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(css, /Noto Kufi Game/);
  assert.match(css, /NotoKufiArabic-800\.ttf/);
  assert.match(sw, /NotoKufiArabic-400\.ttf/);
  assert.ok(existsSync(new URL('../assets/fonts/NotoKufiArabic-400.ttf', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/fonts/NotoKufiArabic-700.ttf', import.meta.url)));
  assert.ok(existsSync(new URL('../assets/fonts/NotoKufiArabic-800.ttf', import.meta.url)));
});

test('bottom navigation includes mission and tutorial continuation entry', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(html, /data-action="mission"/);
  assert.match(html, /data-action="tutorial-resume"/);
  assert.match(css, /grid-template-columns: repeat\(6, minmax\(0,1fr\)\)/);
});


test('paused tutorial state survives save normalization for the next app launch', async () => {
  const { normalizeState, createInitialState } = await import('../game.mjs');
  const saved = createInitialState();
  saved.tutorial = { completed: false, step: 3, paused: true };
  const restored = normalizeState(saved);
  assert.deepEqual(restored.tutorial, { completed: false, step: 3, paused: true });
});


test('tutorial coach hint no longer overlays the target and HUD stays sticky', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.topbar\s*\{[^}]*position:\s*sticky/s);
  assert.match(css, /#overlay-root\[data-tutorial-open="true"\]::before\s*\{[^}]*display:\s*none/s);
  assert.match(css, /\.tutorial-focus[^}]*outline:\s*3px solid/s);
});

test('touching a board item immediately announces its Persian name and level', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  assert.match(source, /toast\(`\$\{info\.name\} · سطح \$\{formatFa\(clicked\.level\)\}`\)/);
});
