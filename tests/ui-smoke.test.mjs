import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));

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
  setAttribute(name, value) { this.attributes ||= {}; this.attributes[name] = String(value); }
}

const ids = [
  'board','board-occupancy','board-selected-actions','bronze-keys','coins','collection-display',
  'event-mini','gems','generators','glass-keys','level','order-dot','overlay-root','region-build-panel',
  'region-caption','region-progress-bar','region-progress-count','region-progress-label','region-scene-emoji',
  'silver-keys','splash-screen','splash-version','stamina-count','toast-root',
  'page-cafe','cafe-room-name','cafe-room-placed','cafe-inventory-count','cafe-rating-title','cafe-rating-score','cafe-decoration-score',
  'cafe-scene','cafe-scene-objects','cafe-scene-empty','cafe-room-grid','cafe-edit-button','cafe-layout-hint','cafe-store-panel','cafe-inventory-panel',
  'home-cafe-item-count','home-cafe-rating','home-cafe-summary',
  'merge-assistant-toggle','merge-assistant-panel','merge-assistant-badge','merge-target-search',
  'merge-target-select','merge-assistant-result','orders-list','orders-summary','page-orders',
];
const nodes = new Map(ids.map((id) => [`#${id}`, new FakeElement(`#${id}`)]));
nodes.set('.town-banner', new FakeElement('.town-banner'));
const pages = ['home', 'cafe', 'board', 'workshop', 'orders', 'more'].map((page) => {
  const node = ['orders', 'cafe'].includes(page) ? nodes.get(`#page-${page}`) : new FakeElement(`#page-${page}`);
  node.dataset.page = page;
  return node;
});
const nav = ['home', 'board', 'workshop', 'orders', 'more'].map((action) => {
  const node = new FakeElement(`.nav-item-${action}`);
  node.dataset.action = action;
  return node;
});
const listeners = new Map();
const store = new Map();

globalThis.document = {
  hidden: false,
  documentElement: { scrollTop: 0 },
  querySelector(selector) { return nodes.get(selector) || null; },
  querySelectorAll(selector) {
    if (selector === '.nav-item') return nav;
    if (selector === '.app-page') return pages;
    return [];
  },
  addEventListener(type, callback) {
    if (!listeners.has(type)) listeners.set(type, []);
    listeners.get(type).push(callback);
  },
};
globalThis.window = {
  scrollY: 0,
  scrollTo() {},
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

const { createInitialState } = await import('../game.mjs');
const seeded = createInitialState(1_800_000_000_000);
seeded.playerName = 'بازیکن';
store.set('dreamtown-merge-save-v2', JSON.stringify(seeded));
document.documentElement ??= {};
document.documentElement.dataset ??= {};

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
  assert.doesNotMatch(nodes.get('#generators').innerHTML, /کارگاه نجاری|مزرعه گندم|گلخانه|هنردستی/);
  for (const [action, expected] of [
    ['orders','سفارش‌های مشتری‌ها'], ['regions','بخش‌های کافه'], ['shop','فروشگاه غذامذا'],
    ['warehouse','انبار'], ['settings','تنظیمات'], ['help','راهنمای غذامذا'],
    ['profile','پروفایل بازیکن'], ['chests','صندوقچه‌ها'], ['daily','هدیه روزانه'],
    ['market','بازار مواد اولیه'], ['season','گذر فصل'], ['achievements','دستاوردها'], ['encyclopedia','دانشنامه محصول‌ها'],
  ]) {
    clickAction(action);
    if (action === 'orders') {
      assert.equal(nodes.get('#page-orders').hidden, false, 'orders page should become visible');
      assert.match(nodes.get('#orders-list').innerHTML, /order-card|empty-state/);
    } else {
      assert.ok(nodes.get('#overlay-root').innerHTML.includes(expected), `screen ${action} should render`);
    }
  }
  clickAction('orders');
  assert.equal(nodes.get('#page-orders').hidden, false);
  assert.match(nodes.get('#orders-list').innerHTML, /روش ساخت/);
  clickAction('event');
  assert.match(nodes.get('#toast-root').innerHTML, /رویداد فصلی/);
});


test('cafe destination opens independently with a real starter room, catalog and honest future-only services', () => {
  clickAction('cafe');
  assert.equal(nodes.get('#page-cafe').hidden, false);
  assert.match(nodes.get('#cafe-scene-objects').innerHTML, /cafe-select/);
  clickAction('cafe-open-store');
  assert.equal(nodes.get('#cafe-store-panel').hidden, false);
  assert.match(nodes.get('#cafe-store-panel').innerHTML, /میز گرد دونفره/);
  clickAction('cafe-buy', { sku: 'table-round' });
  assert.match(nodes.get('#home-cafe-item-count').textContent, /۱۱ وسیله/);
  clickAction('cafe-category', { category: 'coffee' });
  assert.match(nodes.get('#cafe-store-panel').innerHTML, /اسپرسوساز کامپکت/);
  assert.match(nodes.get('#cafe-store-panel').innerHTML, /خرید ریالی.*غیرفعال|خرید ریالی · به‌زودی/);
  assert.match(nodes.get('#cafe-store-panel').innerHTML, /پرداخت واقعی انجام نمی‌شود/);
  clickAction('cafe-close-panel');
  clickAction('home');
  assert.equal(nodes.get('#page-cafe').hidden, true);
});

test('cafe touch drag stores the new room position without consuming or duplicating the item', () => {
  clickAction('cafe');
  clickAction('cafe-edit-toggle');
  assert.match(nodes.get('#toast-root').innerHTML, /حالت چیدمان فعاله/);
  nodes.get('#cafe-scene').getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 200 });
  const object = new FakeElement('.cafe-object');
  object.dataset.cafeId = 'cafe-1';
  object.matches = { '.cafe-object': object };
  const send = (type, extra = {}) => {
    const event = { target: object, pointerId: 31, clientX: 24, clientY: 60, pointerType: 'touch', cancelable: true, preventDefault() {}, ...extra };
    for (const listener of listeners.get(type) || []) listener(event);
  };
  const before = JSON.parse(store.get('dreamtown-merge-save-v2')).cafe.items.length;
  send('pointerdown', { clientX: 150, clientY: 130 });
  send('pointermove', { clientX: 276, clientY: 60 });
  send('pointerup', { clientX: 276, clientY: 60 });
  const saved = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(saved.cafe.items.length, before);
  assert.equal(saved.cafe.items[0].x, 92);
  assert.equal(saved.cafe.items[0].y, 30);
  clickAction('cafe-edit-toggle');
});

test('delivery screen explains the level-three unlock and shop separates game coins from toman prices', () => {
  clickAction('delivery');
  assert.match(nodes.get('#overlay-root').innerHTML, /از سطح ۳ به بعد/);
  assert.match(nodes.get('#overlay-root').innerHTML, /تلفن سفارش‌های بیرون‌بر/);
  clickAction('shop', { tab: 'coins' });
  const shop = nodes.get('#overlay-root').innerHTML;
  assert.match(shop, /۱٬۰۰۰٬۰۰۰ سکه/);
  assert.match(shop, /تومان/);
  assert.match(shop, /پرداخت.*غیرفعال/);
});

test('profile has ten matching character portraits and can switch between them', () => {
  clickAction('profile');
  const profileHtml = nodes.get('#overlay-root').innerHTML;
  assert.match(profileHtml, /انتخاب از گالری/);
  assert.match(profileHtml, /profile-photo-input/);
  assert.equal((profileHtml.match(/class="avatar-choice/g) || []).length, 10);
  clickAction('select-avatar', { avatarId: 'elder-woman' });
  assert.equal(JSON.parse(store.get('dreamtown-merge-save-v2')).profile.avatarId, 'elder-woman');
  assert.match(nodes.get('#overlay-root').innerHTML, /elder-woman\.webp/);
});

test('settings expose concise release-ready terms and privacy pages without publisher placeholders', () => {
  clickAction('settings');
  assert.match(nodes.get('#overlay-root').innerHTML, /قوانین استفاده/);
  assert.match(nodes.get('#overlay-root').innerHTML, /حریم خصوصی/);
  clickAction('terms');
  assert.match(nodes.get('#overlay-root').innerHTML, /رقابت منصفانه/);
  assert.doesNotMatch(nodes.get('#overlay-root').innerHTML, /تکمیل شود|ایمیل یا نشانی پشتیبانی/);
  clickAction('privacy');
  assert.match(nodes.get('#overlay-root').innerHTML, /شناسه و رتبه‌بندی آنلاین/);
  assert.match(nodes.get('#overlay-root').innerHTML, /تصویر انتخابی/);
  assert.doesNotMatch(nodes.get('#overlay-root').innerHTML, /تکمیل شود|نام شخص یا شخصیت حقوقی/);
});

test('غذامذا tutorial explains café orders and preparation stations', () => {
  const source = readFileSync(join(root, 'app.mjs'), 'utf8');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.match(source, /سکه و تجربه بگیر/);
  assert.match(source, /آسیاب و دستگاه اسپرسو/);
  assert.match(source, /گریل کباب/);
  assert.match(source, /سفارش غذامذا/);
  assert.doesNotMatch(html, /tutorial-resume/);
});

test('Android profile image selection uses the system photo picker without broad gallery permissions', () => {
  const java = readFileSync(join(root, 'android/app/src/main/java/com/dreamtown/merge/MainActivity.java'), 'utf8');
  assert.match(java, /onShowFileChooser/);
  assert.match(java, /MediaStore\.ACTION_PICK_IMAGES/);
  assert.match(java, /PROFILE_IMAGE_PICKER_REQUEST/);
  assert.doesNotMatch(java, /READ_MEDIA_IMAGES|READ_EXTERNAL_STORAGE/);
  assert.match(java, /setAllowContentAccess\(true\)/);
});

test('nature chain uses its correct fourth sprite row and chest shows the received item artwork', () => {
  const source = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(source, /function itemAsset\(chain, level\)/);
  assert.match(source, /CUSTOM_ITEM_ASSETS/);
  assert.match(source, /reveal-reward-art.*itemPicture\(result\.item/);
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
  assert.match(nodes.get('#board').innerHTML, /item-raster-art/);
  clickAction('orders');
  assert.match(nodes.get('#orders-list').innerHTML, /assets\/npcs\//);
  clickAction('regions');
  assert.match(nodes.get('#overlay-root').innerHTML, /assets\/regions\/bazaar-scene\.webp/);
});

test('item encyclopedia explains merge recipes and tracks discovered items', () => {
  clickAction('encyclopedia');
  const panel = nodes.get('#overlay-root').innerHTML;
  assert.match(panel, /دانشنامه محصول‌ها/);
  assert.match(panel, /۲ × دانه قهوه برشته/);
  assert.match(panel, /کشف‌شده/);
  assert.match(panel, /قابل ساخت/);
  assert.doesNotMatch(panel, /محصول ناشناخته|❔/);
  assert.match(panel, /قهوه و اسپرسو/);
  assert.match(panel, /بار شیک و نوشیدنی سرد/);
  assert.match(panel, /باز می‌شود در سطح/);
});

test('store keeps paid options unavailable until billing is integrated and preserves real in-game purchases', () => {
  clickAction('shop', { tab: 'gems' });
  const gemsPanel = nodes.get('#overlay-root').innerHTML;
  assert.match(gemsPanel, /پرفروش‌ترین/);
  assert.match(gemsPanel, /بهترین ارزش/);
  assert.match(gemsPanel, /به‌زودی/);
  assert.doesNotMatch(gemsPanel, /آزمایشی|افزودن آزمایشی/);
  const before = JSON.parse(store.get('dreamtown-merge-save-v2'));
  clickAction('shop', { tab: 'keys' });
  clickAction('buy', { sku: 'bronze_key' });
  const after = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(after.keys.bronze, before.keys.bronze + 1);
  clickAction('shop', { tab: 'pass' });
  assert.match(nodes.get('#overlay-root').innerHTML, /به‌زودی/);
  assert.doesNotMatch(nodes.get('#overlay-root').innerHTML, /آزمایشی/);
});

test('merge assistant is collapsible, searchable, shows a recipe and offers one explicit merge action', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(html, /data-action=\"merge-assistant-toggle\"/);
  assert.match(html, /id=\"merge-assistant-panel\"[^>]*hidden/);
  assert.match(html, /id=\"merge-target-search\"/);
  assert.match(html, /id=\"merge-target-select\"/);
  assert.match(html, /id=\"splash-version\"/);
  assert.match(html, /data-theme=\"dark\"/);
  const css = readFileSync(join(root, 'styles.css'), 'utf8');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.match(css, /\.splash-version \{[^}]*position:absolute[^}]*bottom:/);
  assert.match(css, /\.merge-target-search, \.merge-target-select \{[^}]*min-height:48px/);
  assert.equal(manifest.theme_color, '#101513');
  assert.equal(manifest.background_color, '#101513');
  assert.match(app, /findMergePairs\(state, target.chain, level\)/);
  assert.match(app, /data-action=\"merge-pair\"/);
  assert.match(app, /const APP_VERSION = '3\.4\.0'/);

  clickAction('merge-assistant-toggle');
  assert.equal(nodes.get('#merge-assistant-panel').hidden, false);
  assert.match(nodes.get('#merge-target-select').innerHTML, /اسپرسو|کاپوچینو|قهوه/);
  assert.match(nodes.get('#merge-assistant-result').innerHTML, /هدف نهایی/);
  assert.match(nodes.get('#merge-assistant-result').innerHTML, /دانه قهوه برشته/);
  assert.match(nodes.get('#merge-assistant-result').innerHTML, /قهوه آسیاب‌شده/);
  const beforeMerge = JSON.parse(store.get('dreamtown-merge-save-v2'));
  const pairAction = nodes.get('#merge-assistant-result').innerHTML.match(/data-action=\"merge-pair\" data-from=\"(\d+)\" data-to=\"(\d+)\"/);
  assert.ok(pairAction, 'the assistant should offer the next ready merge toward the selected target');
  clickAction('merge-pair', { from: pairAction[1], to: pairAction[2] });
  const afterMerge = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(afterMerge.merges, beforeMerge.merges + 1);
  assert.ok(afterMerge.board.some((item) => item?.chain === 'wood' && item.level === 2), 'one tap creates the next recipe product');
});

test('dark theme can be selected and tutorial can be relaunched from settings', () => {
  clickAction('settings');
  assert.match(nodes.get('#overlay-root').innerHTML, /پوسته/);
  assert.match(nodes.get('#overlay-root').innerHTML, /اجرای دوبارهٔ آموزش/);
  assert.match(nodes.get('#overlay-root').innerHTML, /موسیقی پس‌زمینه/);
  assert.doesNotMatch(nodes.get('#overlay-root').innerHTML, /ملودی آرام|نسخه ۱\.۰\.۰|settings-version/);
  assert.match(nodes.get('#overlay-root').innerHTML, /جلوه‌های صوتی/);
  clickAction('set-theme', { theme: 'dark' });
  const themed = JSON.parse(store.get('dreamtown-merge-save-v2'));
  assert.equal(themed.settings.theme, 'dark');
  assert.equal(themed.settings.themePreferenceSet, true);
  clickAction('tutorial-restart');
  assert.match(nodes.get('#overlay-root').innerHTML, /راهنمای قدم‌به‌قدم/);
  assert.match(nodes.get('#overlay-root').innerHTML, /سلام بازیکن جان/);
});

test('tutorial can only be replayed from settings and cannot be dismissed by the backdrop', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(source, /currentModal !== 'tutorial'/);
  assert.match(source, /data-action="tutorial-restart"/);
  assert.doesNotMatch(source + html, /tutorial-resume/);
});

test('mobile scrolling and Persian UI badges have explicit readability safeguards', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /overflow-y:auto/);
  assert.match(css, /-webkit-overflow-scrolling:touch/);
  assert.match(css, /\.level-mark[^}]*z-index:8/s);
  assert.match(css, /generator-card[^}]*overflow:hidden/s);
  assert.match(css, /\.app-shell\s*\{[^}]*overflow:\s*visible/s);
  assert.match(css, /\.tutorial-focus\s*\{[^}]*z-index:\s*auto/s);
});


test('mission panel gives a live order target and item-by-item progress', () => {
  clickAction('mission');
  const panel = nodes.get('#overlay-root').innerHTML;
  assert.match(panel, /برنامه امروز غذامذا/);
  assert.match(panel, /سفارش در حال آماده‌سازی/);
  assert.match(panel, /مراحل آماده‌سازی/);
  assert.match(panel, /از/);
});

test('helper stamina explains its use, capacity and regeneration', () => {
  clickAction('stamina-help');
  const panel = nodes.get('#overlay-root').innerHTML;
  assert.match(panel, /توان کمکی چیه/);
  assert.match(panel, /۵ واحد/);
  assert.match(panel, /۱ واحد در هر ۵ دقیقه/);
  assert.match(panel, /ادغام دستی/);
});

test('tutorial pause preserves progress and replay remains available from settings only', () => {
  clickAction('tutorial-restart');
  const current = JSON.parse(store.get('dreamtown-merge-save-v2')).tutorial.step;
  clickAction('tutorial-pause');
  assert.equal(JSON.parse(store.get('dreamtown-merge-save-v2')).tutorial.step, current);
  assert.equal(JSON.parse(store.get('dreamtown-merge-save-v2')).tutorial.paused, true);
  assert.equal(nodes.get('#overlay-root').innerHTML, '');
  clickAction('settings');
  assert.match(nodes.get('#overlay-root').innerHTML, /اجرای دوبارهٔ آموزش/);
  clickAction('tutorial-restart');
  assert.match(nodes.get('#overlay-root').innerHTML, /آموزش غذامذا/);
});


test('Persian typography prioritizes BYekan-like system fonts and mobile-friendly sizing', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /B Yekan/);
  assert.match(css, /Noto Sans Arabic/);
  assert.match(css, /font-size: 16px/);
  assert.doesNotMatch(css, /Noto Kufi Game/);
});


test('board allows vertical page scrolling and keeps the HUD fixed above the scroll area', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  assert.match(css, /\.board-wrap, \.board-viewport, \.board-grid, \.board-cell \{\s*touch-action: pan-y !important;/);
  assert.match(css, /\.topbar \{\s*position: fixed !important;/);
  assert.match(css, /overflow-y:\s*auto/);
  assert.match(css, /\.board-viewport \{ width:100%; overflow:visible; touch-action:pan-y;/);
  assert.match(source, /pointerGesture\.axis === 'y'/);
});

test('first-run player name is saved and used by Narges onboarding', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  assert.match(source, /requestPlayerName\(false\)/);
  assert.match(source, /state\.playerName = name/);
  assert.match(source, /سلام \$\{playerName\(\)\} جان/);
  assert.match(source, /personalize\(step\.text\)/);
});

test('main music autoplays by default, pauses in background and resumes in Android WebView', async () => {
  const { readFileSync } = await import('node:fs');
  const game = readFileSync(new URL('../game.mjs', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  const java = readFileSync(new URL('../android/app/src/main/java/com/dreamtown/merge/MainActivity.java', import.meta.url), 'utf8');
  assert.match(game, /silent: false/);
  assert.match(app, /dream-town-theme\.ogg/);
  assert.match(app, /window\.__ghazamazaPauseAudio = pauseGameAudio/);
  assert.match(app, /window\.__ghazamazaResumeAudio = resumeGameAudio/);
  assert.match(java, /setMediaPlaybackRequiresUserGesture\(false\)/);
  assert.match(java, /onPause\(\)/);
  assert.match(java, /onResume\(\)/);
});

test('Android sync rewrites cached module URLs to the generated JavaScript filenames', async () => {
  const { readFileSync } = await import('node:fs');
  const script = readFileSync(new URL('../scripts/sync-android-assets.sh', import.meta.url), 'utf8');
  assert.match(script, /s#'\.\/app\.mjs'#'\.\/app\.js'#g/);
  assert.match(script, /s#'\.\/game\.mjs'#'\.\/game\.js'#g/);
  assert.match(script, /s#'\.\/cafe\.mjs'#'\.\/cafe\.js'#g/);
  assert.match(script, /s#'\.\/cafe\.mjs'#'\.\/cafe\.js'#g/);
});

test('startup screen shows town artwork and a real 0–100 progress indicator', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
  assert.match(html, /assets\/regions\/iranian-cafe-home\.webp/);
  assert.match(html, /id="splash-tip"/);
  assert.match(html, /splash-progress-bar/);
  assert.match(source, /setSplashProgress\(100\)/);
});

test('bottom navigation has five permanent destinations and no tutorial continuation button', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(html, /data-action="mission"/);
  assert.doesNotMatch(html, /tutorial-resume|ادامه آموزش/);
  assert.match(css, /repeat\(5, minmax\(0, 1fr\)\)/);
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


test('Ghazamaza separates in-game coins from toman prices and prevents banner overlap', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const css = readFileSync(join(root, 'styles.css'), 'utf8');
  assert.match(html, /wallet-icon.*🪙/);
  assert.match(html, /<small>سکه<\/small>/);
  assert.match(app, /&nbsp;سکه/);
  assert.match(app, /&nbsp;تومان/);
  assert.match(css, /button\[data-action\]:not\(\.board-cell\), \.nav-item \{ min-height:48px; \}/);
  assert.match(css, /overflow-wrap:anywhere/);
  assert.match(css, /\.town-banner \{ display:grid !important; grid-template-columns:minmax\(0,1\.15fr\) minmax\(0,\.85fr\)/);
  assert.match(css, /speed-actions button:last-child \{ border-color:#9274b6/);
  assert.match(css, /\.topbar\.tutorial-focus\s*\{[^}]*position: fixed !important/s);
  assert.match(css, /@media \(max-width: 420px\)/);
});



test('Ghazamaza splash uses a five-second progress and a fresh helpful tip on each entry', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(html, /id="splash-tip"/);
  assert.match(app, /const SPLASH_TIPS = \[/);
  assert.match(app, /Math\.random\(\) \* SPLASH_TIPS\.length/);
  assert.match(app, /setSplashProgress\(12\)[\s\S]*?setSplashProgress\(48\)[\s\S]*?setSplashProgress\(82\)/);
  assert.match(app, /setSplashProgress\(100\)/);
  assert.match(app, /typeof requestAnimationFrame !== 'function'/);
});

test('Android app uses immersive full-screen and PWA requests fullscreen display', () => {
  const java = readFileSync(join(root, 'android/app/src/main/java/com/dreamtown/merge/MainActivity.java'), 'utf8');
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  const gradle = readFileSync(join(root, 'android/app/build.gradle'), 'utf8');
  const androidManifest = readFileSync(join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.doesNotMatch(java, /WindowInsetsController/);
  assert.match(java, /SYSTEM_UI_FLAG_IMMERSIVE_STICKY/);
  assert.match(java, /onRenderProcessGone/);
  assert.match(java, /createAndLoadWebView/);
  assert.match(androidManifest, /android:windowSoftInputMode="adjustResize"/);
  assert.match(java, /onWindowFocusChanged/);
  assert.equal(manifest.display, 'fullscreen');
  assert.match(gradle, /versionCode 28/);
  assert.match(gradle, /versionName '3\.4\.0'/);
  assert.match(gradle, /applicationId 'com\.dreamtown\.merge'/);
  assert.match(androidManifest, /android:label="غذامذا"/);
});

test('cafe menu chains and price anchors are defined for sellable customer products', async () => {
  const { CHAINS, MENU_PRICE_TOMAN, menuPriceToman } = await import('../game.mjs');
  assert.deepEqual(Object.keys(CHAINS), ['wood','farm','decor','nature','kitchen','craft']);
  for (const [chain, prices] of Object.entries(MENU_PRICE_TOMAN)) {
    assert.equal(prices.length, 6);
    assert.ok(prices.slice(({wood:3,farm:3,decor:3,nature:3,kitchen:5,craft:4})[chain]-1).every((price) => Number.isInteger(price) && price > 0), chain);
  }
  assert.equal(menuPriceToman('wood', 3), 180_000);
  assert.equal(menuPriceToman('decor', 6), 590_000);
});

test('store presents the planned toman and premium-currency pricing while keeping real purchases disabled', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(app, /۱٬۰۰۰٬۰۰۰ سکه/);
  assert.match(app, /۸۰٬۰۰۰٬۰۰۰ سکه/);
  assert.match(app, /formatCashHud\(price\).*تومان/s);
  assert.match(app, /۶٬۰۰۰ الماس/);
  assert.match(app, /shop-price-row/);
  assert.match(app, /formatCashHud\(price\)/);
  assert.match(app, /قیمت مسیر ویژه/);
  assert.match(app, /<button type="button" disabled>/);
});


test('mobile orders and shop cards keep copy and artwork inside responsive frames', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const css = readFileSync(join(root, 'styles.css'), 'utf8');
  assert.match(app, /order-customer-copy/);
  assert.match(app, /order-requirements/);
  assert.match(app, /سفارش ویژه/);
  assert.match(css, /\.order-card\s*\{[^}]*grid-template-columns:minmax\(0,1fr\)/s);
  assert.match(css, /\.order-art\.item-svg-art img\s*\{[^}]*object-fit:contain/s);
  assert.match(css, /\.shop-card \.shop-art img\s*\{[^}]*object-position:center/s);
  assert.match(css, /@media \(max-width:340px\)/);
});

test('Android name entry leaves Backspace available for text editing', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(app, /inputmode="text" enterkeyhint="done"/);
  assert.match(app, /isEditingText\s*=\s*target\?\.isContentEditable\s*\|\|\s*\/\^\(INPUT\|TEXTAREA\|SELECT\)\$/);
  assert.match(app, /event\.key === 'Backspace' && !isEditingText/);
});

test('dark preparation stations use dark surfaces in both ready and waiting states', () => {
  const css = readFileSync(join(root, 'styles.css'), 'utf8');
  assert.match(css, /:root\[data-theme="dark"\] \.generator-card\.ready\s*\{[^}]*background:#263b30 !important/s);
  assert.match(css, /:root\[data-theme="dark"\] \.generator-card \.generator-emoji\s*\{[^}]*background:#314238 !important/s);
});

test('store keeps payments clearly disabled and advertises optional fair progress', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(app, /خرید واقعی هنوز فعال نیست/);
  assert.match(app, /بدون پرداخت هم قابل تکمیل‌اند/);
  assert.match(app, /shopArt\('season'\)/);
  assert.match(app, /market-card-locked/);
});


test('tutorial panel can collapse to the bottom bar and expand again', () => {
  clickAction('tutorial-restart');
  const root = nodes.get('#overlay-root');
  assert.match(root.innerHTML, /tutorial-toggle/);
  assert.equal(root.dataset.tutorialCollapsed, 'false');
  clickAction('tutorial-toggle');
  assert.equal(root.dataset.tutorialCollapsed, 'true');
  clickAction('tutorial-toggle');
  assert.equal(root.dataset.tutorialCollapsed, 'false');
});

test('customer dialogue has multiple natural variants for the same menu item', async () => {
  const { orderNpcLine, NPCS } = await import('../game.mjs');
  const lines = Array.from({ length: 6 }, (_, seed) => orderNpcLine(NPCS[3], 'farm', 3, seed));
  assert.equal(new Set(lines).size, 6);
  assert.ok(lines.every((line) => /کروسان/.test(line)));
});

test('duplicate and mismatched item artwork is routed to distinct semantic illustrations', () => {
  const source = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(source, /CUSTOM_ITEM_ASSETS/);
  for (const id of ['wood_2','wood_5','wood_6','nature_5','decor_1','decor_2','decor_5','decor_6','kitchen_3','kitchen_4','kitchen_5','kitchen_6']) {
    assert.ok(existsSync(join(root, `assets/items/custom/${id}.svg`)), `custom art ${id} exists`);
  }
});

test('region cards and build view use separate Iranian scene artwork per region', () => {
  const source = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(source, /\$\{region\.id\}-scene\.webp/);
  for (const id of ['bazaar','garden','mountain','desert','coast','palace']) {
    assert.ok(existsSync(join(root, `assets/regions/${id}-scene.webp`)), `scene ${id} exists`);
  }
});


test('offline cache is versioned for 3.2.0 redesign and updated board assets', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  assert.match(sw, /ghazamaza-full-v340/);
  assert.match(sw, /iranian-cafe-home\.webp/);
  assert.match(sw, /\$\{x\}-scene\.webp/);
  assert.match(sw, /assets\/items\/custom/);
});


test('tutorial has a backward step control and disables it at the first page', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(app, /data-action=\"tutorial-back\"/);
  assert.match(app, /case 'tutorial-back'/);
  assert.match(app, /state\.tutorial\.step === 0 \? 'disabled'/);
});

test('encyclopedia always shows each product name and semantic artwork instead of unknown placeholders', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const block = app.slice(app.indexOf('function renderEncyclopedia'), app.indexOf('function renderWarehouse'));
  assert.match(block, /itemPicture\(\{chain:key, level:index \+ 1\}, 'encyclopedia-art'\)/);
  assert.match(block, /<b>\$\{name\}<\/b>/);
  assert.doesNotMatch(block, /محصول ناشناخته|❔/);
});

test('leaderboard UI and optional Supabase backend are wired without pretending offline scores are online', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  assert.match(html, /data-action=\"leaderboard\"/);
  assert.match(html, /GHAZAMAZA_ONLINE_CONFIG/);
  assert.match(app, /daily: 'روزانه', weekly: 'هفتگی', monthly: 'ماهانه'/);
  assert.doesNotMatch(app, /yearly|امسال|سالانه/);
  assert.match(app, /شناسه محلی؛ هنوز در جدول آنلاین ثبت نشده/);
  assert.match(app, /ضدتقلب قطعی محسوب نمی‌شود/);
  assert.match(sw, /'\.\/online\.mjs'/);
  assert.ok(existsSync(join(root, 'supabase/migrations/202612120001_ghazamaza_online.sql')));
  assert.ok(existsSync(join(root, 'supabase/functions/ghazamaza-api/index.ts')));
});

test('player identifiers are checked online when configured and editable from settings/profile', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const online = readFileSync(join(root, 'online.mjs'), 'utf8');
  assert.match(app, /player-handle-input/);
  assert.match(app, /data-action=\"player-handle-edit\"/);
  assert.match(app, /checkPlayerHandle\(handle\)/);
  assert.match(online, /isValidPlayerHandle/);
  assert.match(online, /claimPlayerHandle/);
});


test('leaderboard has honest offline state when no backend configuration is present', () => {
  clickAction('leaderboard');
  const panel = nodes.get('#overlay-root').innerHTML;
  assert.match(panel, /برترین‌های غذامذا/);
  assert.match(panel, /جدول آنلاین هنوز فعال نشده/);
  assert.match(panel, /راهنمای اتصال سرور/);
  assert.match(panel, /روزانه/);
  assert.match(panel, /هفتگی/);
  assert.match(panel, /ماهانه/);
  assert.match(panel, /تا پایان روز تهران · برآورد ساعت دستگاه/);
});


test('shop prices have a separate final line and all card labels are kept in distinct rows', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const css = readFileSync(join(root, 'styles.css'), 'utf8');
  assert.match(app, /class=\"shop-quantity\">\$\{quantity\}/);
  assert.match(app, /class=\"shop-price-row\"/);
  assert.match(css, /white-space:nowrap !important/);
  assert.match(css, /\.shop-price-row > strong[^}]*white-space:nowrap/s);
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('cafe development cards use full-width mobile-safe layouts without offset margins', () => {
  const css = readFileSync(join(root, 'styles.css'), 'utf8');
  assert.match(css, /\.region-card, \.region-card:nth-child\(even\), \.region-card:nth-child\(odd\)[^{]*\{[^}]*margin:0 !important/s);
  assert.match(css, /\.build-steps[^}]*minmax\(0,1fr\)/s);
  assert.match(css, /@media \(max-width:420px\)[\s\S]*?\.build-steps\s*\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
});

test('automatic order delivery remains available in settings but is removed from the board toolbar', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /data-action=\"auto-delivery-preview\"/);
  assert.match(app, /تحویل خودکار سفارش‌ها/);
  assert.match(app, /function renderAutoDeliveryPreview/);
  assert.match(app, /هزینه خدمت/);
  assert.match(app, /دریافتی خالص پس از هزینه/);
  assert.match(app, /autoFulfillOrders\(state, pendingAutoDeliveryOrderIds\)/);
});

test('monthly leaderboard exposes a server-based period countdown in Tehran time', () => {
  const edge = readFileSync(join(root, 'supabase/functions/ghazamaza-api/index.ts'), 'utf8');
  const api = readFileSync(join(root, 'online.mjs'), 'utf8');
  assert.match(api, /daily', 'weekly', 'monthly/);
  assert.match(edge, /Asia\/Tehran/);
  assert.match(edge, /periodEndsAt/);
  assert.match(edge, /dailyEndsAt/);
  assert.match(edge, /calendar: period === 'monthly' \? 'persian'/);
  assert.match(edge, /serverNow/);
  assert.match(edge, /p_month_key: keys.month/);
  assert.match(edge, /weekStartsOn: 'saturday'/);
});

test('Android asset sync ships the cafe and online modules beside app.js', () => {
  const script = readFileSync(join(root, 'scripts/sync-android-assets.sh'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(app, /from '\.\/online\.mjs'/);
  assert.match(script, /cp "\$ROOT\/online\.mjs" "\$DEST\/online\.js"/);
  assert.match(script, /cp "\$ROOT\/cafe\.mjs" "\$DEST\/cafe\.js"/);
  assert.match(script, /online\.mjs.*online\.js/);
  assert.match(script, /cafe\.mjs.*cafe\.js/);
});

test('online identity deletion is server-side and preserves local game progress', () => {
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  const onlineApi = readFileSync(join(root, 'online.mjs'), 'utf8');
  const edge = readFileSync(join(root, 'supabase/functions/ghazamaza-api/index.ts'), 'utf8');
  const sql = readFileSync(join(root, 'supabase/migrations/202612120001_ghazamaza_online.sql'), 'utf8');
  assert.match(app, /data-action="delete-online-account"/);
  assert.match(app, /state\.profile\.handle = ''/);
  assert.match(onlineApi, /invoke\('delete-account'\)/);
  assert.match(edge, /admin\.auth\.admin\.deleteUser\(userId\)/);
  assert.match(sql, /on delete cascade/i);
});
