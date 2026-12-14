import {
  COLS, CHAINS, REGIONS, NPCS, createInitialState, normalizeState, itemInfo, itemMarketValue, menuPriceToman, countItems,
  mergeAt, spawnFromGenerator, speedUpGenerator, syncGeneratorProduction, syncStamina,
  collectAllGenerators, fulfillOrder, canFulfillOrder, moveToWarehouse, returnFromWarehouse, mergeAllPairsAtLevel,
  openChest, claimDailyReward, buyWithCurrency, purchaseBaseItem, upgradeBoard,
  claimAchievement, sortBoard, xpToNext, boardSpace, formatFa, formatDuration, baseItemPrice, getAutoDeliveryQuote, autoFulfillOrders,
  purchaseCosmetic, getSeasonProgress, claimSeasonReward, getSeasonalEvent, claimEventReward,
  generatorUpgradeCost, upgradeGenerator, createCourierOrder, findMergePairs,
} from './game.mjs';
import {
  CAFE_CATEGORIES, CAFE_CATALOG, CAFE_MAX_OWNED, CAFE_MAX_PLACED, getCafeDefinition, getCafeItem, cafePurchaseCost, cafeUpgradeCost, getCafeOperationalBonus,
  purchaseCafeItem, upgradeCafeItem, moveCafeItem, storeCafeItem, placeCafeItem,
  getCafeDecorationScore, getCafeRating,
} from './cafe.mjs';
import { isOnlineConfigured, cleanPlayerHandle, isValidPlayerHandle, checkPlayerHandle, claimPlayerHandle, changePlayerHandle, syncPlayerProgress, loadLeaderboard, acknowledgeLeaderboardRewards, deleteOnlinePlayerAccount } from './online.mjs';

const SAVE_KEY = 'dreamtown-merge-save-v2';
const LEGACY_SAVE_KEY = 'dreamtown-merge-save-v1';
const APP_VERSION = '3.4.0';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let state = loadState();
let currentModal = null;
let shopTab = 'gems';
let warehouseSort = 'category';
let selectedBoardIndex = null;
let mergeAssistantOpen = false;
let mergeAssistantTargetId = '';
let mergeAssistantQuery = '';
let pendingMergeBatch = null;
let timerHandle = null;
let audioContext = null;
let toastTimer = null;
let gameAudioActive = true;
const activeSfxPlayers = new Set();
let pointerGesture = null;
let pinchGesture = null;
const activeBoardPointers = new Map();
let boardZoom = 1;
let boardPanX = 0;
let boardPanY = 0;
let suppressBoardClickUntil = 0;
let lastMergedCell = -1;
let lastStoreNudgeAt = 0;
let tutorialTarget = null;
let tutorialCollapsed = false;
let onlineSyncTimer = null;
let onlineSyncBusy = false;
let leaderboardPeriod = 'daily';
let leaderboardCountdownTimer = null;
let leaderboardServerOffsetMs = 0;
let leaderboardDailyEndsAt = '';
let pendingAutoDeliveryOrderIds = [];
let currentMainPage = 'home';
const mainPageScroll = { home: 0, cafe: 0, board: 0, workshop: 0, more: 0 };
let cafeCategory = 'furniture';
let cafeEditing = false;
let cafeSelectedId = null;
let cafePanel = 'none';
let cafePointerGesture = null;
let cafeSuppressClickUntil = 0;
const CAFE_NAME_UNLOCK_LEVEL = 5;

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}
function playerName() { return String(state.playerName || '').trim(); }
function personalize(message) {
  return String(message || '').replaceAll('{name}', escapeHtml(playerName() || 'دوست من'));
}
function cleanPlayerName(value) {
  return String(value || '').replace(/[<>\u0000-\u001F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
}
function requestPlayerName(editing = false) {
  const current = playerName();
  const handleField = editing ? '' : `<label class="identity-field"><span>شناسه بازیکن</span><input id="player-handle-input" class="player-name-input handle-input" type="text" maxlength="16" minlength="3" autocomplete="off" placeholder="مثلاً mohammad_23" value="${escapeHtml(state.profile?.handle || '')}" aria-label="شناسه بازیکن" inputmode="latin" autocapitalize="none" spellcheck="false"><small>۳ تا ۱۶ حرف انگلیسی، عدد یا زیرخط؛ ${isOnlineConfigured() ? 'آنلاین بررسی می‌شه.' : 'فعلاً روی این دستگاه ذخیره می‌شه و بعد از اتصال سرور یکتا می‌شه.'}</small><div id="handle-feedback" class="handle-feedback" aria-live="polite"></div></label>`;
  const body = `<div class="name-entry">
    <img src="assets/npcs/narges-happy.webp" alt="نرگس، مدیر غذامذا">
    <h3>${editing ? 'اسمت رو عوض کنیم؟' : 'سلام! من نرگسم، مدیر غذامذا ☕'}</h3>
    <p>${editing ? 'اسم تازه‌ات رو بنویس تا از این به بعد با همون صدات کنم.' : 'قراره با هم یه کافه‌رستوران ایرانی بسازیم؛ اول اسمت و شناسه بازیکنت رو انتخاب کن.'}</p>
    <label class="identity-field"><span>نام بازیکن</span><input id="player-name-input" class="player-name-input" type="text" maxlength="18" autocomplete="given-name" placeholder="مثلاً محمد" value="${escapeHtml(current)}" aria-label="اسم بازیکن" inputmode="text" enterkeyhint="done" autocapitalize="words" spellcheck="false"></label>
    ${handleField}
    <small>پیشرفت بازی روی همین دستگاه ذخیره می‌شه؛ شناسه برای رتبه‌بندی آنلاین استفاده می‌شه.</small>
  </div>`;
  openModal(editing ? 'نام بازیکن' : 'آشنایی با هم', body, {
    action: 'player-name', hideClose: !editing, lock: !editing,
    footer: `<button class="primary-btn full-btn" data-action="save-player-name">${editing ? 'ذخیره اسم' : 'ثبت و شروع بازی'}</button>`,
  });
  const input = $('#player-name-input');
  input?.focus?.();
  input?.setSelectionRange?.(input.value.length, input.value.length);
}

function requestPlayerHandle(editing = false) {
  const body = `<div class="name-entry handle-entry"><img src="assets/npcs/narges-happy.webp" alt="نرگس، مدیر غذامذا"><h3>${editing ? 'شناسه تازه انتخاب کن' : 'برای کافه‌ات شناسه بساز'}</h3><p>شناسه‌ات در جدول برترین‌ها نمایش داده می‌شه؛ از نام و اطلاعات خصوصی استفاده نکن.</p><label class="identity-field"><span>شناسه بازیکن</span><input id="player-handle-input" class="player-name-input handle-input" type="text" minlength="3" maxlength="16" autocomplete="off" placeholder="مثلاً ghazamaza_23" value="${escapeHtml(state.profile?.handle || '')}" aria-label="شناسه بازیکن" inputmode="latin" autocapitalize="none" spellcheck="false"><small>۳ تا ۱۶ حرف انگلیسی، عدد یا زیرخط.</small><div id="handle-feedback" class="handle-feedback" aria-live="polite"></div></label><small>${isOnlineConfigured() ? 'قبل از ثبت، موجودبودن شناسه در سرور بررسی می‌شه.' : 'اتصال سرور هنوز انجام نشده؛ شناسه فعلاً محلی و تأییدنشده است.'}</small></div>`;
  openModal('شناسه بازیکن', body, { action: 'player-handle', hideClose: !editing, lock: !editing, footer: `<button class="primary-btn full-btn" data-action="save-player-handle">${editing ? 'بررسی و ذخیره شناسه' : 'ثبت شناسه و ادامه'}</button>` });
  $('#player-handle-input')?.focus?.();
}

function currentOnlineStats() {
  return { level: state.level, ordersDone: state.ordersDone, merges: state.merges, totalCoinsEarned: state.stats?.totalCoinsEarned || 0 };
}
function queueOnlineSync() {
  if (!state.profile?.handleVerified || !isOnlineConfigured() || !navigator.onLine || onlineSyncTimer || onlineSyncBusy) return;
  onlineSyncTimer = setTimeout(async () => {
    onlineSyncTimer = null;
    onlineSyncBusy = true;
    try { await syncPlayerProgress({ displayName: playerName() || 'بازیکن غذامذا', stats: currentOnlineStats() }); }
    catch (error) { console.warn('Online progress sync deferred:', error?.code || error?.message); }
    finally { onlineSyncBusy = false; }
  }, 5_000);
}
function showHandleFeedback(message, suggestions = []) {
  const node = $('#handle-feedback');
  if (!node) return;
  node.innerHTML = `<span>${escapeHtml(message)}</span>${suggestions.length ? `<div class="handle-suggestions">${suggestions.slice(0, 3).map((value) => `<button type="button" class="handle-suggestion" data-action="use-handle-suggestion" data-handle="${escapeHtml(value)}">@${escapeHtml(value)}</button>`).join('')}</div>` : ''}`;
}
async function saveInitialIdentity(name, rawHandle) {
  const handle = cleanPlayerHandle(rawHandle);
  const button = $('#overlay-root [data-action="save-player-name"]');
  if (!name) { toast('یه اسم کوتاه برام بنویس.'); $('#player-name-input')?.focus?.(); return; }
  if (!isValidPlayerHandle(handle)) { showHandleFeedback('شناسه باید ۳ تا ۱۶ حرف انگلیسی، عدد یا زیرخط داشته باشه.'); $('#player-handle-input')?.focus?.(); return; }
  if (button) { button.disabled = true; button.textContent = 'در حال بررسی شناسه…'; }
  let verified = false;
  if (isOnlineConfigured()) {
    try {
      const check = await checkPlayerHandle(handle);
      if (!check.available) {
        showHandleFeedback('این شناسه قبلاً گرفته شده؛ یکی از پیشنهادها رو انتخاب کن.', check.suggestions || []);
        if (button) { button.disabled = false; button.textContent = 'بررسی و ثبت شناسه'; }
        return;
      }
      await claimPlayerHandle({ handle, displayName: name, stats: currentOnlineStats() });
      verified = true;
    } catch (error) {
      if (error?.code === 'handle-taken' || error?.code === '23505') {
        showHandleFeedback('این شناسه هم‌زمان توسط بازیکن دیگری ثبت شد؛ یکی از پیشنهادها رو انتخاب کن.', error?.details?.suggestions || []);
        if (button) { button.disabled = false; button.textContent = 'بررسی و ثبت شناسه'; }
        return;
      }
      showHandleFeedback('ارتباط با سرور برقرار نشد؛ شناسه فعلاً محلی ذخیره می‌شه و بعداً می‌تونی دوباره ثبتش کنی.');
    }
  }
  state.playerName = name;
  state.profile.handle = handle;
  state.profile.handleVerified = verified;
  saveState(); closeModal(); renderTown();
  toast(verified ? `شناسه @${handle} با موفقیت ثبت شد.` : `خوش اومدی ${name} جان! شناسه فعلاً روی همین دستگاه ذخیره شد.`, verified ? 'gold' : '');
  continueAfterIdentity();
}
function continueAfterIdentity() {
  if (!state.settings.notificationAsked && window.VillaShahrAndroid?.requestNotifications) {
    setTimeout(() => openModal('خبرهای خوب غذامذا 🔔', '<div class="help-list"><p>دوست داری وقتی ایستگاه‌های آماده‌سازی محصولشون رو آماده کردن یا هدیه روزانه منتظرته، بهت خبر بدیم؟</p></div>', { action: 'notification-consent', footer: '<button class="secondary-btn" data-action="notifications-later">فعلاً نه</button><button class="primary-btn" data-action="notifications-enable">آره، خبرم کن</button>' }), 220);
  } else if (!state.tutorial.completed && !state.tutorial.paused) setTimeout(() => startTutorial(false), 350);
}
async function savePlayerHandle() {
  const handle = cleanPlayerHandle($('#player-handle-input')?.value);
  const button = $('#overlay-root [data-action="save-player-handle"]');
  if (!isValidPlayerHandle(handle)) { showHandleFeedback('شناسه باید ۳ تا ۱۶ حرف انگلیسی، عدد یا زیرخط داشته باشه.'); $('#player-handle-input')?.focus?.(); return; }
  if (button) { button.disabled = true; button.textContent = 'در حال بررسی…'; }
  let verified = false;
  if (isOnlineConfigured()) {
    try {
      const checked = await checkPlayerHandle(handle);
      if (!checked.available && handle !== state.profile?.handle) {
        showHandleFeedback('این شناسه قبلاً انتخاب شده؛ یکی از گزینه‌های نزدیک رو بردار.', checked.suggestions || []);
        if (button) { button.disabled = false; button.textContent = 'بررسی و ذخیره شناسه'; }
        return;
      }
      if (state.profile?.handleVerified) await changePlayerHandle(handle);
      else await claimPlayerHandle({ handle, displayName: playerName(), stats: currentOnlineStats() });
      verified = true;
    } catch (error) {
      if (error?.code === 'handle-taken' || error?.status === 409) {
        showHandleFeedback('این شناسه در دسترس نیست؛ یکی از پیشنهادها رو انتخاب کن.', error?.details?.suggestions || []);
        if (button) { button.disabled = false; button.textContent = 'بررسی و ذخیره شناسه'; }
        return;
      }
      showHandleFeedback('سرور در دسترس نیست؛ شناسه به‌صورت محلی ذخیره می‌شه و هنوز یکتا تأیید نشده.');
    }
  }
  state.profile.handle = handle; state.profile.handleVerified = verified; saveState(); closeModal();
  toast(verified ? `شناسه @${handle} ثبت شد.` : `شناسه @${handle} ذخیره شد؛ تأیید آنلاین بعداً انجام می‌شه.` , verified ? 'gold' : '');
  renderHud();
  if (!state.tutorial.completed && !state.tutorial.paused) setTimeout(() => startTutorial(false), 350);
}
const TUTORIAL_STEPS = [
  { target: '.topbar', title: 'سطح، درآمد و دارایی‌های کافه', text: 'سلام {name} جان! من نرگسم. این نوار بالای صفحه همیشه همراهته؛ سطح کافه، سکه‌ها و الماس‌هات رو از همین‌جا می‌بینی. هر سفارش موفق هم به درآمد و پیشرفت غذامذا کمک می‌کنه.', hint: 'هرچه سفارش‌های بیشتری آماده کنی، بخش‌های تازه‌ای از کافه باز می‌شن.' },
  { page: 'board', target: '#board', title: 'تخته آماده‌سازی؛ قلب غذامذا', text: 'اینجا مواد اولیه و محصولات نیمه‌آماده رو می‌سازی. دو محصول دقیقاً هم‌نام و هم‌سطح رو روی هم بکش تا مرحله بعدی ساخته بشه. اگه خواستی سریع‌تر پیش بری، «دستیار ادغام» رو باز کن، محصول مقصد رو انتخاب کن و جفت آماده رو با یک لمس بساز. ادغام دستی همیشه رایگانه.', hint: 'قبل از ترکیب، اسم و عکس محصول‌ها رو ببین؛ دستیار ادغام فقط همون دو محصولی رو ترکیب می‌کنه که خودت انتخاب کردی.' },
  { page: 'workshop', target: '#generators', title: 'ایستگاه‌های آماده‌سازی', text: 'آسیاب و دستگاه اسپرسو، قنادی، گریل کباب، کتری چای، آشپزخونه ایرانی و بار شیک هرکدوم مواد اولیه مخصوص خودشون رو تولید می‌کنن. با گذشت زمان محصول آماده می‌شه؛ روی دریافت بزن تا وارد تخته بشه. با ارتقای هر دستگاه، تولیدش سریع‌تر می‌شه و محصول بیشتری نگه می‌داره.', hint: 'هر ایستگاه رو می‌تونی تا سطح ۵ ارتقا بدی؛ سرعت و ظرفیتش هم بیشتر می‌شه.' },
  { target: '.nav-item[data-action="orders"]', title: 'مشتری‌ها و سفارش‌های واقعی‌نما', text: 'مشتری‌ها با سلیقه‌های مختلف میان؛ یکی لاته و کیک می‌خواد، یکی چلوکباب یا قورمه‌سبزی. روی سفارش بزن تا مواد لازم و راه ساخت هر کدوم رو ببینی. وقتی همه آماده شدن، سفارش رو تحویل بده و سکه و تجربه بگیر.', hint: 'سفارش‌های چندبخشی پاداش بیشتری دارن؛ موادشون رو یکی‌یکی آماده کن.' },
  { page: 'more', target: '.more-tile[data-action="warehouse"]', title: 'انبار برای مواد و محصولات اضافه', text: 'اگه تخته شلوغ شد، محصول‌هایی رو که فعلاً لازم نداری به انبار بفرست. هر وقت یک سفارش بهشون نیاز داشت، می‌تونی دوباره برشون گردونی.', hint: 'محصول‌های سطح بالا رو نگه دار؛ ممکنه سفارش بعدی دقیقاً همون رو بخواد.' },
  { page: 'more', target: '.more-tile[data-action="regions"]', title: 'توسعه غذامذا؛ از کافه کوچک تا رستوران کامل', text: 'با تحویل سفارش‌ها، سکه و تجربه می‌گیری و بخش‌های تازه‌ای از کسب‌وکارت رو راه می‌اندازی؛ اول پیشخوان و دستگاه قهوه، بعد ویترین شیرینی، آشپزخونه ایرانی، بار نوشیدنی سرد و در نهایت سالن پذیرایی.', hint: 'هر سفارش تحویل‌شده یک قدم کافه رو به افتتاح بخش بعدی نزدیک‌تر می‌کنه.' },
  { page: 'board', target: '.stamina-count', title: 'توان کمکی؛ برای کارهای یک‌جایی', text: 'توان کمکی فقط برای مرتب‌کردن تخته و جمع‌آوری یک‌جای محصول ایستگاه‌ها مصرف می‌شه. پنج واحد ظرفیت داری و هر پنج دقیقه یک واحد برمی‌گرده. ادغام دستی و دریافت محصول از هر ایستگاه به‌صورت تکی رایگانه.', hint: 'توان رو برای وقت‌هایی نگه دار که تخته شلوغ شده یا چند محصول با هم آماده‌ان.' },
  { page: 'more', target: '.more-tile[data-action="shop"]', title: 'فروشگاه و خرید مواد اولیه', text: 'از بازار مواد اولیه می‌تونی یک محصول پایه بخری و زنجیره ساختش رو سریع‌تر شروع کنی. فروشگاه هم بسته‌های پیشنهادی و امکانات جانبی رو نشون می‌ده؛ قیمت‌ها قبل از هر خرید مشخصه و خرید واقعی هنوز غیرفعاله.', hint: 'بهترین راه درآمد، آماده‌کردن سفارش‌های مشتری‌هاست؛ خرید محصول فقط یک میان‌بُره.' },
  { page: 'more', target: '.more-tile[data-action="encyclopedia"]', title: 'منوی ساخت و دانشنامه محصول‌ها', text: 'در دانشنامه می‌بینی هر ایستگاه چه محصولی می‌سازه، هر زنجیره چه مراحلی داره و برای رسیدن به محصول نهایی باید کدوم دو محصول رو ترکیب کنی.', hint: 'وقتی محصول تازه‌ای کشف کنی، اینجا ثبت می‌شه تا دستور ساختش یادت بمونه.' },
  { target: '.settings-btn', title: 'هدیه‌ها، رویدادها و تنظیمات', text: 'جایزه روزانه رو از خانه دریافت می‌کنی؛ رویدادها، دستاوردها و گذر فصل هم در بخش «بیشتر» قرار دارن. از تنظیمات می‌تونی صدا، پوسته و اجرای دوباره آموزش رو مدیریت کنی. خب، آماده‌ای اولین سفارش غذامذا رو تحویل بدیم؟', hint: 'هر وقت خواستی، از تنظیمات آموزش رو دوباره ببین.' },
];
function applyTheme() {
  if (!document.documentElement) return;
  const dark = state.settings.theme !== 'light';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#101513' : '#f7f2e8');
}
function clearTutorialHighlight() { if (tutorialTarget) tutorialTarget.classList.remove('tutorial-focus'); tutorialTarget = null; }
function renderTutorialStep() {
  state.tutorial.paused = false;
  const step = TUTORIAL_STEPS[state.tutorial.step];
  tutorialCollapsed = false;
  clearTutorialHighlight();
  if (!step) { state.tutorial.completed = true; state.tutorial.step = 0; saveState(); closeModal(); toast('آفرین! حالا می‌تونی غذامذا رو بچرخونی و سفارش‌ها رو آماده کنی.'); return; }
  if (step.page) setMainPage(step.page);
  const target = document.querySelector(step.target);
  if (target) {
    tutorialTarget = target;
    target.classList.add('tutorial-focus');
    // Keep fixed HUD/navigation targets in place; scroll only the document for content targets.
    const fixedTarget = target.matches('.topbar, .bottom-nav, .nav-item, .settings-btn');
    if (!fixedTarget && typeof window !== 'undefined') {
      const rect = target.getBoundingClientRect();
      const safeTop = 92;
      const safeBottom = window.innerHeight - 190;
      if (rect.top < safeTop || rect.bottom > safeBottom) {
        window.scrollBy({ top: rect.top - safeTop, behavior: 'smooth' });
      }
    }
  }
  const progress = `${formatFa(state.tutorial.step + 1)} از ${formatFa(TUTORIAL_STEPS.length)}`;
  const body = `<div class="coach-card"><div class="coach-avatar"><img src="assets/npcs/narges-happy.webp" alt="نرگس، مدیر و راهنمای غذامذا"></div><div class="coach-copy"><span class="coach-kicker">راهنمای قدم‌به‌قدم · ${progress}</span><h3>${step.title}</h3><p>${personalize(step.text)}</p><small>${personalize(step.hint)}</small></div></div><div class="coach-progress"><i style="width:${((state.tutorial.step + 1) / TUTORIAL_STEPS.length) * 100}%"></i></div>`;
  openModal('آموزش غذامذا', body, { action: 'tutorial', footer: `<button class="secondary-btn tutorial-back" data-action="tutorial-back" ${state.tutorial.step === 0 ? 'disabled' : ''}><span aria-hidden="true">→</span> مرحله قبل</button><button class="primary-btn tutorial-next" data-action="tutorial-next">${state.tutorial.step === TUTORIAL_STEPS.length - 1 ? 'پایان آموزش' : 'مرحله بعد'} <span aria-hidden="true">←</span></button>` });
}
function startTutorial(force = false) { if (!playerName()) { requestPlayerName(false); return; } if (!force && (state.tutorial.completed || state.tutorial.paused)) return; if (force || !Number.isInteger(state.tutorial.step)) state.tutorial.step = 0; state.tutorial.paused = false; renderTutorialStep(); }

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    const loaded = raw ? normalizeState(JSON.parse(raw)) : createInitialState();
    const now = Date.now();
    syncGeneratorProduction(loaded, now);
    syncStamina(loaded, now);
    return loaded;
  } catch (error) {
    console.warn('Save could not be loaded:', error);
    return createInitialState();
  }
}
function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    queueOnlineSync();
    return true;
  } catch (error) {
    console.warn('Save could not be written:', error);
    toast('ذخیره‌سازی دستگاه در دسترس نیست؛ فضای خالی دستگاه را بررسی کن.', 'error');
    return false;
  }
}
function localDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function toast(message, type = '') {
  const root = $('#toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast ${type}" role="status">${message}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { root.innerHTML = ''; }, 2500);
}
function activeNav(action) {
  $$('.nav-item').forEach((el) => {
    const active = el.dataset.action === action;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else if (typeof el.removeAttribute === 'function') el.removeAttribute('aria-current');
  });
}
function setMainPage(page) {
  const allowed = ['home', 'cafe', 'board', 'workshop', 'orders', 'more'];
  if (!allowed.includes(page)) return;
  const samePage = currentMainPage === page;
  if (!samePage) {
    mainPageScroll[currentMainPage] = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    currentMainPage = page;
  } else {
    mainPageScroll[page] = 0;
  }
  $$('.app-page').forEach((view) => {
    const active = view.dataset.page === page;
    view.classList.toggle('active', active);
    view.hidden = !active;
    view.setAttribute('aria-hidden', active ? 'false' : 'true');
  });
  activeNav(page === 'cafe' ? 'home' : page);
  if (page === 'cafe') renderCafePage();
  window.scrollTo?.({ top: samePage ? 0 : (mainPageScroll[page] || 0), behavior: 'auto' });
}
function ensureAudio() {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  } catch { return null; }
}
const SFX_FILES = { tap: 'tap', merge: 'merge', reward: 'reward', chest: 'chest', fail: 'fail', order: 'order', levelup: 'levelup', coin: 'coin', notification: 'notification' };
let musicPlayer = null;
function playTone(kind = 'tap', level = 1) {
  if (!gameAudioActive || state.settings.silent || state.settings.sfx <= 0 || typeof Audio === 'undefined') return;
  try {
    const file = kind === 'merge' ? `merge-${Math.max(1, Math.min(6, Number(level) || 1))}` : (SFX_FILES[kind] || 'tap');
    const audio = new Audio(`assets/audio/sfx/${file}.ogg`);
    audio.preload = 'auto';
    audio.volume = Math.min(1, Math.max(0, state.settings.sfx / 100 * (kind === 'merge' ? .56 : .50)));
    if (kind === 'merge') audio.playbackRate = 0.92;
    activeSfxPlayers.add(audio);
    const cleanup = () => activeSfxPlayers.delete(audio);
    audio.addEventListener?.('ended', cleanup, { once: true });
    audio.addEventListener?.('error', cleanup, { once: true });
    audio.play().catch(() => cleanup());
  } catch { /* Optional audio must never interrupt a game action. */ }
}
function stopMusic() {
  if (!musicPlayer) return;
  try { musicPlayer.pause(); musicPlayer.currentTime = 0; } catch { /* Ignore unavailable media state. */ }
  musicPlayer = null;
}
function startMusic() {
  if (!gameAudioActive || document.hidden || state.settings.silent || state.settings.music <= 0 || typeof Audio === 'undefined') {
    if (state.settings.silent || state.settings.music <= 0) stopMusic();
    return;
  }
  const targetVolume = Math.min(1, Math.max(0, state.settings.music / 100 * .38));
  try {
    if (!musicPlayer) {
      musicPlayer = new Audio('assets/audio/music/dream-town-theme.ogg');
      musicPlayer.loop = true;
      musicPlayer.preload = 'auto';
    }
    musicPlayer.volume = targetVolume;
    if (musicPlayer.paused) musicPlayer.play().catch(() => {
      // Browsers may block autoplay; the first real touch/click retries playback.
    });
  } catch { /* Audio availability must never interrupt the game. */ }
}
function pauseGameAudio() {
  gameAudioActive = false;
  try { musicPlayer?.pause(); } catch { /* Ignore pause errors. */ }
  for (const player of [...activeSfxPlayers]) {
    try { player.pause(); player.currentTime = 0; } catch { /* Ignore cleanup errors. */ }
    activeSfxPlayers.delete(player);
  }
  try { if (audioContext?.state === 'running') audioContext.suspend(); } catch { /* Optional audio context. */ }
}
function resumeGameAudio() {
  gameAudioActive = true;
  try { if (audioContext?.state === 'suspended') audioContext.resume(); } catch { /* Optional audio context. */ }
  if (!document.hidden && !state.settings.silent && state.settings.music > 0) startMusic();
}
window.__ghazamazaPauseAudio = pauseGameAudio;
window.__ghazamazaResumeAudio = resumeGameAudio;
const CUSTOM_ITEM_ASSETS = Object.freeze({ wood_2:'assets/items/wood_2.webp', wood_5:'assets/items/wood_5.webp', wood_6:'assets/items/wood_6.webp', farm_3:'assets/items/farm_3.webp', farm_5:'assets/items/farm_5.webp', nature_3:'assets/items/nature_3.webp', nature_5:'assets/items/nature_5.webp', nature_6:'assets/items/nature_6.webp', decor_1:'assets/items/decor_1.webp', decor_2:'assets/items/custom/decor_2.svg', decor_3:'assets/items/decor_3.webp', decor_4:'assets/items/decor_4.webp', decor_5:'assets/items/decor_5.webp', decor_6:'assets/items/decor_6.webp', kitchen_3:'assets/items/kitchen_3.webp', kitchen_4:'assets/items/kitchen_4.webp', kitchen_5:'assets/items/kitchen_5.webp', kitchen_6:'assets/items/kitchen_6.webp' });
function itemAsset(chain, level) { const key = `${chain}_${level}`; return CUSTOM_ITEM_ASSETS[key] || `assets/items/${key}.webp`; }
const NPC_ASSETS = { 'نرگس خانم': 'narges', 'آرمان': 'arman', 'عمو رحیم': 'rahim', 'رها': 'raha', 'خانم مهتاب': 'mahtab', 'استاد بهرام': 'bahram' };
function npcPortrait(npc, mood = 'neutral') {
  const key = NPC_ASSETS[npc?.name] || 'narges';
  return `assets/npcs/${key}-${mood}.webp`;
}
function shopArt(name) { return `assets/shop/2026/${name}.webp`; }
function itemPicture(item, className = 'item-art') {
  const info = itemInfo(item);
  if (!info) return `<span class="${className} item-svg-art" aria-hidden="true">🍽️</span>`;
  return `<span class="${className} item-svg-art item-raster-art" role="img" aria-label="${info.name}"><img src="${itemAsset(item.chain, item.level)}" alt="" loading="lazy" decoding="async"></span>`;
}
function animateCoinFlight(source) {
  if (!source || typeof document.createElement !== 'function' || !document.body) return;
  const target = document.querySelector('.wallet-chip.coin');
  if (!target || typeof source.getBoundingClientRect !== 'function') return;
  const from = source.getBoundingClientRect(), to = target.getBoundingClientRect();
  const coin = document.createElement('span'); coin.className = 'reward-coin-flight'; coin.textContent = '🪙';
  coin.style.setProperty('--sx', `${from.left + from.width / 2}px`); coin.style.setProperty('--sy', `${from.top + from.height / 2}px`);
  coin.style.setProperty('--dx', `${to.left + to.width / 2 - (from.left + from.width / 2)}px`); coin.style.setProperty('--dy', `${to.top + to.height / 2 - (from.top + from.height / 2)}px`);
  document.body.appendChild(coin); setTimeout(() => coin.remove(), 950);
}
function formatCashHud(value) {
  const amount = Math.max(0, Number(value) || 0);
  const fa = (number) => formatFa(String(number));
  if (amount >= 1_000_000_000) {
    const n = (amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', '/');
    return `${fa(n)} میلیارد`;
  }
  if (amount >= 1_000_000) {
    const n = (amount / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', '/');
    return `${fa(n)} میلیون`;
  }
  if (amount >= 1_000) return `${fa(Math.floor(amount / 1_000))} هزار`;
  return fa(Math.round(amount));
}

function moneyPhrase(value, icon = '') {
  return `<span class="money-phrase" dir="rtl">${icon ? `${icon} ` : ''}${formatCashHud(value)}&nbsp;سکه</span>`;
}

function renderHud() {
  $('#level').textContent = formatFa(state.level);
  const nameLabel = $('#player-name-label'); if (nameLabel) nameLabel.textContent = playerName() || 'بازیکن';
  const avatar = $('#player-avatar-img'); if (avatar) avatar.src = getAvatarSrc();
  $('#coins').textContent = formatCashHud(state.coins);
  $('#gems').textContent = formatFa(state.gems);
  $('#bronze-keys').textContent = formatFa(state.keys.bronze);
  $('#silver-keys').textContent = formatFa(state.keys.silver);
  $('#glass-keys').textContent = formatFa(state.keys.glass);
  const modalWallet = $('.modal-wallet');
  if (modalWallet) modalWallet.innerHTML = `<span>${moneyPhrase(state.coins, '🪙')}</span><span>💎 ${formatFa(state.gems)}</span>`;
  $('#stamina-count').innerHTML = `توان کمکی ${formatFa(state.stamina.value)}/${formatFa(state.stamina.max)} <span class=\"helper-info\" aria-hidden=\"true\">!</span>`;
  $('#order-dot')?.classList.toggle('show', state.orders.some((o) => canFulfillOrder(state, o)) || Boolean(state.courierOrder && canFulfillOrder(state, state.courierOrder)));
  $('#workshop-dot')?.classList.toggle('show', Object.values(state.generators || {}).some((generator) => Number(generator?.stored) > 0));
  $('#home-order-dot')?.classList.toggle('show', state.orders.some((o) => canFulfillOrder(state, o)) || Boolean(state.courierOrder && canFulfillOrder(state, state.courierOrder)));
  renderCafeHomeCard();
}
function currentRegion() { return REGIONS[Math.min(state.regionIndex, REGIONS.length - 1)]; }
function renderTown() {
  const region = currentRegion();
  const banner = $('.town-banner');
  banner.className = `town-banner region-${region.palette} cosmetic-${state.cosmetics.active || 'default'}`;
  $('#region-caption').textContent = state.allRegionsCompleted && state.renovationCycle > 0 ? `دوره توسعه ${formatFa(state.renovationCycle)}؛ غذامذا رو حرفه‌ای‌تر کن.` : region.story;
  const townArt = $('.town-illustration');
  if (townArt) { townArt.src = `assets/regions/${region.id}-scene.webp`; townArt.onerror = () => { townArt.onerror = null; townArt.src = 'assets/regions/iranian-cafe-home.webp'; }; }
  const greeting = $('#welcome-greeting');
  if (greeting) greeting.textContent = playerName() ? `سلام ${playerName()} جان، به غذامذا خوش اومدی!` : 'به غذامذا خوش اومدی';
  $('#region-progress-label').textContent = state.allRegionsCompleted && state.renovationCycle > 0 ? 'توسعه دوباره شعبه ویژه' : 'راه‌اندازی ' + region.name;
  const progress = Math.min(100, state.regionProgress / region.goal * 100);
  $('#region-progress-bar').style.width = `${progress}%`;
  $('#region-progress-count').textContent = `${formatFa(state.regionProgress)} از ${formatFa(region.goal)}`;
  const sceneMap = { bazaar: '☕', garden: '🍰', mountain: '🍢', desert: '🥤', coast: '🍽️', palace: '🏆' };
  $('#region-scene-emoji').textContent = sceneMap[region.id] || region.emoji;
  startMusic();
  const statues = Object.entries(state.collections || {}).filter(([, done]) => done).map(([chain]) => `<span title="مجموعه ${CHAINS[chain].name}">${CHAINS[chain].icon}</span>`).join('');
  $('#collection-display').innerHTML = statues;
  const event = getSeasonalEvent();
  const eventButton = $('#event-mini');
  if (eventButton) {
    eventButton.hidden = !event;
    if (event) eventButton.textContent = `${event.emoji} ${event.name}`;
  }
  const cafeName = String(state.cafeName || 'غذامذا');
  const cafeNameDisplay = $('#cafe-name-display');
  const cafeNameCurrent = $('#cafe-name-current');
  if (cafeNameDisplay) cafeNameDisplay.textContent = cafeName;
  if (cafeNameCurrent) cafeNameCurrent.textContent = cafeName;
  const cafeNameButton = $('#cafe-name-button');
  const cafeNameStatus = $('#cafe-name-status');
  const cafeNameUnlocked = state.level >= CAFE_NAME_UNLOCK_LEVEL;
  if (cafeNameButton) cafeNameButton.textContent = cafeNameUnlocked ? 'انتخاب نام' : `سطح ${formatFa(CAFE_NAME_UNLOCK_LEVEL)}`;
  if (cafeNameStatus) cafeNameStatus.textContent = cafeNameUnlocked ? 'اسم مغازه‌ات رو هر زمان خواستی تغییر بده.' : `با رسیدن به سطح ${formatFa(CAFE_NAME_UNLOCK_LEVEL)} تابلوی اختصاصی کافه باز می‌شه.`;
  const todayClaimed = state.daily?.lastClaim === localDateKey();
  const dailyStatus = $('#home-daily-status');
  const dailyButton = $('#home-daily-button');
  if (dailyStatus) dailyStatus.textContent = todayClaimed ? `جایزه روز ${formatFa(state.daily.nextDay === 1 ? 7 : state.daily.nextDay - 1)} رو گرفتی؛ فردا دوباره سر بزن.` : `روز ${formatFa(state.daily.nextDay)} از ۷ · جایزه‌ات آماده دریافت است.`;
  if (dailyButton) dailyButton.textContent = todayClaimed ? 'مشاهده چرخه' : 'دریافت هدیه';
  const orderReady = state.orders.some((order) => canFulfillOrder(state, order)) || Boolean(state.courierOrder && canFulfillOrder(state, state.courierOrder));
  $('#home-order-dot')?.classList.toggle('show', orderReady);
  const eventTile = $('#more-event-tile');
  if (eventTile) eventTile.hidden = !event;
}
function renderRegionBuild() {
  const region = currentRegion();
  const panel = $('#region-build-panel');
  if (!panel) return;
  const built = Math.min(state.regionProgress, region.builds.length);
  const items = region.builds.map((name, index) => `<div class="build-step ${index < built ? 'done' : index === built ? 'current' : ''}"><span>${index < built ? '✓' : formatFa(index + 1)}</span><div class="build-step-copy"><b>${name}</b><small>${index < built ? 'آماده بهره‌برداری' : index === built ? 'مرحله بعدی' : 'در مراحل بعدی'}</small></div></div>`).join('');
  const stage = Math.min(4, Math.floor((built / region.goal) * 4));
  const building = `<div class="build-visual stage-${stage}" aria-label="نمای پیشرفت کافه غذامذا"><img src="assets/regions/${region.id}-scene.webp" alt="نمای توسعه‌یافته ${region.name} غذامذا" loading="lazy" decoding="async"><div class="build-visual-shade"></div><span class="build-stage-pill">${stage===4?'بخش آماده بهره‌برداری ✓':stage===0?'شروع راه‌اندازی':`مرحله ${formatFa(stage)} از ۴`}</span><div class="build-visual-sparkles" aria-hidden="true">✦ ✧ ✦</div></div>`
  panel.innerHTML = `<div class="section-heading"><div><span class="eyebrow">توسعه کسب‌وکار</span><h3>راه‌اندازی ${region.name}</h3></div><span class="build-count">${formatFa(built)} / ${formatFa(region.goal)}</span></div>${building}<div class="build-steps">${items}</div>`;
}
function renderCafeHomeCard() {
  const count = state.cafe?.items?.length || 0;
  const placed = (state.cafe?.items || []).filter((item) => item.placed).length;
  const score = getCafeDecorationScore(state);
  const rating = getCafeRating(score);
  const countNode = $('#home-cafe-item-count');
  const ratingNode = $('#home-cafe-rating');
  const summaryNode = $('#home-cafe-summary');
  if (countNode) countNode.textContent = `${formatFa(count)} وسیله`;
  if (ratingNode) ratingNode.textContent = `★ ${rating.title}`;
  if (summaryNode) summaryNode.textContent = `${formatFa(placed)} وسیله در سالن چیده شده؛ با درآمد سفارش‌ها کافه‌ات رو گسترش بده.`;
}

function cafeEquipmentArt(def, item) {
  const safeId = String(item.instanceId).replace(/[^a-zA-Z0-9_-]/g, '');
  const gold = item.level >= 3 ? '#d5b16b' : item.level === 2 ? '#9eb6a4' : '#c9b18a';
  const body = {
    espresso: `<rect x="22" y="25" width="56" height="42" rx="8" fill="url(#${safeId}-metal)"/><rect x="27" y="18" width="46" height="12" rx="4" fill="#45524b"/><rect x="31" y="34" width="38" height="10" rx="3" fill="#263831"/><circle cx="40" cy="39" r="3" fill="#e6c27b"/><circle cx="60" cy="39" r="3" fill="#e6c27b"/><path d="M37 46V54M63 46V54M35 55H65" stroke="#e9d8b8" stroke-width="3" stroke-linecap="round"/><path d="M35 63H65" stroke="#36433c" stroke-width="4" stroke-linecap="round"/><rect x="36" y="59" width="10" height="9" rx="2" fill="#f2e7d2"/><rect x="54" y="59" width="10" height="9" rx="2" fill="#f2e7d2"/>`,
    grinder: `<path d="M35 23H65L70 48H30Z" fill="#51665b"/><path d="M38 23Q50 11 62 23V32H38Z" fill="#b8c5b5"/><rect x="39" y="47" width="22" height="22" rx="5" fill="url(#${safeId}-metal)"/><rect x="44" y="54" width="12" height="7" rx="2" fill="#273830"/><path d="M31 70H69" stroke="#37473e" stroke-width="4" stroke-linecap="round"/>`,
    counter: `<path d="M13 35L50 22L87 35V70H13Z" fill="url(#${safeId}-wood)"/><path d="M13 35L50 22L87 35L50 48Z" fill="#b88a5f"/><path d="M20 46L50 58L80 46V68L50 79L20 68Z" fill="#76503a"/><path d="M30 50V67M69 51V67" stroke="#d5b28a" stroke-width="3"/><rect x="39" y="58" width="22" height="12" rx="2" fill="#4b3529"/>`,
    table: `<ellipse cx="50" cy="40" rx="34" ry="13" fill="#e0bb8b"/><path d="M25 42L50 52L75 42" fill="none" stroke="#8a6040" stroke-width="4"/><path d="M38 49L34 73M62 49L66 73" stroke="#6e4a32" stroke-width="6" stroke-linecap="round"/><ellipse cx="50" cy="75" rx="24" ry="5" fill="#4c382d" opacity=".18"/>`,
    chair: `<path d="M31 22Q31 17 37 17H63Q69 17 69 23V48H31Z" fill="#9a6946"/><path d="M31 43H69V56H31Z" fill="#d5b48b"/><path d="M35 56L31 76M65 56L69 76" stroke="#704a32" stroke-width="5" stroke-linecap="round"/><path d="M36 22V42M64 22V42" stroke="#e5c69a" stroke-opacity=".48" stroke-width="3"/>`,
    stool: `<path d="M29 27Q50 18 71 27L66 39H34Z" fill="#b38b58"/><path d="M50 39V71M36 70H64M50 51L33 59M50 51L67 59" stroke="#6b4a32" stroke-width="5" stroke-linecap="round"/>`,
    sofa: `<path d="M20 43Q20 30 31 30H69Q80 30 80 43V66H20Z" fill="#698d7b"/><rect x="15" y="43" width="70" height="24" rx="8" fill="#93ae9b"/><path d="M29 44V64M71 44V64" stroke="#d8e0cb" stroke-opacity=".55" stroke-width="3"/><path d="M25 66L23 76M75 66L77 76" stroke="#594438" stroke-width="5" stroke-linecap="round"/>`,
    fridge: `<rect x="29" y="12" width="42" height="65" rx="7" fill="url(#${safeId}-metal)"/><path d="M29 43H71" stroke="#59685f" stroke-width="3"/><path d="M63 24V37M63 50V65" stroke="#6e7c72" stroke-width="3" stroke-linecap="round"/><rect x="34" y="18" width="32" height="20" rx="3" fill="#dce7dc" opacity=".3"/>`,
    'fridge-glass': `<rect x="24" y="13" width="52" height="64" rx="6" fill="#718f87"/><rect x="29" y="18" width="42" height="54" rx="4" fill="#cfe2d7" opacity=".72"/><path d="M30 38H70M30 55H70" stroke="#54766b" stroke-width="3"/><path d="M39 27H49M54 27H63" stroke="#f7e4ba" stroke-width="7" stroke-linecap="round"/>`,
    oven: `<rect x="22" y="18" width="56" height="51" rx="7" fill="url(#${safeId}-metal)"/><rect x="29" y="32" width="42" height="29" rx="4" fill="#32463d"/><rect x="34" y="37" width="32" height="18" rx="3" fill="#d7b985" opacity=".5"/><circle cx="35" cy="25" r="3" fill="#d8b56e"/><circle cx="50" cy="25" r="3" fill="#d8b56e"/><circle cx="65" cy="25" r="3" fill="#d8b56e"/>`,
    mixer: `<path d="M31 18H69L65 32H35Z" fill="#c3d0c4"/><path d="M35 32Q28 52 50 61Q72 52 65 32Z" fill="#9eb2a5"/><path d="M50 12V43" stroke="#68796e" stroke-width="5" stroke-linecap="round"/><path d="M30 67H70" stroke="#77614a" stroke-width="7" stroke-linecap="round"/>`,
    display: `<path d="M18 30L50 17L82 30V67H18Z" fill="#9b704d"/><path d="M22 30L50 22L78 30V58H22Z" fill="#d4e5d8" fill-opacity=".78" stroke="#f5ebd6" stroke-width="3"/><path d="M22 45H78" stroke="#8e6648" stroke-width="3"/><circle cx="36" cy="39" r="5" fill="#c68c5c"/><circle cx="54" cy="39" r="5" fill="#e8cb91"/><circle cx="66" cy="51" r="5" fill="#9eaa79"/>`,
    plant: `<path d="M30 51H70L64 76H36Z" fill="#b5764c"/><path d="M50 52Q26 38 29 18Q47 20 50 42Q53 18 72 14Q77 39 52 51" fill="#628d6d"/><path d="M50 53Q38 27 50 11Q65 27 50 53" fill="#8eb38b"/><path d="M50 50V20" stroke="#547a5e" stroke-width="3"/>`,
    painting: `<rect x="19" y="15" width="62" height="55" rx="4" fill="#9a704a"/><rect x="25" y="21" width="50" height="43" rx="2" fill="#e6d9bf"/><path d="M27 58L43 36L53 47L63 30L73 58Z" fill="#8ba18a"/><circle cx="61" cy="30" r="5" fill="#d6aa66"/>`,
    lamp: `<path d="M50 8V28" stroke="#5d4b37" stroke-width="4"/><path d="M24 28Q50 45 76 28L68 49H32Z" fill="#d5b16e"/><path d="M35 51Q50 42 65 51" fill="none" stroke="#fff0c8" stroke-width="5"/><path d="M38 54L50 78L62 54" fill="#ffe3a2" opacity=".3"/>`,
    tea: `<path d="M31 33Q50 21 69 33L65 61Q50 73 35 61Z" fill="#d7b985"/><path d="M69 39Q87 35 82 51Q79 60 66 55" fill="none" stroke="#946c45" stroke-width="6"/><path d="M35 32Q50 19 65 32" fill="none" stroke="#f5e1bd" stroke-width="4"/><path d="M45 18Q38 10 46 5M55 18Q62 10 54 5" fill="none" stroke="#e3e3d1" stroke-width="3" stroke-linecap="round"/>`,
    cash: `<rect x="20" y="31" width="60" height="37" rx="6" fill="#5b776a"/><rect x="29" y="19" width="42" height="19" rx="3" fill="#253a31"/><rect x="34" y="23" width="32" height="10" rx="2" fill="#a8d0b5"/><path d="M27 48H73" stroke="#d9c18e" stroke-width="3"/><circle cx="39" cy="57" r="3" fill="#f0d7a4"/><circle cx="50" cy="57" r="3" fill="#f0d7a4"/><circle cx="61" cy="57" r="3" fill="#f0d7a4"/>`,
    sign: `<rect x="19" y="14" width="62" height="57" rx="5" fill="#674a34"/><rect x="24" y="19" width="52" height="47" rx="3" fill="#273a30"/><path d="M33 31H67M33 42H63M33 53H58" stroke="#e6c98f" stroke-width="4" stroke-linecap="round"/>`,
    bar: `<path d="M13 31L50 18L87 31V68H13Z" fill="#647c6c"/><path d="M13 31L50 18L87 31L50 44Z" fill="#d9c09a"/><path d="M24 47H76V63H24Z" fill="#2e4539"/><path d="M33 50V62M50 50V62M67 50V62" stroke="#c29b64" stroke-width="3"/>`,
    grill: `<rect x="21" y="28" width="58" height="38" rx="7" fill="#555e55"/><path d="M27 37H73M27 45H73M27 53H73" stroke="#d1ad71" stroke-width="4"/><path d="M31 66L27 76M69 66L73 76" stroke="#4b3b2d" stroke-width="5"/>`,
    'kitchen-line': `<rect x="12" y="32" width="76" height="37" rx="6" fill="#74867a"/><path d="M20 38H80" stroke="#e0c596" stroke-width="5"/><circle cx="31" cy="52" r="8" fill="#394a40"/><circle cx="52" cy="52" r="8" fill="#394a40"/><rect x="68" y="45" width="12" height="18" rx="2" fill="#cfdbd0"/>`,
    'coffee-pot': `<path d="M30 27H70L65 63Q50 73 35 63Z" fill="#d9c6a5"/><path d="M70 37Q87 34 83 49Q80 57 67 54" fill="none" stroke="#916b45" stroke-width="5"/><path d="M39 22Q50 12 61 22" fill="none" stroke="#7d5b3e" stroke-width="4"/>`,
    hood: `<path d="M21 25H79L70 45H30Z" fill="#9ca99e"/><rect x="30" y="45" width="40" height="23" rx="3" fill="#65776b"/><path d="M39 68V77M61 68V77" stroke="#526258" stroke-width="4"/>`,
    fryer: `<rect x="24" y="23" width="52" height="48" rx="7" fill="#8b9b8d"/><rect x="30" y="31" width="18" height="20" rx="3" fill="#3a5145"/><rect x="52" y="31" width="18" height="20" rx="3" fill="#3a5145"/><path d="M32 57H68" stroke="#e6c98f" stroke-width="4"/>`,
    'ice-maker': `<rect x="25" y="17" width="50" height="57" rx="6" fill="#89a89f"/><rect x="31" y="23" width="38" height="20" rx="3" fill="#e1efeb"/><path d="M34 53L42 47L50 55L59 48L67 55" fill="none" stroke="#d9f3f5" stroke-width="5"/><path d="M38 64H62" stroke="#536e65" stroke-width="3"/>`,
    blender: `<path d="M37 18H63L68 49H32Z" fill="#cce1d8" fill-opacity=".8" stroke="#688779" stroke-width="3"/><rect x="30" y="51" width="40" height="17" rx="5" fill="#547b68"/><path d="M40 23L60 42" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`,
    sconce: `<path d="M50 10V27" stroke="#b68c55" stroke-width="5"/><path d="M29 30Q50 47 71 30L63 49H37Z" fill="#e8c986"/><circle cx="50" cy="52" r="5" fill="#fff1c8"/>`,
    chandelier: `<path d="M50 8V28M25 25L50 42L75 25" fill="none" stroke="#9b7748" stroke-width="4"/><path d="M24 25L16 43H32ZM50 42L40 61H60ZM76 25L68 43H84Z" fill="#e7c57f"/><circle cx="50" cy="70" r="5" fill="#fff0c8"/>`,
    neon: `<rect x="18" y="17" width="64" height="50" rx="8" fill="#273c32" stroke="#e5c27b" stroke-width="3"/><path d="M31 43Q39 29 47 43T64 43" fill="none" stroke="#f3c7a2" stroke-width="5" stroke-linecap="round"/>`,
    clock: `<circle cx="50" cy="43" r="29" fill="#f0dfc1" stroke="#8f6947" stroke-width="7"/><path d="M50 24V44L64 51" fill="none" stroke="#674b36" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="43" r="3" fill="#674b36"/>`,
    vase: `<path d="M39 22H61L58 34Q77 52 63 72H37Q23 52 42 34Z" fill="#bc825a"/><path d="M44 21H56" stroke="#e4c49a" stroke-width="4"/><path d="M50 34V10M50 18Q35 17 34 7M50 21Q65 20 68 8" stroke="#698c68" stroke-width="4" stroke-linecap="round"/>`,
    shelf: `<path d="M20 18H80V70H20Z" fill="#8e6949"/><path d="M24 39H76M24 56H76" stroke="#d7b48b" stroke-width="5"/><path d="M33 24V36M48 24V36M64 24V36M35 42V53M60 42V53" stroke="#d9e2d4" stroke-width="8" stroke-linecap="round"/>`,
    booth: `<path d="M17 38Q17 22 32 22H68Q83 22 83 38V62H17Z" fill="#8d6951"/><path d="M23 41H77V62H23Z" fill="#c29a73"/><path d="M28 62L25 76M72 62L75 76" stroke="#594437" stroke-width="5"/>`,
    stool: `<ellipse cx="50" cy="29" rx="22" ry="9" fill="#d0a873"/><path d="M50 38V73M36 73H64" stroke="#6d4e36" stroke-width="5" stroke-linecap="round"/>`,
    dishwasher: `<rect x="24" y="18" width="52" height="54" rx="5" fill="#9eaea3"/><rect x="30" y="26" width="40" height="31" rx="3" fill="#385449"/><path d="M34 33H66M34 40H66" stroke="#a8c9b9" stroke-width="4"/><circle cx="50" cy="64" r="3" fill="#e6cb8f"/>`,
    dispenser: `<rect x="33" y="20" width="34" height="51" rx="7" fill="#e4e6d8"/><rect x="37" y="9" width="26" height="22" rx="8" fill="#b7d4ca"/><path d="M43 40H57M50 31V46" stroke="#688c80" stroke-width="4"/>`,
    fountain: `<path d="M20 61Q50 42 80 61V72H20Z" fill="#a7c7bb"/><path d="M50 54Q31 37 50 18Q69 37 50 54Z" fill="#86b9ae"/><path d="M50 54V24M42 46Q31 35 38 27M58 46Q69 35 62 27" fill="none" stroke="#e6f4eb" stroke-width="4"/>`,
    sculpture: `<path d="M50 14Q73 25 61 45L75 65H25L39 45Q27 25 50 14Z" fill="#c9a46c"/><path d="M32 70H68" stroke="#6f5540" stroke-width="6" stroke-linecap="round"/>`,
    proofer: `<rect x="24" y="15" width="52" height="58" rx="6" fill="#9aa99d"/><rect x="31" y="22" width="38" height="39" rx="3" fill="#40564a"/><circle cx="40" cy="67" r="2.5" fill="#e8cb8c"/><circle cx="60" cy="67" r="2.5" fill="#e8cb8c"/>`,
  }[def.kind] || `<rect x="22" y="19" width="56" height="52" rx="10" fill="url(#${safeId}-metal)"/><text x="50" y="53" text-anchor="middle" font-size="26">${def.icon}</text>`;
  const premiumDetails = item.level >= 4
    ? '<path d="M14 16H86M18 20V72M82 20V72" stroke="#f1d58f" stroke-width="3" stroke-linecap="round" opacity=".95"/><path d="M50 3L55 12L65 13L58 21L60 31L50 26L40 31L42 21L35 13L45 12Z" fill="#f7dfa1" stroke="#9c7744" stroke-width="1"/><circle cx="50" cy="45" r="3" fill="#fff2c7"/>'
    : item.level === 3
      ? '<path d="M18 18H82M22 22V68M78 22V68" stroke="#e7c77f" stroke-width="2.5" stroke-linecap="round" opacity=".9"/><path d="M50 4L54 11L62 12L56 18L58 26L50 22L42 26L44 18L38 12L46 11Z" fill="#f1d58f" stroke="#9c7744" stroke-width="1"/>'
    : item.level === 2
      ? '<path d="M23 27H77M23 68H77" stroke="#d9bd80" stroke-width="2" stroke-linecap="round" opacity=".85"/>'
      : '';
  return `<svg viewBox="0 0 100 88" aria-hidden="true" focusable="false"><defs><linearGradient id="${safeId}-metal" x2="1" y2="1"><stop stop-color="#e4e7da"/><stop offset=".48" stop-color="#95a69a"/><stop offset="1" stop-color="#566b5d"/></linearGradient><linearGradient id="${safeId}-wood" x2="0" y2="1"><stop stop-color="#d4ac7d"/><stop offset="1" stop-color="#785037"/></linearGradient></defs><ellipse cx="50" cy="78" rx="34" ry="6" fill="#1c2822" opacity=".28"/>${body}${premiumDetails}<path d="M8 80H92" stroke="${gold}" stroke-opacity=".65" stroke-width="1.5" stroke-linecap="round"/></svg>`;
}

function renderCafeObjects() {
  const root = $('#cafe-scene-objects');
  if (!root) return;
  const placed = (state.cafe?.items || []).filter((item) => item.placed);
  const groups = CAFE_CATEGORIES.map((category) => {
    const items = placed.filter((item) => getCafeDefinition(item.sku)?.category === category.id);
    if (!items.length) return '';
    const cards = items.map((item) => {
      const def = getCafeDefinition(item.sku);
      if (!def) return '';
      const selected = cafeSelectedId === item.instanceId;
      const nextCost = cafeUpgradeCost(state, item.instanceId);
      return `<button type="button" class="cafe-equipment-card level-${item.level} ${selected ? 'selected' : ''}" data-action="cafe-select" data-cafe-id="${escapeHtml(item.instanceId)}" aria-label="${escapeHtml(def.name)}، سطح ${formatFa(item.level)}، مشاهده جزئیات">
        <span class="cafe-equipment-art">${cafeEquipmentArt(def, item)}</span>
        <span class="cafe-equipment-copy"><b>${escapeHtml(def.name)}</b><small>سطح ${formatFa(item.level)} از ${formatFa(def.maxLevel)}</small><span class="cafe-level-track"><i style="width:${Math.round(item.level / def.maxLevel * 100)}%"></i></span></span>
        <span class="cafe-equipment-action">${nextCost === null ? 'تکمیل' : `ارتقا · ${formatCashHud(nextCost)}`}</span>
      </button>`;
    }).join('');
    return `<section class="cafe-zone-group" aria-label="${category.name}"><header><span class="cafe-zone-icon">${category.icon}</span><div><b>${category.name}</b><small>${formatFa(items.length)} وسیله فعال در این بخش</small></div><span class="cafe-zone-count">${formatFa(items.length)}</span></header><div class="cafe-equipment-grid">${cards}</div></section>`;
  }).join('');
  root.innerHTML = groups || `<div class="cafe-empty-state"><span>🏡</span><b>کافه هنوز تجهیز نشده</b><small>از فروشگاه اولین وسیله‌ات را انتخاب کن.</small></div>`;
  const empty = $('#cafe-scene-empty');
  if (empty) empty.hidden = placed.length > 0;
  const grid = $('#cafe-room-grid');
  if (grid) grid.hidden = true;
  const editButton = $('#cafe-edit-button');
  if (editButton) editButton.hidden = true;
  const hint = $('#cafe-layout-hint');
  if (hint) hint.textContent = 'هر بخش کافه تجهیزات مستقل دارد؛ وسیله را انتخاب کن تا ارتقا، ارزش دکور و جزئیات آن را ببینی.';
}
function renderCafeStore() {
  const root = $('#cafe-store-panel');
  if (!root) return;
  const category = CAFE_CATEGORIES.find((entry) => entry.id === cafeCategory) || CAFE_CATEGORIES[0];
  const tabs = CAFE_CATEGORIES.map((entry) => `<button type="button" class="cafe-category-tab ${entry.id === cafeCategory ? 'active' : ''}" data-action="cafe-category" data-category="${entry.id}"><span>${entry.icon}</span><b>${entry.name}</b></button>`).join('');
  const cards = CAFE_CATALOG.filter((entry) => entry.category === cafeCategory).map((entry) => {
    const owned = state.cafe.items.filter((item) => item.sku === entry.id);
    const cost = cafePurchaseCost(state, entry.id);
    const locked = state.level < entry.unlockLevel;
    const full = state.cafe.items.length >= CAFE_MAX_OWNED;
    const noFunds = cost !== null && state.coins < cost;
    const unavailable = locked || cost === null || full || noFunds;
    const status = locked ? `باز شدن در سطح ${formatFa(entry.unlockLevel)}` : cost === null ? 'تعداد کامل شده' : full ? `انبار پر است · سقف ${formatFa(CAFE_MAX_OWNED)}` : noFunds ? `سکه کم داری · ${formatCashHud(cost)} لازم است` : `🪙 ${formatCashHud(cost)} سکه`;
    const art = cafeEquipmentArt(entry, { instanceId: `catalog-${entry.id}`, level: 1 });
    return `<article class="cafe-product-card ${locked ? 'locked' : ''}"><div class="cafe-product-art kind-${entry.kind}">${art}<small>★ ${formatFa(entry.prestige)}</small></div><div class="cafe-product-copy"><b>${entry.name}</b><p>${entry.description}</p><small>${owned.length ? `موجودی: ${formatFa(owned.length)} از ${formatFa(entry.maxOwned)}` : `بازشدن: سطح ${formatFa(entry.unlockLevel)}`}</small></div><div class="cafe-product-actions"><strong class="${noFunds ? 'is-unaffordable' : ''}">${status}</strong><button type="button" class="cafe-buy-coin" data-action="cafe-buy" data-sku="${entry.id}" ${unavailable ? 'disabled' : ''}>${locked ? 'قفل' : cost === null ? 'تکمیل' : noFunds ? 'سکه کم داری' : 'خرید با سکه'}</button><button type="button" class="cafe-buy-cash" disabled aria-disabled="true" title="درگاه پرداخت هنوز به بازی متصل نشده است.">خرید ریالی · به‌زودی</button></div></article>`;
  }).join('');
  root.hidden = cafePanel !== 'shop';
  root.innerHTML = `<header class="cafe-panel-heading"><div><span class="eyebrow">فروشگاه شعبه</span><h3>تجهیزات و دکور کافه</h3><p>${category.description}</p></div><button type="button" class="cafe-panel-close" data-action="cafe-close-panel" aria-label="بستن فروشگاه">×</button></header><nav class="cafe-category-tabs" aria-label="دسته‌بندی تجهیزات">${tabs}</nav><div class="cafe-products-grid">${cards}</div><p class="cafe-payment-note">🪙 خرید با سکه در همین نسخه فعال است. پرداخت ریالی پس از اتصال امن درگاه و تأیید خرید سمت سرور فعال خواهد شد؛ فعلاً هیچ پرداخت واقعی انجام نمی‌شود.</p>`;
}

function renderCafeInventory() {
  const root = $('#cafe-inventory-panel');
  if (!root) return;
  const stored = state.cafe.items.filter((item) => !item.placed);
  const cards = stored.map((item) => {
    const def = getCafeDefinition(item.sku);
    if (!def) return '';
    return `<article class="cafe-inventory-card"><span>${def.icon}</span><div><b>${def.name}</b><small>سطح ${formatFa(item.level)} · آمادهٔ چیدمان</small></div><button type="button" data-action="cafe-place-item" data-cafe-id="${item.instanceId}">قرار دادن در سالن</button></article>`;
  }).join('');
  root.hidden = cafePanel !== 'inventory';
  root.innerHTML = `<header class="cafe-panel-heading"><div><span class="eyebrow">وسایل خریداری‌شده</span><h3>انبار مغازه</h3><p>${formatFa(stored.length)} وسیله هنوز در سالن چیده نشده.</p></div><button type="button" class="cafe-panel-close" data-action="cafe-close-panel" aria-label="بستن انبار">×</button></header>${stored.length ? `<div class="cafe-inventory-list">${cards}</div>` : '<div class="cafe-empty-state"><span>📦</span><b>انبارت خالیه</b><small>وقتی وسیله‌ای بخری ولی فضای سالن پر باشه، اینجا قرار می‌گیره.</small></div>'}`;
}

function renderCafePage() {
  if (!$('#page-cafe')) return;
  const score = getCafeDecorationScore(state);
  const rating = getCafeRating(score);
  const placed = state.cafe.items.filter((item) => item.placed).length;
  const stored = state.cafe.items.length - placed;
  const values = {
    '#cafe-room-name': state.cafeName || 'غذامذا',
    '#cafe-room-placed': `${formatFa(placed)} / ${formatFa(CAFE_MAX_PLACED)}`,
    '#cafe-inventory-count': `${formatFa(stored)} وسیله`,
    '#cafe-rating-title': rating.title,
    '#cafe-rating-score': `${formatFa(score)} امتیاز دکور`,
    '#cafe-decoration-score': formatFa(score),
    '#cafe-operational-bonus': `+${formatFa(Math.round(getCafeOperationalBonus(state) * 100))}٪`,
  };
  for (const [selector, value] of Object.entries(values)) { const node = $(selector); if (node) node.textContent = value; }
  renderCafeObjects();
  renderCafeStore();
  renderCafeInventory();
}

function renderCafeItemDetails(instanceId) {
  const item = getCafeItem(state, instanceId);
  const def = item && getCafeDefinition(item.sku);
  if (!item || !def) return;
  const upgradeCost = cafeUpgradeCost(state, instanceId);
  const nextLevel = upgradeCost === null ? '' : `<div class="cafe-detail-upgrade"><span>ارتقا به سطح ${formatFa(item.level + 1)}</span><b>🪙 ${formatCashHud(upgradeCost)}</b></div>`;
  const footer = `${upgradeCost === null ? '<button class="secondary-btn" data-action="close">بستن</button>' : `<button class="primary-btn" data-action="cafe-upgrade" data-cafe-id="${item.instanceId}" ${state.coins < upgradeCost ? 'disabled' : ''}>ارتقا · ${formatCashHud(upgradeCost)} سکه</button>`}<button class="secondary-btn" data-action="cafe-store-item" data-cafe-id="${item.instanceId}">انتقال به انبار</button>`;
  openModal(def.name, `<div class="cafe-item-detail"><div class="cafe-item-detail-art">${cafeEquipmentArt(def, item)}</div><div class="cafe-item-detail-copy"><b>${def.name}</b><p>${def.description}</p><span>سطح فعلی: ${formatFa(item.level)} از ${formatFa(def.maxLevel)}</span><span>امتیاز دکور: ${formatFa(def.prestige * item.level)}</span></div></div>${nextLevel || '<p class="cafe-max-level-note">این وسیله به بالاترین سطح ارتقا رسیده.</p>'}<small class="cafe-detail-footnote">ارتقا فقط روی ظاهر و امتیاز دکور این شعبه اثر دارد و امتیاز رقابتی جدول برترین‌ها را افزایش نمی‌دهد.</small>`, { action: 'cafe-item', footer });
}

function renderBoard() {
  const board = $('#board');
  board.style.gridTemplateColumns = `repeat(${COLS}, minmax(0, 1fr))`;
  board.innerHTML = state.board.map((item, index) => {
    if (!item) return `<button class="board-cell empty ${selectedBoardIndex === index ? 'selected' : ''} ${lastMergedCell === index ? 'merged' : ''}" data-index="${index}" aria-label="خانه خالی" type="button"></button>`;
    const info = itemInfo(item);
    if (!info) return `<button class="board-cell empty" data-index="${index}" aria-label="خانه خالی" type="button"></button>`;
    return `<button class="board-cell filled chain-${item.chain} ${selectedBoardIndex === index ? 'selected' : ''} ${lastMergedCell === index ? 'merged' : ''}" data-index="${index}" aria-label="${info.name}، سطح ${formatFa(item.level)}" type="button"><span class="level-mark">${formatFa(item.level)}</span>${itemPicture(item)}<span class="item-name">${info.name}</span></button>`;
  }).join('');
  $('#board-occupancy').textContent = `${formatFa(state.board.length - boardSpace(state))} از ${formatFa(state.board.length)} خانه پر`;
  const selectedActions = $('#board-selected-actions');
  selectedActions.innerHTML = selectedBoardIndex !== null && state.board[selectedBoardIndex] ? `<button data-action="move-to-warehouse" data-index="${selectedBoardIndex}">📦 انتقال محصول انتخاب‌شده به انبار</button>` : '';
  renderMergeAssistant();
}
function defaultMergeAssistantTarget() {
  for (const order of state.orders || []) {
    if (order.delivered) continue;
    for (const requirement of order.requires || []) {
      if (requirement.level > 1 && CHAINS[requirement.chain] && state.level >= (CHAINS[requirement.chain].unlockLevel || 1)) {
        return `${requirement.chain}_${requirement.level}`;
      }
    }
  }
  return 'wood_2';
}
function getMergeAssistantProducts() {
  return Object.entries(CHAINS)
    .filter(([chainKey, chain]) => state.level >= (chain.unlockLevel || 1))
    .map(([chainKey, chain]) => ({
      chainKey,
      chain,
      products: chain.items.slice(1).map((row, index) => ({
        id: row[0], chain: chainKey, level: index + 2, name: row[1], emoji: row[2],
      })),
    }));
}
function renderMergeAssistant() {
  const trigger = $('#merge-assistant-toggle');
  const panel = $('#merge-assistant-panel');
  if (!trigger || !panel) return;
  panel.hidden = !mergeAssistantOpen;
  trigger.classList.toggle('is-open', mergeAssistantOpen);
  trigger.setAttribute?.('aria-expanded', mergeAssistantOpen ? 'true' : 'false');
  const availableGroups = getMergeAssistantProducts();
  const allProducts = availableGroups.flatMap((group) => group.products);
  if (!allProducts.length) return;
  if (!allProducts.some((product) => product.id === mergeAssistantTargetId)) {
    mergeAssistantTargetId = defaultMergeAssistantTarget();
    if (!allProducts.some((product) => product.id === mergeAssistantTargetId)) mergeAssistantTargetId = allProducts[0].id;
  }
  const query = String(mergeAssistantQuery || '').trim().toLocaleLowerCase('fa');
  const filteredGroups = availableGroups.map((group) => ({
    ...group,
    products: group.products.filter((product) => !query || `${product.name} ${group.chain.name}`.toLocaleLowerCase('fa').includes(query)),
  })).filter((group) => group.products.length);
  const filteredProducts = filteredGroups.flatMap((group) => group.products);
  if (query && filteredProducts.length && !filteredProducts.some((product) => product.id === mergeAssistantTargetId)) {
    mergeAssistantTargetId = filteredProducts[0].id;
  }
  const select = $('#merge-target-select');
  if (select) {
    select.innerHTML = filteredGroups.map((group) => `<optgroup label="${escapeHtml(group.chain.name)}">${group.products.map((product) => `<option value="${product.id}">${product.emoji} ${escapeHtml(product.name)}</option>`).join('')}</optgroup>`).join('');
    select.value = filteredProducts.some((product) => product.id === mergeAssistantTargetId) ? mergeAssistantTargetId : '';
    select.disabled = filteredProducts.length === 0;
  }
  const badge = $('#merge-assistant-badge');
  const result = $('#merge-assistant-result');
  if (!filteredProducts.length) {
    if (badge) badge.textContent = 'بدون نتیجه';
    if (result) result.innerHTML = '<div class="merge-assistant-empty"><b>محصولی پیدا نشد</b><p>اسم محصول یا بخشی از اسمش رو جست‌وجو کن.</p></div>';
    return;
  }
  const target = allProducts.find((product) => product.id === mergeAssistantTargetId) || filteredProducts[0];
  const goal = itemInfo({ chain: target.chain, level: target.level });
  // Work from the lowest available ingredient upward, so the assistant can guide a player
  // through several merge stages instead of stopping when the target's immediate ingredient is absent.
  const steps = Array.from({ length: target.level - 1 }, (_, index) => index + 1).map((level) => ({
    level,
    pairs: findMergePairs(state, target.chain, level),
    boardCount: state.board.filter((item) => item?.chain === target.chain && item.level === level && item.locked !== true && item.reserved !== true && !item.reservedBy).length,
    warehouseCount: state.inventory.filter((item) => item?.chain === target.chain && item.level === level).length,
  }));
  const nextStep = steps.find((step) => step.pairs.length)
    || steps.find((step) => step.boardCount + step.warehouseCount > 0)
    || steps[steps.length - 1];
  if (!nextStep || !goal) return;
  const ingredient = itemInfo({ chain: target.chain, level: nextStep.level });
  const output = itemInfo({ chain: target.chain, level: nextStep.level + 1 });
  const pairs = nextStep.pairs;
  const boardCount = nextStep.boardCount;
  const warehouseCount = nextStep.warehouseCount;
  if (badge) badge.textContent = pairs.length ? `${formatFa(pairs.length)} جفت آماده` : `${formatFa(boardCount)}/۲ روی تخته`;
  if (!result || !ingredient || !output) return;
  const recipe = `<div class="merge-goal-line"><span>هدف نهایی</span><b>${escapeHtml(goal.name)}</b><span>سطح ${formatFa(target.level)}</span></div><div class="merge-recipe-flow">
    <div class="merge-recipe-step"><span class="merge-recipe-kicker">مرحلهٔ بعد · ۲ محصول</span><div class="merge-recipe-product">${itemPicture(ingredient, 'merge-recipe-art')}<span class="merge-recipe-qty">× ۲</span></div><b>${escapeHtml(ingredient.name)}</b><small>دو محصول یکسان</small></div>
    <span class="merge-recipe-arrow" aria-hidden="true">←</span>
    <div class="merge-recipe-step merge-recipe-output"><span class="merge-recipe-kicker">ساخته می‌شود</span><div class="merge-recipe-product">${itemPicture(output, 'merge-recipe-art')}</div><b>${escapeHtml(output.name)}</b><small>سطح ${formatFa(nextStep.level + 1)}</small></div>
  </div>`;
  const path = steps.map((step) => {
    const info = itemInfo({ chain: target.chain, level: step.level });
    const available = step.boardCount + step.warehouseCount;
    const isCurrent = step.level === nextStep.level;
    return `<span class="merge-path-step ${isCurrent ? 'current' : available >= 2 ? 'ready' : ''}" title="${escapeHtml(info?.name || '')}"><b>${formatFa(step.level)}</b><small>${formatFa(available)}</small></span>`;
  }).join('');
  const status = pairs.length
    ? `<div class="merge-assistant-status is-ready"><span class="merge-status-dot"></span><span><b>${formatFa(pairs.length)} جفت آمادهٔ ادغام</b><br>در این مرحله ${formatFa(boardCount)} عدد ${escapeHtml(ingredient.name)} روی تخته داری؛ هر جفت یک ${escapeHtml(output.name)} می‌سازه.</span></div>
      <div class="merge-assistant-actions"><button class="merge-assistant-do" data-action="merge-pair" data-from="${pairs[0][0]}" data-to="${pairs[0][1]}">ادغام یک جفت</button>${pairs.length > 1 ? `<button class="merge-assistant-bulk" data-action="merge-pairs" data-chain="${target.chain}" data-level="${nextStep.level}">ادغام همهٔ ${formatFa(pairs.length)} جفت</button>` : ''}</div>
      <small class="merge-assistant-note">ادغام گروهی فقط جفت‌های دقیقاً مشابهِ همین زنجیره و همین سطح را ترکیب می‌کند؛ هیچ محصولی از انبار یا سفارش‌ها مصرف نمی‌شود.</small>`
    : `<div class="merge-assistant-status"><span class="merge-status-dot is-waiting"></span><span>برای ساخت ${escapeHtml(output.name)}، دو محصول ${escapeHtml(ingredient.name)} در این مرحله لازم است.</span></div><div class="merge-assistant-counts"><span>روی تخته: <b>${formatFa(boardCount)} عدد</b></span><span>داخل انبار: <b>${formatFa(warehouseCount)} عدد</b></span></div>${warehouseCount ? '<small class="merge-assistant-note">محصول‌های انبار را به تخته برگردان تا در ادغام شرکت کنند.</small>' : '<small class="merge-assistant-note">از ایستگاه مربوطه محصول بگیر یا مرحله‌های قبلی زنجیره را بساز.</small>'}`;
  result.innerHTML = `${recipe}<div class="merge-assistant-path"><span>مسیر ساخت محصول</span><div class="merge-path-steps">${path}</div></div>${status}`;
}

function renderGenerators() {
  syncGeneratorProduction(state);
  const now = Date.now();
  $('#generators').innerHTML = Object.entries(state.generators).filter(([chain]) => (CHAINS[chain]?.generatorUnlockLevel || 1) <= state.level).map(([chain, generator]) => {
    const info = CHAINS[chain];
    const remaining = Math.max(0, generator.readyAt - now);
    const stored = generator.stored || 0;
    const ready = stored > 0;
    const full = boardSpace(state) <= 0;
    const speedCoin = Math.max(10_000, Math.ceil(remaining / 60_000) * 10_000);
    const speedGem = Math.max(1, Math.ceil(remaining / 120_000));
    const upgradeCost = generatorUpgradeCost(state, chain);
    return `<div class="generator-card ${ready && !full ? 'ready' : ''}">
      <span class="generator-emoji">${itemPicture({chain, level:1}, 'generator-art')}</span><b>${generator.label}</b>
      <span class="generator-level">سطح دستگاه ${formatFa(generator.level || 1)} از ۵</span>
      <small>${ready ? `${formatFa(stored)} محصول آماده` : `تولید بعدی: ${formatDuration(remaining)}`}</small>
      <div class="generator-stock"><i style="width:${stored / (generator.maxStored || 4) * 100}%"></i></div>
      <button data-action="spawn" data-chain="${chain}" ${!ready || full ? 'disabled' : ''}>${ready ? 'دریافت محصول' : 'در حال تولید'}</button>
      ${!ready ? `<div class="speed-actions"><button data-action="speed-generator" data-chain="${chain}" data-currency="coins">🪙 ${formatCashHud(speedCoin)} سکه</button><button data-action="speed-generator" data-chain="${chain}" data-currency="gems">💎 ${formatFa(speedGem)}</button></div>` : ''}
      <button class="generator-upgrade" data-action="upgrade-generator" data-chain="${chain}" ${upgradeCost === null ? 'disabled' : ''}>${upgradeCost === null ? 'بالاترین سطح ✓' : `⬆ ارتقا · ${formatCashHud(upgradeCost)} سکه`}</button>
      <small class="generator-chain"><span class="generator-chain-name">${info.name}</span><span class="generator-storage">ذخیره ${formatFa(stored)}/${formatFa(generator.maxStored || 4)}</span></small>
    </div>`;
  }).join('');
}
function render() {
  renderHud(); renderTown(); renderBoard(); renderGenerators(); renderRegionBuild();
  if (currentMainPage === 'orders') renderOrderList();
  saveState();
}
function openModal(title, body, options = {}) {
  currentModal = options.action || 'modal';
  const root = $('#overlay-root');
  root.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
    <header class="modal-head"><div class="modal-title-group"><h2>${escapeHtml(title)}</h2>${options.action === 'tutorial' ? '<button class="tutorial-toggle" data-action="tutorial-toggle" type="button" aria-label="جمع یا باز کردن آموزش" title="جمع یا باز کردن آموزش"><span aria-hidden="true">⌄</span></button>' : ''}</div>
      <div class="modal-head-tools"><div class="modal-wallet"><span>${moneyPhrase(state.coins, "🪙")}</span><span>💎 ${formatFa(state.gems)}</span></div>
      ${options.hideClose ? '' : '<button class="close-btn" data-action="close" aria-label="بستن" type="button">×</button>'}</div>
    </header>
    <div class="modal-body">${body}</div>
    ${options.footer ? `<footer class="modal-foot">${options.footer}</footer>` : ''}
  </section>`;
  $('#overlay-root').onclick = (event) => { if (event.target === root && currentModal !== 'tutorial' && !options.lock) closeModal(); };
  if (options.action === 'tutorial') { root.dataset.tutorialOpen = 'true'; root.dataset.tutorialCollapsed = tutorialCollapsed ? 'true' : 'false'; } else { delete root.dataset.tutorialOpen; delete root.dataset.tutorialCollapsed; }
}
function closeModal() {
  const wasTutorial = currentModal === 'tutorial';
  if (currentModal === 'merge-batch') pendingMergeBatch = null;
  if (leaderboardCountdownTimer) { clearInterval(leaderboardCountdownTimer); leaderboardCountdownTimer = null; }
  $('#overlay-root').innerHTML = '';
  delete $('#overlay-root').dataset.tutorialOpen;
  delete $('#overlay-root').dataset.tutorialCollapsed;
  tutorialCollapsed = false;
  currentModal = null;
  if (wasTutorial && !state.tutorial.completed) { state.tutorial.paused = true; saveState(); }
  activeNav(currentMainPage);
  if (selectedBoardIndex !== null) renderBoard();
}

function recipeHint(chain, level) {
  const chainData = CHAINS[chain];
  if (!chainData) return 'از ایستگاه مربوطه بگیر.';
  if (level <= 1) return `از ایستگاه ${chainData.name} بگیر.`;
  const previous = chainData.items[level - 2]?.[1] || 'محصول قبلی';
  const current = chainData.items[level - 1]?.[1] || 'محصول نهایی';
  return `روش ساخت: ۲ × ${previous} ← ${current}`;
}
function renderOrderList() {
  const cards = state.orders.map((order) => {
    const req = order.requires.map((r) => {
      const info = itemInfo({ chain: r.chain, level: r.level });
      const count = countItems(state, r.chain, r.level);
      return `<div class="order-requirement-item">
        <span class="order-product-image">${itemPicture({chain:r.chain,level:r.level}, 'order-art')}</span>
        <span class="order-product-copy"><b>${info.name} × ${formatFa(r.qty)}</b><small class="order-count">${formatFa(count)} از ${formatFa(r.qty)}</small><small class="recipe-hint">${recipeHint(r.chain, r.level)}</small></span>
      </div>`;
    }).join('');
    const ready = canFulfillOrder(state, order);
    const partlyReady = order.requires.some((req) => countItems(state, req.chain, req.level) > 0);
    const mood = ready ? 'happy' : partlyReady ? 'surprised' : 'neutral';
    const badge = order.kind === 'vip' ? '<span class="order-kind vip">سفارش ویژه</span>' : order.kind === 'combo' ? '<span class="order-kind">چندمحصولی</span>' : '';
    return `<article class="order-card ${order.kind === 'vip' ? 'vip-order' : ''}">
      <header class="order-customer"><span class="npc-face"><img src="${npcPortrait(order.npc, mood)}" alt="${order.npc.name}"></span><span class="order-customer-copy"><span class="order-customer-line"><b>${order.npc.name}</b>${badge}</span><p>${personalize(order.npc.line)}</p></span></header>
      <div class="order-details"><div class="order-requirements">${req}</div>
        <div class="order-footer"><div class="order-reward"><span>${moneyPhrase(order.reward.coins, '🪙')}</span><span>✦ ${formatFa(order.reward.xp)} XP</span>${order.reward.gems ? `<span>💎 ${formatFa(order.reward.gems)}</span>` : ''}${order.reward.keys?.bronze ? `<span>🗝️ ${formatFa(order.reward.keys.bronze)}</span>` : ''}</div>
        <button class="order-deliver" data-action="deliver" data-id="${order.id}" ${ready ? '' : 'disabled'}>${ready ? 'تحویل سفارش' : 'در انتظار آماده‌سازی'}</button></div>
      </div>
    </article>`;
  }).join('');
  const list = $('#orders-list');
  if (list) list.innerHTML = cards || '<div class="empty-state">فعلاً سفارشی نیست؛ کمی بعد دوباره سر بزن.</div>';
  const readyCount = state.orders.filter((order) => canFulfillOrder(state, order)).length;
  const summary = $('#orders-summary');
  if (summary) summary.textContent = readyCount
    ? `${formatFa(readyCount)} سفارش آماده تحویل · ${formatFa(state.orders.length)} سفارش فعال`
    : `${formatFa(state.orders.length)} سفارش فعال · برای آماده‌سازی، تخته و کارگاه رو ببین`;
}
function renderOrders() {
  renderOrderList();
  setMainPage('orders');
}

function renderDelivery() {
  const order = state.courierOrder;
  if (state.level < 3) {
    openModal('تلفن سفارش‌های بیرون‌بر', `<div class="delivery-empty"><span>☎️</span><h3>به‌زودی تلفن کافه زنگ می‌خوره!</h3><p>از سطح ۳ به بعد، سفارش‌های تلفنی هم می‌گیری. فعلاً روی سفارش‌های داخل کافه کار کن تا بخش ارسال غذامذا باز بشه.</p><div class="delivery-unlock">باز شدن در سطح ۳ · سطح فعلی ${formatFa(state.level)}</div></div>`, { action: 'delivery', footer: '<button class="primary-btn full-btn" data-action="close">متوجه شدم</button>' });
    return;
  }
  if (!order) {
    openModal('تلفن سفارش‌های بیرون‌بر', `<div class="delivery-hero"><span>📞</span><div><b>تلفن کافه آماده‌ست!</b><p>یه سفارش تلفنی تازه بگیر. مشتری محصولش رو می‌خواد و ما هم با پیک می‌فرستیمش.</p></div></div><div class="delivery-benefits"><span>📦 بسته‌بندی سفارش</span><span>🛵 هماهنگی با پیک</span><span>🪙 پاداش بیشتر از سفارش عادی</span></div><div class="delivery-policy">سفارش تلفنی هم مثل سفارش‌های داخل کافه با سکه و تجربه پاداش می‌ده؛ برای تحویلش باید محصول رو روی تخته آماده کنی.</div>`, { action: 'delivery', footer: '<button class="primary-btn full-btn" data-action="call-courier">📞 دریافت سفارش تلفنی</button>' });
    return;
  }
  const requirements = order.requires.map((req) => {
    const info = itemInfo(req);
    const have = countItems(state, req.chain, req.level);
    return `<div class="delivery-requirement"><span>${itemPicture(req, 'delivery-item-art')}</span><div><b>${escapeHtml(info?.name || 'محصول سفارش')}</b><small>${recipeHint(req.chain, req.level)}</small></div><strong>${formatFa(Math.min(have, req.qty))} از ${formatFa(req.qty)}</strong></div>`;
  }).join('');
  const ready = canFulfillOrder(state, order);
  const courier = order.courier || { name: 'امیر پیک', etaMinutes: 5, bonusCoins: 0, packingNote: 'سفارش رو مرتب و محکم بسته‌بندی کن.' };
  const body = `<div class="phone-order-card"><div class="phone-order-top"><span>☎️ سفارش تلفنی جدید</span><b>بیرون‌بر</b></div><div class="phone-customer"><span class="npc-face"><img src="${npcPortrait(order.npc, ready ? 'happy' : 'neutral')}" alt="${escapeHtml(order.npc.name)}"></span><div><b>${escapeHtml(order.npc.name)}</b><p>${escapeHtml(order.npc.line)}</p></div></div><div class="delivery-route"><span>📦 بسته‌بندی</span><i></i><span>🛵 ${escapeHtml(courier.name)}</span><i></i><span>🏠 تحویل</span></div><div class="delivery-requirements">${requirements}</div><div class="delivery-packing-note">نکته نرگس: ${escapeHtml(courier.packingNote)}</div><div class="delivery-reward-row"><span>پاداش سفارش با اضافه‌درآمد پیک</span><b>${moneyPhrase(order.reward.coins, '🪙')}</b></div><small class="delivery-eta">زمان تقریبی مسیر پیک: ${formatFa(courier.etaMinutes)} دقیقه</small><button class="order-deliver delivery-dispatch" data-action="deliver" data-id="${escapeHtml(order.id)}" ${ready ? '' : 'disabled'}>${ready ? '📦 بسته‌بندی و تحویل به پیک' : 'در انتظار آماده‌شدن محصول‌ها'}</button></div>`;
  openModal('تلفن سفارش‌های بیرون‌بر', body, { action: 'delivery', footer: '<button class="secondary-btn full-btn" data-action="close">بستن</button>' });
}
function renderMission() {
  const order = state.orders.find((candidate) => !canFulfillOrder(state, candidate)) || state.orders[0];
  let body = '';
  if (order) {
    const rows = order.requires.map((req) => {
      const info = itemInfo({ chain: req.chain, level: req.level });
      const have = countItems(state, req.chain, req.level);
      const done = have >= req.qty;
      return `<div class="mission-requirement ${done ? 'done' : ''}"><span class="mission-product">${itemPicture({chain:req.chain,level:req.level}, 'mission-art')}<span><b>${info.name}</b><small class="recipe-hint">${recipeHint(req.chain, req.level)}</small></span></span><b>${formatFa(Math.min(have, req.qty))} از ${formatFa(req.qty)}</b></div>`;
    }).join('');
    const ready = canFulfillOrder(state, order);
    body = `<div class="mission-hero"><span>🧾 سفارش در حال آماده‌سازی</span><h3>سفارش ${order.npc.name} رو آماده کن</h3><p>${personalize(order.npc.line)}</p></div><div class="mission-steps"><b>مراحل آماده‌سازی:</b><p>محصول رو از ایستگاه مربوطه بگیر؛ دو محصول هم‌سطح رو ادغام کن تا به سفارش برسی.</p>${rows}</div><div class="mission-tip">${ready ? 'همه محصولات آماده‌ان؛ وقتشه سفارش رو با لبخند تحویل بدی!' : 'از ایستگاه مناسب شروع کن، دستور ساخت رو دنبال کن و هر مرحله رو با حوصله جلو ببر.'}</div><button class="primary-btn full-btn" data-action="orders">رفتن پیش مشتری‌ها</button>`;
  } else {
    body = `<div class="mission-hero"><span>☕ غذامذا منتظرته</span><h3>بخش بعدی کافه رو راه‌اندازی کن</h3><p>مواد اولیه رو ترکیب کن، سفارش مشتری‌ها رو تحویل بده و توسعه کافه رو از صفحه اصلی دنبال کن.</p></div><button class="primary-btn full-btn" data-action="home">بازگشت به غذامذا</button>`;
  }
  openModal('برنامه امروز غذامذا', body, { action: 'mission' });
}

function shopTabs(tab) {
  const tabs = [['welcome','پیشنهاد شروع'],['gems','الماس'],['coins','سکه'],['keys','کلیدها'],['pass','پاس فصلی'],['decor','زینت‌آلات']];
  return `<div class="tab-row store-tabs">${tabs.map(([id,label]) => `<button class="tab-btn ${tab === id ? 'active' : ''}" data-action="shop-tab" data-tab="${id}">${label}</button>`).join('')}</div>`;
}
function paymentCard(asset, title, description, quantity, price, pack, badge = '', available = true) {
  const claimed = pack === 'starter' && state.testShop?.starter;
  const disabled = true; // Real billing is intentionally unavailable until a verified payment provider is integrated.
  const buttonLabel = claimed ? 'دریافت شده' : available ? 'به‌زودی' : 'مهلت پیشنهاد تمام شده';
  const tier = String(pack).replace(/[^a-z0-9-]/gi, '');
  return `<article class="shop-card paid-product ${badge ? 'featured-product' : ''} shop-tier-${tier}">
    <div class="shop-art"><img src="${shopArt(asset)}" alt="${escapeHtml(title)}" loading="lazy" decoding="async"></div>
    ${badge ? `<span class="product-ribbon">${badge}</span>` : ''}
    <b>${title}</b><small class="shop-description">${description}</small>
    <div class="shop-quantity">${quantity}</div>
    <div class="shop-price-row"><span>قیمت نهایی</span><strong class="money-phrase" dir="rtl">${formatCashHud(price)}&nbsp;تومان</strong></div>
    <button type="button" ${disabled ? 'disabled' : ''}>${buttonLabel}</button>
  </article>`;
}
function renderShop(tab = shopTab) {
  shopTab = tab;
  let cards = '';
  let note = '';
  if (tab === 'welcome') {
    const age = Date.now() - state.createdAt;
    const eligible = age <= 48 * 60 * 60 * 1000 && !state.testShop?.starter;
    cards = paymentCard('starter', 'بسته شروع کافه', 'برای شروع راحت‌تر و بازکردن چند امکان اولیه.', '۳۰۰ هزار سکه · ۴۰ الماس · ۲ کلید شیشه‌ای', 19_000, 'starter', 'پیشنهاد شروع', eligible);
    note = 'این پیشنهاد فقط برای ۴۸ ساعت اول حساب در نظر گرفته شده است.';
  } else if (tab === 'gems') {
    const packs = [
      ['کیسه الماس','۸۰ الماس','برای میان‌بُرهای اختیاری و تزئین کافه.',19_000,'gem-0',''],
      ['صندوق الماس','۲۲۰ الماس','۴٪ تخفیف نسبت به بسته پایه.',50_000,'gem-1','۴٪ صرفه بیشتر'],
      ['گنجینه الماس','۵۰۰ الماس','۱۶٪ تخفیف نسبت به بسته پایه.',100_000,'gem-2','پرفروش‌ترین'],
      ['خزانه الماس','۱٬۱۰۰ الماس','۲۳٪ تخفیف نسبت به بسته پایه.',200_000,'gem-3','۲۳٪ صرفه بیشتر'],
      ['گنجینه بزرگ','۲٬۸۰۰ الماس','۲۵٪ تخفیف نسبت به بسته پایه.',500_000,'gem-4','بهترین ارزش'],
      ['گنجینه افسانه‌ای','۶٬۰۰۰ الماس','۳۰٪ تخفیف نسبت به بسته پایه.',1_000_000,'gem-5','۳۰٪ صرفه بیشتر'],
    ];
    cards = packs.map(([title,quantity,description,price,sku,badge],i) => paymentCard('crystal',title,description,quantity,price,sku,badge)).join('');
    note = 'الماس برای تزئینات و میان‌بُرهای اختیاری استفاده می‌شود؛ پیشرفت اصلی بازی بدون پرداخت هم در دسترس است.';
  } else if (tab === 'coins') {
    const packs = [
      ['بسته سکه','۱٬۰۰۰٬۰۰۰ سکه','برای خرید مواد اولیه و ارتقای کافه.',19_000,'coin-0',''],
      ['بسته اقتصادی','۲٬۵۰۰٬۰۰۰ سکه','۵٪ تخفیف نسبت به بسته پایه.',45_000,'coin-1','۵٪ صرفه بیشتر'],
      ['صندوق سکه','۶٬۰۰۰٬۰۰۰ سکه','۱۴٪ تخفیف نسبت به بسته پایه.',100_000,'coin-2','پرفروش‌ترین'],
      ['گنجینه سکه','۱۵٬۰۰۰٬۰۰۰ سکه','۲۰٪ تخفیف نسبت به بسته پایه.',230_000,'coin-3','۲۰٪ صرفه بیشتر'],
      ['خزانه غذامذا','۳۵٬۰۰۰٬۰۰۰ سکه','۲۷٪ تخفیف نسبت به بسته پایه.',500_000,'coin-4','بهترین ارزش'],
      ['ثروت افسانه‌ای','۸۰٬۰۰۰٬۰۰۰ سکه','۳۲٪ تخفیف نسبت به بسته پایه.',1_000_000,'coin-5','۳۲٪ صرفه بیشتر'],
    ];
    cards = packs.map(([title,quantity,description,price,sku,badge]) => paymentCard('coins',title,description,quantity,price,sku,badge)).join('');
    note = 'مقدار سکهٔ دریافتی با قیمت پرداخت واقعی فرق دارد؛ قیمت هر بسته به تومان نمایش داده شده است. پرداخت تا زمان اتصال و آزمایش درگاه غیرفعال می‌ماند.';
  } else if (tab === 'keys') {
    const keyPacks = [
      ['یک کلید','۱ کلید شیشه‌ای','برای بازکردن یک صندوقچه ویژه.',10_000,'key-0',''],
      ['بسته کوچک','۳ کلید شیشه‌ای','سه نوبت شانس برای دریافت آیتم کمیاب.',25_000,'key-1','۱۷٪ صرفه بیشتر'],
      ['بسته استاندارد','۵ کلید شیشه‌ای','پنج نوبت بازکردن صندوقچه.',40_000,'key-2','پرفروش‌ترین'],
      ['بسته بزرگ','۸ کلید شیشه‌ای','برای چند مرحله دریافت جایزه.',60_000,'key-3','۲۵٪ صرفه بیشتر'],
      ['گنجینه کلید','۱۳ کلید شیشه‌ای','مناسب بازیکن‌های پیشرفته.',90_000,'key-4','۳۱٪ صرفه بیشتر'],
      ['گنجینه ویژه','۲۰ کلید شیشه‌ای','بیشترین تعداد کلید در یک بسته.',130_000,'key-5','۳۵٪ صرفه بیشتر'],
    ];
    cards = keyPacks.map(([title,quantity,description,price,sku,badge]) => paymentCard('key',title,description,quantity,price,sku,badge)).join('');
    cards += `<div class="key-currency-section"><b>کلیدهای پایه با ارز داخل بازی</b><div class="shop-grid">${shopCard(['🗝️','کلید برنزی','صندوقچه چوبی؛ محصول‌های سطح پایین و میانی','۱۲۰٬۰۰۰ سکه','bronze_key'])}${shopCard(['🔑','کلید نقره‌ای','صندوقچه نقره‌ای؛ محصول‌های سطح میانی تا بالا','۵ الماس','silver_key'])}${shopCard(['💠','کلید شیشه‌ای','یک کلید برای صندوقچه لوکس','۱۸ الماس','glass_key'])}</div></div>`;
    note = 'کلیدهای پایه با ارز داخل بازی هم قابل دریافت‌اند.';
  } else if (tab === 'pass') {
    cards = `<article class="shop-card paid-product"><div class="shop-art"><img src="${shopArt('season')}" alt="گذر فصل" loading="lazy" decoding="async"></div><b>گذر فصل ۲۸ روزه</b><small class="shop-description">پاداش‌های تزئینی و الماس در طول فصل.</small><div class="shop-quantity">مسیر رایگان برای همه فعال است.</div><div class="shop-price-row"><span>قیمت مسیر ویژه</span><strong class="money-phrase" dir="rtl">${formatCashHud(80_000)}&nbsp;تومان</strong></div><button type="button" disabled>${state.season.premium ? 'مسیر ویژه فعال است' : 'به‌زودی'}</button></article><button class="secondary-btn full-btn" data-action="season">مشاهده مسیر و جوایز فصل</button>`;
    note = 'مسیر ویژه اختیاری است؛ خرید آن هنوز فعال نشده است.';
  } else if (tab === 'decor') {
    const cosmetics = [
      ['lantern','فانوس زرین','',8,3,'۳٪ سکه بیشتر از هر سفارش'],
      ['turquoise','نشان فیروزه‌ای','',12,6,'۵٪ تجربه بیشتر از هر سفارش'],
      ['seasonal','تاج گل بهاری','',16,10,'۲٪ سکه و ۱ تجربه بیشتر در هر سفارش'],
    ];
    cards = cosmetics.map(([asset,title,symbol,cost,unlockLevel,perk]) => { const owned = state.cosmetics.unlocked.includes(asset); const active = state.cosmetics.active === asset; const unlocked = owned || state.level >= unlockLevel; return `<article class="shop-card jewelry-card ${active ? 'jewelry-active' : ''} ${!unlocked ? 'jewelry-locked' : ''}"><div class="jewelry-emblem jewelry-${asset}"><img src="${shopArt(asset === 'lantern' ? 'lantern' : asset === 'turquoise' ? 'crystal' : 'season')}" alt="${title}" loading="lazy" decoding="async"></div><b>${title}</b><small class="shop-description">${perk}</small><div class="shop-price-row"><span>هزینه دریافت</span><strong class="money-phrase" dir="rtl">💎 ${formatFa(cost)}&nbsp;الماس</strong></div><button data-action="${owned ? 'activate-cosmetic' : 'buy-cosmetic'}" data-cosmetic="${asset}" ${active || !unlocked ? 'disabled' : ''}>${active ? 'فعال است ✓' : owned ? 'فعال‌سازی' : unlocked ? 'دریافت و فعال‌سازی' : `باز می‌شود در سطح ${formatFa(unlockLevel)}`}</button></article>`; }).join('');
    note = 'زینت‌ها با الماس داخل بازی باز می‌شوند و هر زمان بخواهی می‌توانی آن‌ها را عوض کنی.';
  }
  openModal('فروشگاه غذامذا', `<div class="store-intro"><b>یک انتخاب برای پیشرفت راحت‌تر</b><span>سکه خرج بازیه؛ تومان فقط قیمت پیشنهادی پرداخت واقعی رو نشون می‌ده.</span></div>${shopTabs(tab)}<div class="shop-grid">${cards}</div><div class="shop-note store-note">${note} خرید واقعی هنوز فعال نیست؛ هیچ پرداختی انجام نمی‌شود و همه زنجیره‌های اصلی بدون پرداخت هم قابل تکمیل‌اند.</div>`, { action: 'shop' });
  activeNav(currentMainPage);
}
function grantDemoShopPack(pack) {
  state.testShop ||= { starter: false, purchases: [] };
  if (pack === 'starter') {
    if (state.testShop.starter || Date.now() - state.createdAt > 48 * 60 * 60 * 1000) return { ok:false, reason:'claimed' };
    state.coins += 300_000; state.gems += 40; state.keys.glass += 2; state.stats.totalGemsEarned += 40;
    state.testShop.starter = true;
    return { ok:true, label:'پیشنهاد شروع غذامذا' };
  }
  if (pack === 'pass') {
    if (state.season.premium) return { ok:false, reason:'claimed' };
    state.season.premium = true;
    state.testShop.purchases.push('pass');
    return { ok:true, label:'مسیر ویژه فصل' };
  }
  const gemPacks=[80,220,500,1100,2800,6000], coinPacks=[1_000_000,2_500_000,6_000_000,15_000_000,35_000_000,80_000_000], keyPacks=[1,3,5,8,13,20];
  const gemMatch=/^gem-([0-5])$/.exec(pack||''), coinMatch=/^coin-([0-5])$/.exec(pack||''), keyMatch=/^key-([0-5])$/.exec(pack||'');
  if (gemMatch) { const amount=gemPacks[Number(gemMatch[1])]; state.gems+=amount; state.stats.totalGemsEarned+=amount; }
  else if (coinMatch) { state.coins+=coinPacks[Number(coinMatch[1])]; }
  else if (keyMatch) state.keys.glass += keyPacks[Number(keyMatch[1])];
  else return { ok:false, reason:'invalid' };
  state.testShop.purchases.push(pack);
  return { ok:true, label:gemMatch?'بسته الماس':coinMatch?'بسته سکه':'بسته کلید شیشه‌ای' };
}
function shopCard([art,title,description,price,sku]) {
  const safePrice = escapeHtml(price).replace(/\s+/g, '&nbsp;');
  return `<article class="shop-card in-game-product"><div class="shop-art" aria-hidden="true">${art}</div><b>${title}</b><small class="shop-description">${description}</small><div class="shop-price-row"><span>هزینه دریافت</span><strong class="money-phrase" dir="rtl">${safePrice}</strong></div><button data-action="buy" data-sku="${sku}">دریافت</button></article>`;
}
function renderRegions() {
  const cards = REGIONS.map((region, index) => {
    const unlocked = index <= state.regionIndex;
    const active = index === state.regionIndex;
    const completed = index < state.regionIndex || (index === state.regionIndex && state.allRegionsCompleted && state.renovationCycle === 0);
    const progress = index < state.regionIndex ? region.goal : active ? state.regionProgress : 0;
    const status = completed ? '✓' : active ? '📍' : '🔒';
    const built = Math.min(progress, region.builds.length);
    const nextBuild = region.builds[built] || (index === REGIONS.length - 1 && state.renovationCycle > 0 ? 'مرحله توسعه دوباره شعبه ویژه' : 'همه مراحل این بخش تکمیل شده‌اند');
    const stars = completed ? 3 : unlocked ? Math.min(3, Math.floor((progress / region.goal) * 3)) : 0;
    const starRow = `<div class="region-stars">${Array.from({length:3},(_,i)=>`<span class="${i < stars ? 'earned' : ''}">★</span>`).join('')}</div>`;
    return `<article class="region-card ${unlocked ? '' : 'locked'} ${active ? 'active-region' : ''}"><div class="region-art"><img src="assets/regions/${region.id}-scene.webp" alt="${region.name}" loading="lazy" decoding="async"></div><div class="region-copy"><b>${region.name}</b><p>${region.subtitle}</p><small>${unlocked ? (index === REGIONS.length - 1 && state.renovationCycle > 0 ? `دوره ${formatFa(state.renovationCycle)} · توسعه ${formatFa(progress)} از ${formatFa(region.goal)}` : `توسعه ${formatFa(progress)} از ${formatFa(region.goal)}`) : 'با تکمیل بخش قبلی باز می‌شه'}</small>${starRow}<small class="region-story">${unlocked ? (completed ? 'این بخش آماده بهره‌برداریه.' : `ساخت بعدی: ${nextBuild}`) : region.story}</small></div><span class="region-status">${status}</span></article>`;
  }).join('');
  openModal('بخش‌های کافه', `<p class="shop-note" style="margin-top:0">شش بخش غذامذا رو مرحله‌به‌مرحله راه‌اندازی کن؛ بعد از افتتاح شعبه ویژه هم می‌تونی دوره‌های توسعه تازه رو با پاداش‌های جدید ادامه بدی.</p><div class="region-map-route"><div class="region-list">${cards}</div></div>`, { action: 'regions' }); activeNav(currentMainPage);
}
function renderEncyclopedia() {
  const chains = Object.entries(CHAINS).map(([key, chain]) => {
    const chainLocked = state.level < chain.unlockLevel;
    const items = chain.items.map((row, index) => {
      const [id, name, emoji] = row;
      const discovered = Array.isArray(state.discoveredItems) && state.discoveredItems.includes(id);
      const previous = index === 0 ? null : chain.items[index - 1];
      const recipe = previous ? `۲ × ${previous[1]} → ${name}` : `دریافت از ${chain.name}`;
      const status = chainLocked ? `باز می‌شود در سطح ${formatFa(chain.unlockLevel)}` : discovered ? 'کشف‌شده' : 'قابل ساخت';
      const menuPrice = menuPriceToman(key, index + 1);
      const valueLabel = !chainLocked ? `<small class="item-value">${menuPrice ? `قیمت تقریبی منو: <span class="money-phrase" dir="rtl">${formatCashHud(menuPrice)}&nbsp;تومان</span>` : `ارزش مواد اولیه: ${moneyPhrase(itemMarketValue(key, index + 1, state.level))}`}</small>` : '';
      return `<article class="encyclopedia-item ${discovered ? 'discovered' : 'undiscovered'} ${chainLocked ? 'locked' : ''}">
        <span class="encyclopedia-emoji" aria-hidden="true">${itemPicture({chain:key, level:index + 1}, 'encyclopedia-art')}</span>
        <span class="encyclopedia-copy"><b>${name}</b><small>سطح ${formatFa(index + 1)} · ${recipe}</small>${valueLabel}</span>
        <em>${status}</em>
      </article>`;
    }).join('');
    return `<section class="encyclopedia-chain ${chainLocked ? 'locked' : ''}">
      <header><span>${chain.icon}</span><div><b>${chain.name}</b><small>${chainLocked ? `بازشدن در سطح ${formatFa(chain.unlockLevel)}` : `${chain.items.filter((row) => state.discoveredItems?.includes(row[0])).length} از ${formatFa(chain.items.length)} محصول کشف شده`}</small></div></header>
      <div class="encyclopedia-items">${items}</div>
    </section>`;
  }).join('');
  const discoveredCount = state.discoveredItems?.length || 0;
  const totalCount = Object.values(CHAINS).reduce((sum, chain) => sum + chain.items.length, 0);
  openModal('دانشنامه محصول‌ها', `<div class="encyclopedia-summary"><b>📚 ${formatFa(discoveredCount)} از ${formatFa(totalCount)} محصول کشف شده</b><p>برای ساخت هر مرحله، دو محصول یکسان و هم‌سطح را با هم ادغام کن. زنجیره‌های قفل‌شده با بالا رفتن سطح باز می‌شوند.</p></div>${chains}`, { action: 'encyclopedia' });
}

function renderWarehouse() {
  const entries = state.inventory.map((item, index) => ({ item, index }));
  entries.sort((a, b) => warehouseSort === 'level' ? b.item.level - a.item.level : Object.keys(CHAINS).indexOf(a.item.chain) - Object.keys(CHAINS).indexOf(b.item.chain) || a.item.level - b.item.level);
  const cards = entries.map(({ item, index }) => {
    const info = itemInfo(item);
    return `<article class="warehouse-item">${itemPicture(item, 'warehouse-art')}<b>${info.name}</b><small>سطح ${formatFa(item.level)}</small><button data-action="return-item" data-index="${index}">بازگرداندن</button></article>`;
  }).join('');
  const sortTabs = `<div class="tab-row"><button class="tab-btn ${warehouseSort === 'category' ? 'active' : ''}" data-action="warehouse-sort" data-sort="category">مرتب‌سازی دسته‌ای</button><button class="tab-btn ${warehouseSort === 'level' ? 'active' : ''}" data-action="warehouse-sort" data-sort="level">مرتب‌سازی سطحی</button></div>`;
  const body = state.inventory.length ? `${sortTabs}<div class="warehouse-grid">${cards}</div>` : `<div class="empty-state">انبار هنوز خالی است.<br>برای خالی کردن تخته، یک محصول را انتخاب و به انبار منتقل کن.</div>`;
  openModal(`انبار (${formatFa(state.inventory.length)}/${formatFa(state.inventoryCapacity)})`, `<p class="shop-note" style="margin-top:0">محصول‌های مهم را اینجا نگه دار تا فضای تخته برای ادغام‌های تازه باز شود.</p>${body}`, { action: 'warehouse' }); activeNav(currentMainPage);
}
function renderChests() {
  const configs = [
    ['bronze','🧰','صندوقچه چوبی','محصول‌های سطح پایین تا میانی؛ پاداش رایج سفارش‌ها','bronze'],
    ['silver','🥈','صندوقچه نقره‌ای','محصول‌های سطح میانی تا بالا؛ گاهی محصول کمیاب تضمینی','silver'],
    ['glass','💠','صندوقچه شیشه‌ای','یک محصول سطح بسیار بالا و یک الماس؛ کمیاب و درخشان','glass'],
  ];
  const cards = configs.map(([type, art, name, desc, key]) => `<article class="chest-card chest-${type}"><div class="chest-emoji">${art}</div><div><b>${name}</b><p>${desc}</p><small>کلید موجود: ${formatFa(state.keys[key])}</small></div><button data-action="open-chest" data-type="${type}" ${state.keys[key] <= 0 || boardSpace(state) <= 0 ? 'disabled' : ''}>باز کردن</button></article>`).join('');
  openModal('صندوقچه‌ها و کلیدها', `<p class="shop-note" style="margin-top:0">هر صندوقچه یک محصول روی تخته می‌گذارد. برای صندوقچه شیشه‌ای، محصول سطح بالا تضمین شده است.</p><div class="chest-grid">${cards}</div>`, { action: 'chests' });
}
function requestCafeName() {
  if (state.level < CAFE_NAME_UNLOCK_LEVEL) {
    const remaining = CAFE_NAME_UNLOCK_LEVEL - state.level;
    openModal('تابلوی اختصاصی کافه', `<div class="cafe-name-locked"><span aria-hidden="true">🏷️</span><b>این امکان در سطح ${formatFa(CAFE_NAME_UNLOCK_LEVEL)} باز می‌شه.</b><p>با آماده‌کردن و تحویل سفارش‌های مشتری‌ها تجربه بگیر. بعد از رسیدن به سطح ${formatFa(CAFE_NAME_UNLOCK_LEVEL)} می‌تونی اسم دلخواهت رو روی تابلوی مغازه ثبت کنی.</p><div class="cafe-name-lock-progress"><i style="width:${Math.min(100, state.level / CAFE_NAME_UNLOCK_LEVEL * 100)}%"></i></div><small>${formatFa(remaining)} سطح تا بازشدن نام اختصاصی باقی مونده.</small></div>`, { action: 'cafe-name-locked', footer: '<button class="primary-btn full-btn" data-action="close">متوجه شدم</button>' });
    return;
  }
  const current = String(state.cafeName || 'غذامذا');
  openModal('اسم مغازه‌ات رو انتخاب کن', `<div class="cafe-name-entry"><span class="cafe-name-preview">🏪</span><p>اسم کافه فقط تابلوی مغازه‌ات رو تغییر می‌ده؛ نام بازی و دنیای غذامذا همون غذامذا باقی می‌مونه.</p><label class="identity-field" for="cafe-name-input"><span>نام دلخواه مغازه</span><input id="cafe-name-input" class="player-name-input" type="text" maxlength="24" autocomplete="off" value="${escapeHtml(current)}" placeholder="مثلاً کافه نارنج" aria-label="نام دلخواه مغازه"></label><small>۳ تا ۲۴ نویسه؛ می‌تونی از حروف فارسی و فاصله استفاده کنی.</small></div>`, { action: 'cafe-name-edit', footer: '<button class="secondary-btn" data-action="close">انصراف</button><button class="primary-btn" data-action="save-cafe-name">ذخیره نام</button>' });
  const input = $('#cafe-name-input');
  input?.focus?.();
  input?.setSelectionRange?.(input.value.length, input.value.length);
}
function cleanCafeName(value) {
  return String(value || '').replace(/[<>\u0000-\u001F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}

function renderDaily() {
  const todayClaimed = state.daily.lastClaim === localDateKey();
  const day = state.daily.nextDay;
  const prizes = ['🪙','🪙','🗝️','💎','🎁','🔑','💎'];
  const prizeNames = [moneyPhrase(55_000), moneyPhrase(80_000), 'یک کلید برنزی', '۲ الماس', `${moneyPhrase(110_000)} و یک کلید برنزی`, 'یک کلید نقره‌ای', '۵ الماس و یک کلید برنزی'];
  const strip = prizes.map((prize, index) => `<div class="daily-day ${index + 1 === day ? 'today' : ''} ${index + 1 < day ? 'past' : ''}"><span>روز ${formatFa(index + 1)}</span><b>${prize}</b><small>${index + 1 === day ? 'جایزه امروز' : 'هدیه'}</small></div>`).join('');
  openModal('هدیه روزانه', `<p class="shop-note" style="margin-top:0">چرخه هفت‌روزه جایزه‌ها صعودی است. اگر یک روز غیبت کنی، چرخه از صفر شروع نمی‌شود.</p><div class="daily-strip">${strip}</div><div class="empty-state">جایزه امروز: ${prizeNames[day - 1]}<br>${todayClaimed ? 'هدیه امروز را دریافت کرده‌ای. فردا دوباره سر بزن.' : 'هدیه آماده دریافت است.'}</div>`, { action: 'daily', footer: `<button class="primary-btn full-btn" data-action="claim-daily" ${todayClaimed ? 'disabled' : ''}>${todayClaimed ? 'دریافت شده' : 'دریافت هدیه'}</button>` });
}
function renderEvent() {
  const event = getSeasonalEvent();
  if (!event) { toast('در حال حاضر رویداد فصلی فعالی وجود ندارد.'); return; }
  const claimed = state.daily.eventClaims.includes(event.key || event.id);
  const rewards = Object.entries(event.reward).map(([key,value]) => `${key === 'coins' ? '🪙' : key === 'gems' ? '💎' : '🗝️'} ${formatFa(value)}`).join(' · ');
  openModal(`${event.emoji} ${event.name}`, `<div class="event-hero"><span>${event.emoji}</span><h3>${event.name}</h3><p>${event.description}</p><b>${rewards}</b></div><div class="shop-note">رویدادهای فرهنگی نوروز و شب یلدا، پاداش ورود و بازگشت به غذامذا را فراهم می‌کنند.</div>`, { action: 'event', footer: `<button class="primary-btn full-btn" data-action="claim-event" ${claimed ? 'disabled' : ''}>${claimed ? 'جایزه دریافت شده' : 'دریافت جایزه رویداد'}</button>` });
}
function renderAchievements() {
  const rows = [
    { type: 'merges', title: 'هنرمند ادغام', desc: 'تعداد ادغام‌های موفق', current: state.merges, targets: [10,30,75,150], prizes: [2,4,8,12] },
    { type: 'orders', title: 'مشتری‌نواز', desc: 'سفارش‌های تکمیل‌شده', current: state.ordersDone, targets: [5,20,50,100], prizes: [2,5,10,15] },
    { type: 'chests', title: 'شکارچی گنج', desc: 'صندوقچه‌های بازشده', current: state.chestsOpened, targets: [3,10,25,60], prizes: [2,5,10,15] },
  ];
  const cards = rows.map((row) => {
    const claimed = state.achievementsClaimed.filter((x) => x.startsWith(`${row.type}:`)).length;
    const tier = row.targets[claimed];
    const ready = tier !== undefined && row.current >= tier;
    const progress = tier ? Math.min(100, row.current / tier * 100) : 100;
    return `<article class="achievement-card"><div class="achievement-top"><span>🏅 ${row.title}</span><span>💎 ${row.prizes[claimed] ?? 'تمام'}</span></div><p>${row.desc}: ${formatFa(row.current)} ${tier ? `/ ${formatFa(tier)}` : '— تکمیل شده'}</p><div class="achievement-progress"><i style="width:${progress}%"></i></div><button data-action="claim-achievement" data-type="${row.type}" ${ready ? '' : 'disabled'}>${ready ? 'دریافت الماس' : tier ? 'در حال پیشرفت' : 'همه مراحل دریافت شد'}</button></article>`;
  }).join('');
  const statues = Object.entries(CHAINS).map(([chain, data]) => `<article class="achievement-card collection-card"><div class="achievement-top"><span>${data.icon} ${data.name}</span><span>${state.collections?.[chain] ? '⭐ مجموعه کامل شد' : '🔒 در انتظار'}</span></div><p>${state.collections?.[chain] ? 'این زنجیره محصول برای همیشه در منوی غذامذا ثبت شده.' : `برای تکمیل این مجموعه، محصول سطح ${formatFa(data.items.length)} را با ادغام بساز.`}</p><div class="chain-steps">${data.items.map((row, i) => `<span class="${state.collections?.[chain] || state.board.some(x => x?.chain === chain && x.level >= i+1) || state.inventory.some(x => x?.chain === chain && x.level >= i+1) ? 'seen' : ''}" title="${row[1]}">${row[2]}</span>`).join('')}</div></article>`).join('');
  openModal('دستاوردها و مجموعه‌ها', `<div class="achievement-list">${cards}${statues}</div>`, { action: 'achievements' });
}
function renderSeason() {
  const progress = getSeasonProgress(state);
  const free = Array.from({length:10}, (_,i) => i+1).map((tier) => {
    const ready = state.season.xp >= tier * 120;
    const claimed = state.season.claimedFree.includes(tier);
    return `<article class="season-tier ${ready ? 'ready' : ''}"><span>مرحله ${formatFa(tier)}</span><b>🪙 ${formatFa(45_000 + tier * 8_000)}</b><small>${formatFa(tier * 120)} تجربه</small><button data-action="season-claim" data-tier="${tier}" ${!ready || claimed ? 'disabled' : ''}>${claimed ? 'دریافت شد' : ready ? 'دریافت' : 'قفل'}</button></article>`;
  }).join('');
  const premium = Array.from({length:10}, (_,i) => i+1).map((tier) => { const ready=state.season.xp>=tier*120; const claimed=state.season.claimedPremium.includes(tier); return `<article class="season-tier premium-tier ${ready?'ready':''}"><span>ویژه ${formatFa(tier)}</span><b>💎 ۳ الماس</b><small>${formatFa(tier*120)} تجربه</small><button data-action="season-premium-claim" data-tier="${tier}" ${!state.season.premium||!ready||claimed?'disabled':''}>${claimed?'دریافت شد':ready&&state.season.premium?'دریافت':'قفل'}</button></article>`; }).join('');
  const body = `<div class="season-summary"><span>🌸</span><div><b>گذر فصل غذامذا</b><small>روز ${formatFa(progress.day)} از ۲۸ · ${formatFa(progress.xp)} تجربه فصلی · مرحله ${formatFa(progress.tier)} از ۱۰</small><div class="achievement-progress"><i style="width:${Math.min(100, progress.xp / 1200 * 100)}%"></i></div></div></div><div class="season-grid">${free}${state.season.premium?premium:''}</div><div class="premium-track">${state.season.premium?'مسیر ویژه فعاله؛ هر مرحله ۳ الماس و در مرحله آخر یک پوسته طلایی می‌گیری.':'مسیر ویژه به‌زودی در دسترس قرار می‌گیره.'}</div>`;
  openModal('گذر فصل', body, { action: 'season' });
}
function renderMarket() {
  const nextOrder = state.orders.find((order) => !canFulfillOrder(state, order));
  const neededChains = new Set((nextOrder?.requires || []).map((req) => req.chain));
  const cards = Object.entries(CHAINS).map(([chain, info]) => {
    const unlocked = info.unlockLevel <= state.level;
    if (!unlocked) return `<article class="shop-card market-card-locked"><div class="shop-art market-locked-art">🔒</div><b>${info.name}</b><small>در سطح ${formatFa(info.unlockLevel)} باز می‌شه.</small><div class="market-lock-label">قفل</div></article>`;
    const price = baseItemPrice(state, chain);
    const recommended = neededChains.has(chain);
    return `<article class="shop-card market-card ${recommended ? 'market-recommended' : ''}">
      ${recommended ? '<span class="market-recommend-label">برای سفارش فعلی</span>' : ''}
      <div class="shop-art">${itemPicture({chain, level:1}, 'market-item-art')}</div><b>${info.name}</b><small>شروع زنجیره تولید · سطح ${formatFa(info.unlockLevel)} به بعد</small>
      <div class="price"><span class="money-phrase">🪙 ${formatCashHud(price)}&nbsp;سکه</span></div>
      <button data-action="buy-base" data-chain="${chain}" ${state.coins < price || boardSpace(state) <= 0 ? 'disabled' : ''}>خرید ماده اولیه</button>
    </article>`;
  }).join('');
  const body = `<p class="shop-note market-intro">مواد اولیه فقط برای ایستگاه‌های بازشده نمایش داده می‌شن. محصول پایه رو با سکه بخر یا رایگان از ایستگاه بگیر و روی تخته ادغام کن.</p><div class="shop-grid market-grid">${cards}</div>`;
  openModal('بازار مواد اولیه', body, { action: 'market' });
}
function renderAutoDeliveryPreview() {
  if (!state.settings.autoDelivery) { toast('تحویل خودکار از تنظیمات غیرفعال شده است.'); return; }
  const quote = getAutoDeliveryQuote(state);
  if (!quote.ok) { toast(quote.reason === 'orders' ? 'سفارشی برای تحویل وجود ندارد.' : 'با موجودی فعلی، سفارش کاملی قابل تحویل نیست.'); return; }
  pendingAutoDeliveryOrderIds = [...quote.orderIds];
  const selected = quote.orderIds.map((id) => state.orders.find((order) => order.id === id)).filter(Boolean);
  const list = selected.map((order) => { const reward = quote.orderRewards?.find((row) => row.id === order.id)?.coins ?? order.reward?.coins ?? 0; return `<div class="auto-delivery-order"><span>✓</span><div><b>${escapeHtml(order.npc?.name || 'مشتری')}</b><small>${escapeHtml(order.npc?.line || 'سفارش آماده تحویل')}</small></div><strong>${moneyPhrase(reward)}</strong></div>`; }).join('');
  const enoughFunds = quote.affordable;
  const body = `<div class="auto-delivery-intro"><span>⚡</span><div><b>تحویل سریع سفارش‌های آماده</b><p>فقط سفارش‌هایی انتخاب شده‌اند که تمام آیتم‌هایشان همین حالا در تخته یا انبار موجود است؛ هیچ سفارش ناقصی تحویل نمی‌شود.</p></div></div><div class="auto-delivery-orders">${list}</div><div class="auto-delivery-summary"><div><span>سفارش‌های قابل تحویل</span><b>${formatFa(quote.orderCount)} سفارش</b></div><div><span>پاداش سفارش‌ها</span><b>${moneyPhrase(quote.grossCoins)}</b></div><div><span>هزینه خدمت (۱۲٪؛ حداقل ۵ هزار، سقف ۲۰٪)</span><b>${moneyPhrase(quote.feeCoins)}</b></div><div class="auto-delivery-net"><span>دریافتی خالص پس از هزینه</span><b>${moneyPhrase(quote.netCoins)}</b></div></div>${!enoughFunds ? `<p class="auto-delivery-warning">برای استفاده از این امکان ${moneyPhrase(quote.feeCoins)} لازم داری؛ موجودی فعلی کافی نیست.</p>` : '<p class="auto-delivery-hint">با تأیید، آیتم‌های لازم از تخته و انبار کم می‌شوند و پاداش و تجربه عادی سفارش‌ها را می‌گیری.</p>'}`;
  openModal('تحویل خودکار سفارش‌ها', body, { action: 'auto-delivery', footer: `<button class="secondary-btn" data-action="close">انصراف</button><button class="primary-btn" data-action="auto-delivery-confirm" ${enoughFunds ? '' : 'disabled'}>تأیید و تحویل ${formatFa(quote.orderCount)} سفارش</button>` });
}
function confirmAutoDelivery() {
  if (!state.settings.autoDelivery) { toast('تحویل خودکار غیرفعال است.'); closeModal(); return; }
  const result = autoFulfillOrders(state, pendingAutoDeliveryOrderIds);
  pendingAutoDeliveryOrderIds = [];
  if (!result.ok) {
    closeModal(); render();
    toast(result.reason === 'funds' ? 'برای پرداخت هزینه خدمت، سکه کافی نیست.' : 'موجودی یا سفارش‌ها تغییر کرده‌اند؛ دوباره بررسی کن.');
    return;
  }
  const count = result.deliveries.length;
  const levelUps = result.deliveries.flatMap((delivery) => delivery.levelUps || []);
  const totalGross = result.quote.grossCoins;
  closeModal(); render(); renderOrders();
  playTone('order');
  toast(`${formatFa(count)} سفارش خودکار تحویل شد؛ هزینه ${formatCashHud(result.feePaid)} سکه و دریافتی خالص ${formatCashHud(result.quote.netCoins)} سکه بود.`, 'gold');
  if (levelUps.length) showLevelUps(levelUps);
}

function leaderboardPrizePreview(period) {
  // In-game rewards only. Actual distribution stays disabled until the server-side
  // period finalizer and idempotent claim flow are deployed and verified.
  const prizes = {
    daily: [
      ['🥇','۳ الماس · ۶۰ هزار سکه · ۱ کلید برنزی'],
      ['🥈','۲ الماس · ۴۵ هزار سکه'],
      ['🥉','۲ الماس · ۳۰ هزار سکه'],
      ['۴','۱ الماس · ۲۰ هزار سکه'],
      ['۵','۱ الماس · ۱۰ هزار سکه'],
    ],
    weekly: [
      ['🥇','۱۲ الماس · ۱۸۰ هزار سکه · ۱ کلید نقره‌ای'],
      ['🥈','۹ الماس · ۱۴۰ هزار سکه'],
      ['🥉','۶ الماس · ۱۰۰ هزار سکه'],
      ['۴','۴ الماس · ۷۰ هزار سکه'],
      ['۵','۲ الماس · ۵۰ هزار سکه'],
    ],
    monthly: [
      ['🥇','۳۰ الماس · ۵۰۰ هزار سکه · ۱ کلید شیشه‌ای'],
      ['🥈','۲۲ الماس · ۳۵۰ هزار سکه · ۱ کلید نقره‌ای'],
      ['🥉','۱۵ الماس · ۲۵۰ هزار سکه'],
      ['۴','۱۰ الماس · ۱۷۵ هزار سکه'],
      ['۵','۶ الماس · ۱۰۰ هزار سکه'],
    ],
  };
  return prizes[period] || prizes.daily;
}

function startLeaderboardCountdown(endsAt) {
  if (leaderboardCountdownTimer) clearInterval(leaderboardCountdownTimer);
  const end = Date.parse(endsAt || '');
  if (!Number.isFinite(end)) return;
  const update = () => {
    if (currentModal !== 'leaderboard') { clearInterval(leaderboardCountdownTimer); leaderboardCountdownTimer = null; return; }
    const node = $('#leaderboard-countdown-value');
    const label = $('#leaderboard-countdown-label');
    if (!node) return;
    const remaining = Math.max(0, end - (Date.now() + leaderboardServerOffsetMs));
    const total = Math.floor(remaining / 1000);
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    node.textContent = days > 0 ? `${formatFa(days)} روز · ${formatFa(hours)}:${formatFa(String(minutes).padStart(2,'0'))}:${formatFa(String(seconds).padStart(2,'0'))}` : `${formatFa(String(hours).padStart(2,'0'))}:${formatFa(String(minutes).padStart(2,'0'))}:${formatFa(String(seconds).padStart(2,'0'))}`;
    if (label) label.textContent = remaining > 0 ? `زمان باقی‌مانده تا پایان دوره ${({daily:'روزانه',weekly:'هفتگی',monthly:'ماهانه'})[leaderboardPeriod]}` : 'این دوره به پایان رسیده؛ جدول دوره بعد به‌زودی به‌روز می‌شود.';
  };
  update();
  leaderboardCountdownTimer = setInterval(update, 1000);
}
function tehranDateParts(timestamp) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(timestamp));
  const out = {};
  for (const part of parts) if (part.type !== 'literal') out[part.type] = Number(part.value);
  return out;
}
function tehranMidnightUtc(year, month, day) {
  const target = Date.UTC(year, month - 1, day);
  let guess = target;
  for (let i = 0; i < 4; i++) {
    const local = tehranDateParts(guess);
    guess += target - Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
  }
  return guess;
}
function nextTehranMidnight(timestamp = Date.now()) {
  const local = tehranDateParts(timestamp);
  const next = new Date(Date.UTC(local.year, local.month - 1, local.day + 1));
  return tehranMidnightUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
}
function updateHomeDailyCountdown() {
  const node = $('#home-leaderboard-countdown');
  if (!node) return;
  const serverEnd = Date.parse(leaderboardDailyEndsAt || '');
  const hasFreshServerEnd = Number.isFinite(serverEnd) && serverEnd > Date.now() + leaderboardServerOffsetMs;
  const end = hasFreshServerEnd ? serverEnd : nextTehranMidnight(Date.now());
  const effectiveOffset = hasFreshServerEnd ? leaderboardServerOffsetMs : 0;
  const remaining = Math.max(0, end - (Date.now() + effectiveOffset));
  const total = Math.floor(remaining / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  node.textContent = `${formatFa(String(hours).padStart(2,'0'))}:${formatFa(String(minutes).padStart(2,'0'))}:${formatFa(String(seconds).padStart(2,'0'))}`;
  const label = $('#home-leaderboard-label');
  if (label) label.textContent = hasFreshServerEnd ? 'زمان رسمی سرور تا پایان روز مسابقه' : 'تا پایان روز تهران · برآورد ساعت دستگاه';
  if (currentModal === 'leaderboard' && leaderboardPeriod === 'daily') {
    const modalNode = $('#leaderboard-countdown-value');
    const modalLabel = $('#leaderboard-countdown-label');
    if (modalNode) modalNode.textContent = node.textContent;
    if (modalLabel) modalLabel.textContent = hasFreshServerEnd ? 'زمان رسمی سرور تا پایان رقابت روزانه' : 'تا پایان روز تهران · برآورد ساعت دستگاه';
  }
}

async function applyLeaderboardRewardClaims(rewardClaims = []) {
  const claims = Array.isArray(rewardClaims) ? rewardClaims.filter((row) => row && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(row.id || ''))).slice(0, 20) : [];
  if (!claims.length) return;
  state.claimedLeaderboardRewardIds ||= [];
  const known = new Set(state.claimedLeaderboardRewardIds);
  let totalCoins = 0;
  let totalGems = 0;
  const keysAdded = { bronze: 0, silver: 0, glass: 0 };
  const newlyApplied = [];
  for (const reward of claims) {
    const id = String(reward.id);
    if (known.has(id)) continue;
    const coins = Math.max(0, Math.min(2_000_000_000, Math.floor(Number(reward.coins) || 0)));
    const gems = Math.max(0, Math.min(100_000, Math.floor(Number(reward.gems) || 0)));
    const key = ['bronze','silver','glass'].includes(reward.key) ? reward.key : null;
    const keyCount = key ? Math.max(0, Math.min(10, Math.floor(Number(reward.keyCount) || 0))) : 0;
    state.coins = Math.min(2_000_000_000_000, state.coins + coins);
    state.gems = Math.min(2_000_000_000, state.gems + gems);
    if (key && keyCount) state.keys[key] = Math.min(99_999, (state.keys[key] || 0) + keyCount);
    totalCoins += coins;
    totalGems += gems;
    if (key && keyCount) keysAdded[key] += keyCount;
    newlyApplied.push(id);
    known.add(id);
  }
  if (newlyApplied.length) state.claimedLeaderboardRewardIds = [...known].slice(-200);
  // Persist applied claim IDs before acknowledging them to the server.
  // If acknowledgement fails, the same claims are retried without duplicate credit.
  const saved = newlyApplied.length ? saveState() : true;
  if (!saved) return;
  if (newlyApplied.length) {
    renderHud();
    const keyText = Object.entries(keysAdded).filter(([,count]) => count > 0).map(([key,count]) => `${formatFa(count)} کلید ${key === 'bronze' ? 'برنزی' : key === 'silver' ? 'نقره‌ای' : 'شیشه‌ای'}`).join('، ');
    const detail = [totalCoins ? `${formatCashHud(totalCoins)} سکه` : '', totalGems ? `${formatFa(totalGems)} الماس` : '', keyText].filter(Boolean).join(' · ');
    toast(`جوایز دوره‌های قبلی به موجودی‌ات اضافه شد${detail ? `: ${detail}` : ''}.`, 'gold');
  }
  try { await acknowledgeLeaderboardRewards(claims.map((row) => String(row.id))); }
  catch (error) { console.warn('Leaderboard reward acknowledgement deferred:', error?.code || error?.message); }
}

function renderLeaderboard(period = leaderboardPeriod) {
  leaderboardPeriod = ['daily', 'weekly', 'monthly'].includes(period) ? period : 'daily';
  const periodLabels = { daily: 'روزانه', weekly: 'هفتگی', monthly: 'ماهانه' };
  const tabs = `<div class="leaderboard-tabs">${Object.entries(periodLabels).map(([key, label]) => `<button class="tab-btn ${leaderboardPeriod === key ? 'active' : ''}" data-action="leaderboard-period" data-period="${key}">${label}</button>`).join('')}</div>`;
  const identity = state.profile?.handle ? `<div class="leaderboard-identity"><span>شناسه تو</span><b>@${escapeHtml(state.profile.handle)}</b><small>${state.profile.handleVerified ? 'به سرور متصل است' : 'شناسه محلی؛ هنوز در جدول آنلاین ثبت نشده'}</small></div>` : '';
  const onlineReady = isOnlineConfigured() && Boolean(state.profile?.handleVerified);
  const clock = `<div class="leaderboard-countdown"><span>⏱</span><div><small id="leaderboard-countdown-label">${onlineReady ? `تا پایان رقابت ${periodLabels[leaderboardPeriod]}` : leaderboardPeriod === 'daily' ? 'تا پایان روز تهران · برآورد ساعت دستگاه' : 'زمان دقیق این دوره پس از اتصال به سرور نمایش داده می‌شود.'}</small><b id="leaderboard-countdown-value">${leaderboardPeriod === 'daily' ? 'در حال محاسبه…' : '—'}</b></div></div>`;
  const prizeRows = leaderboardPrizePreview(leaderboardPeriod).map(([rank,prize]) => `<div class="leaderboard-prize-row"><b>${rank}</b><span>${prize}</span></div>`).join('');
  const prizes = `<section class="leaderboard-prizes"><b>جوایز پنج رتبه اول ${periodLabels[leaderboardPeriod]}</b>${prizeRows}<small>پس از اجرای migration چهارم و انتشار API، جوایز دوره‌های بسته‌شده هنگام ورود بعدی به برترین‌ها به موجودی برندگان اضافه می‌شوند.</small></section>`;
  const initial = onlineReady
    ? '<div id="leaderboard-content" class="leaderboard-content"><div class="leaderboard-loading">در حال دریافت رتبه‌های غذامذا…</div></div>'
    : `<div class="leaderboard-empty"><span class="leaderboard-empty-icon">🏆</span><b>${isOnlineConfigured() ? 'اول شناسه‌ات رو ثبت کن' : 'جدول آنلاین هنوز فعال نشده'}</b><p>${isOnlineConfigured() ? 'برای ورود به جدول برترین‌ها، یک شناسه یکتا از تنظیمات انتخاب و ثبت کن.' : 'رابط و کد اتصال آماده‌اند؛ برای رتبه‌های زنده باید پروژه سرور ساخته، تنظیم و منتشر شود.'}</p><button class="primary-btn full-btn" data-action="${isOnlineConfigured() ? 'player-handle-edit' : 'online-setup'}">${isOnlineConfigured() ? 'ثبت شناسه بازیکن' : 'راهنمای اتصال سرور'}</button></div>`;
  openModal('🏆 برترین‌های غذامذا', `${tabs}${identity}${clock}${prizes}${initial}<p class="leaderboard-note">امتیاز فعلی از سفارش، ادغام، پیشرفت سطح و درآمد بازی محاسبه می‌شود؛ خرید فروشگاه امتیاز رتبه‌بندی نمی‌دهد. تا وقتی رویدادهای اصلی بازی کاملاً سمت سرور اعتبارسنجی نشوند، این جدول برای رقابت دوستانه است و ضدتقلب قطعی محسوب نمی‌شود.</p>`, { action: 'leaderboard' });
  if (onlineReady) {
    syncPlayerProgress({ displayName: playerName() || 'بازیکن غذامذا', stats: currentOnlineStats() })
      .then(() => loadLeaderboard(leaderboardPeriod))
      .catch((error) => {
        if (error?.code === 'not-registered') {
          state.profile.handleVerified = false;
          saveState();
          renderLeaderboard(period);
          return null;
        }
        throw error;
      })
      .then(async (result) => {
        if (!result || currentModal !== 'leaderboard' || leaderboardPeriod !== period) return;
        if (Array.isArray(result.rewardClaims) && result.rewardClaims.length) await applyLeaderboardRewardClaims(result.rewardClaims);
        const content = $('#leaderboard-content');
        if (!content) return;
        if (result.serverNow) leaderboardServerOffsetMs = Date.parse(result.serverNow) - Date.now();
        if (result.dailyEndsAt) leaderboardDailyEndsAt = result.dailyEndsAt;
        updateHomeDailyCountdown();
        if (result.periodEndsAt) startLeaderboardCountdown(result.periodEndsAt);
        const rows = Array.isArray(result.rows) ? result.rows : [];
        const personal = result.personal && typeof result.personal === 'object' ? result.personal : null;
        const personalMessage = !personal ? 'برای نمایش فاصله تا پنج نفر اول، اطلاعات جدول را دوباره دریافت کن.'
          : personal.inTopFive ? 'تبریک! الان در جمع پنج نفر برتر این دوره هستی؛ برای حفظ رتبه ادامه بده.'
          : personal.targetPoints === null ? 'هنوز پنج رتبه کامل نشده؛ با تکمیل سفارش‌ها و ادغام‌ها امتیاز جمع کن.'
          : Number(personal.pointsNeeded) > 0 ? `برای رسیدن به امتیاز نفر پنجم، حدود ${formatFa(personal.pointsNeeded)} امتیاز دیگر لازم داری.`
          : 'امتیازت به مرز نفر پنجم رسیده؛ با سفارش‌های بیشتر جایگاهت را تثبیت کن.';
        const personalCard = `<section class="leaderboard-personal-progress"><div><small>امتیاز تو در این دوره</small><b>${formatFa(personal?.points || 0)} امتیاز</b></div><p>${personalMessage}</p></section>`;
        content.innerHTML = `${personalCard}${rows.length ? `<div class="leaderboard-list">${rows.map((row) => `<article class="leaderboard-row ${row.rank <= 3 ? `rank-${row.rank}` : ''}"><span class="leaderboard-rank">${row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : formatFa(row.rank)}</span><span class="leaderboard-player"><b>${escapeHtml(row.displayName || 'بازیکن غذامذا')}</b><small>@${escapeHtml(row.handle)} · سطح ${formatFa(row.level || 1)}</small></span><span class="leaderboard-score"><b>${formatFa(row.points || 0)}</b><small>امتیاز</small><small>${formatFa(row.orders || 0)} سفارش</small></span></article>`).join('')}</div>` : `<div class="leaderboard-empty"><span class="leaderboard-empty-icon">🌱</span><b>هنوز رتبه‌ای ثبت نشده</b><p>با تکمیل سفارش‌ها و ادغام مواد، اولین امتیاز این دوره رو ثبت کن.</p></div>`}`;
      })
      .catch((error) => {
        const content = $('#leaderboard-content');
        if (content) content.innerHTML = `<div class="leaderboard-empty"><b>دریافت جدول انجام نشد</b><p>${escapeHtml(error?.message || 'اتصال به سرور برقرار نشد.')}</p><button class="secondary-btn full-btn" data-action="leaderboard-period" data-period="${leaderboardPeriod}">تلاش دوباره</button></div>`;
      });
  }
}
function renderSettings() {
  const notificationSupported = typeof window.VillaShahrAndroid?.requestNotifications === 'function'
    && typeof window.VillaShahrAndroid?.scheduleNotification === 'function';
  const onlineStatus = isOnlineConfigured()
    ? (state.profile?.handleVerified ? 'حساب آنلاین · شناسه تأیید شده' : 'سرویس آماده است · شناسه هنوز تأیید نشده')
    : 'آفلاین · پیشرفت روی همین دستگاه ذخیره می‌شود';
  const theme = state.settings.theme === 'light' ? 'light' : 'dark';
  const body = `<div class="settings-screen">
    <section class="settings-group">
      <header><span class="settings-group-icon">◐</span><div><b>ظاهر بازی</b><small>پوستهٔ موردعلاقه‌ات را انتخاب کن.</small></div></header>
      <div class="settings-theme-picker" role="group" aria-label="انتخاب پوسته">
        <button type="button" data-action="set-theme" data-theme="dark" class="${theme === 'dark' ? 'active' : ''}" aria-pressed="${theme === 'dark'}"><span>🌙</span><b>تاریک</b><small>پیش‌فرض غذامذا</small></button>
        <button type="button" data-action="set-theme" data-theme="light" class="${theme === 'light' ? 'active' : ''}" aria-pressed="${theme === 'light'}"><span>☀️</span><b>روشن</b><small>نمای روشن و ساده</small></button>
      </div>
    </section>

    <section class="settings-group">
      <header><span class="settings-group-icon">♫</span><div><b>صدا و اعلان</b><small>میزان صدا و پیام‌های مهم بازی.</small></div></header>
      <label class="settings-range-row"><span>موسیقی پس‌زمینه <output data-setting-output="music">${formatFa(state.settings.music)}٪</output></span><input type="range" min="0" max="100" value="${state.settings.music}" data-setting="music" aria-label="میزان موسیقی"></label>
      <label class="settings-range-row"><span>جلوه‌های صوتی <output data-setting-output="sfx">${formatFa(state.settings.sfx)}٪</output></span><input type="range" min="0" max="100" value="${state.settings.sfx}" data-setting="sfx" aria-label="میزان جلوه‌های صوتی"></label>
      <label class="settings-toggle-row"><span><b>حالت بی‌صدا</b><small>موسیقی و جلوه‌های صوتی را خاموش می‌کند.</small></span><input type="checkbox" data-setting="silent" ${state.settings.silent ? 'checked' : ''}></label>
      ${notificationSupported ? `<label class="settings-toggle-row"><span><b>اعلان‌های مهم</b><small>یادآوری آماده‌شدن محصولات کارگاه.</small></span><input type="checkbox" data-setting="notifications" ${state.settings.notifications ? 'checked' : ''}></label>` : `<p class="settings-note">اعلان‌ها در این نسخه از دستگاه پشتیبانی نمی‌شوند.</p>`}
    </section>

    <section class="settings-group">
      <header><span class="settings-group-icon">⚙</span><div><b>روش بازی</b><small>رفتار سفارش‌ها را مدیریت کن.</small></div></header>
      <label class="settings-toggle-row"><span><b>تحویل خودکار سفارش‌ها</b><small>پیش از مصرف محصولات، خلاصه و هزینه را نشان می‌دهد.</small></span><input type="checkbox" data-setting="autoDelivery" ${state.settings.autoDelivery ? 'checked' : ''}></label>
    </section>

    <section class="settings-group">
      <header><span class="settings-group-icon">♙</span><div><b>حساب بازیکن</b><small>${escapeHtml(onlineStatus)}</small></div></header>
      <button class="settings-link-row" data-action="player-name-edit"><span><b>نام بازیکن</b><small>${escapeHtml(playerName() || 'ثبت نام')}</small></span><i>ویرایش ‹</i></button>
      <button class="settings-link-row" data-action="player-handle-edit"><span><b>شناسهٔ آنلاین</b><small dir="ltr">@${escapeHtml(state.profile?.handle || 'ثبت‌نشده')}</small></span><i>مدیریت ‹</i></button>
      <button class="settings-link-row" data-action="leaderboard"><span><b>جدول برترین‌ها</b><small>رتبه‌بندی واقعی در صورت اتصال به سرور.</small></span><i>مشاهده ‹</i></button>
      ${isOnlineConfigured() && state.profile?.handleVerified ? '<button class="settings-link-row is-danger" data-action="delete-online-account"><span><b>حذف اطلاعات آنلاین</b><small>ذخیرهٔ محلی بازی باقی می‌ماند.</small></span><i>حذف ‹</i></button>' : ''}
    </section>

    <section class="settings-group">
      <header><span class="settings-group-icon">?</span><div><b>راهنما و پشتیبانی</b><small>دسترسی‌های ضروری بازی.</small></div></header>
      <div class="settings-shortcuts">
        <button data-action="tutorial-restart">🎓 اجرای دوبارهٔ آموزش</button>
        <button data-action="help">📘 راهنمای بازی</button>
        <button data-action="terms">📜 قوانین استفاده</button>
        <button data-action="privacy">🔒 حریم خصوصی</button>
        <button data-action="support">✉️ پشتیبانی</button>
      </div>
    </section>

    <section class="settings-group settings-danger-group">
      <header><span class="settings-group-icon">!</span><div><b>مدیریت داده‌ها</b><small>بازنشانی، پیشرفت محلی این دستگاه را پاک می‌کند.</small></div></header>
      <button class="settings-reset-button" data-action="reset">بازنشانی بازی</button>
    </section>
    <footer class="settings-footer">غذامذا · نسخهٔ ${escapeHtml(APP_VERSION)}</footer>
  </div>`;
  openModal('تنظیمات بازی', body, { action: 'settings' });
  $('#overlay-root .modal')?.classList.add('settings-modal');
}
function renderLegalDocument(kind) {
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? 'سیاست حفظ حریم خصوصی غذامذا' : 'قوانین استفاده از غذامذا';
  const body = isPrivacy ? `
    <article class="legal-document">
      <p class="legal-lead">غذامذا تلاش می‌کند فقط اطلاعات لازم برای اجرای بازی و قابلیت‌هایی را که خودت فعال می‌کنی نگهداری کند.</p>
      <h3>۱. اطلاعات روی دستگاه</h3><p>نام نمایشی، شناسه محلی، پیشرفت، موجودی، سفارش‌ها، تنظیمات و تصویر انتخابی پروفایل در حافظه برنامه ذخیره می‌شوند. پاک‌کردن داده‌های برنامه یا حذف آن ممکن است این اطلاعات را از بین ببرد.</p>
      <h3>۲. شناسه و رتبه‌بندی آنلاین</h3><p>پس از فعال‌شدن سرویس آنلاین، شناسه بازیکن، نام نمایشی، سطح و آمار لازم برای جدول برترین‌ها به سرور ارسال می‌شوند. شناسه و نام نمایشی انتخابی ممکن است در جدول رتبه‌بندی برای دیگر بازیکنان قابل مشاهده باشد؛ از نام واقعی، شماره تماس یا اطلاعات خصوصی به‌عنوان شناسه استفاده نکن.</p>
      <h3>۳. تصویر و فایل‌های شخصی</h3><p>انتخاب عکس پروفایل فقط با اقدام خودت و از طریق انتخاب‌گر سیستم انجام می‌شود. تصویر پس از فشرده‌سازی روی دستگاه می‌ماند و برای رتبه‌بندی آنلاین ارسال نمی‌شود.</p>
      <h3>۴. ورود ناشناس و امنیت</h3><p>نسخه آماده اتصال از شناسه ناشناس سرویس آنلاین برای مالکیت شناسه بازیکن استفاده می‌کند و برای این قابلیت به ایمیل یا شماره تلفن نیاز ندارد. اطلاعات محرمانه سرور هرگز نباید در فایل برنامه یا نسخه عمومی کد قرار بگیرند.</p>
      <h3>۵. اعلان‌ها و داده‌های فنی</h3><p>اعلان‌ها اختیاری‌اند و با اجازه سیستم‌عامل فعال می‌شوند. بازی در این نسخه ابزار تبلیغات شخصی‌سازی‌شده یا فروش اطلاعات شخصی ندارد. سرویس میزبان آنلاین ممکن است داده‌های فنی لازم برای امنیت و پایداری درخواست‌ها را پردازش کند.</p>
      <h3>۶. حذف و نگهداری اطلاعات</h3><p>پاک‌کردن برنامه، نشست ناشناس ذخیره‌شده روی دستگاه را حذف می‌کند اما لزوماً پروفایل آنلاین را از سرور پاک نمی‌کند. در صورت اتصال سرور، گزینه «حذف شناسه و اطلاعات آنلاین» در تنظیمات، پروفایل، snapshot و امتیازهای رتبه‌بندی را حذف می‌کند؛ پیشرفت محلی بازی روی دستگاه باقی می‌ماند.</p>
      <h3>۷. تغییرات سیاست</h3><p>با فعال‌شدن سرویس‌های تازه، این سیاست پیش از انتشار رسمی بازبینی می‌شود. نسخه ۲.۳.۰ · ۲۱ آذر ۱۴۰۵.</p>
    </article>` : `
    <article class="legal-document">
      <p class="legal-lead">با نصب یا استفاده از غذامذا، قوانین زیر را می‌پذیری. لطفاً آن‌ها را با دقت بخوان.</p>
      <h3>۱. موضوع بازی</h3><p>غذامذا یک بازی سرگرمی درباره ادغام مواد اولیه، آماده‌کردن سفارش مشتری‌ها و توسعه کافه‌رستوران ایرانی است. استفاده از بازی برای فعالیت غیرقانونی، آسیب به دیگران یا نقض حقوق دیگران مجاز نیست.</p>
      <h3>۲. ذخیره و شناسه بازیکن</h3><p>پیشرفت بازی به‌صورت محلی ذخیره می‌شود. پس از فعال‌شدن سرویس آنلاین، شناسه بازیکن باید یکتا باشد و نام نمایشی و آمار بازی برای جدول برترین‌ها ارسال می‌شود. بازیکن مسئول انتخاب شناسه و نام نمایشی غیرحساس و رعایت احترام در آن‌هاست.</p>
      <h3>۳. رقابت منصفانه</h3><p>استفاده از ابزار تقلب، دست‌کاری امتیاز، سوءاستفاده از خطاهای نرم‌افزاری یا ایجاد اختلال در سرویس آنلاین ممنوع است. رتبه‌بندی ممکن است برای بررسی سوءاستفاده اصلاح یا موقتاً متوقف شود.</p>
      <h3>۴. خریدهای درون‌برنامه‌ای</h3><p>درگاه پرداخت و خرید واقعی در این نسخه فعال نیست. قیمت‌های فروشگاه صرفاً نمایشی‌اند و هیچ وجهی دریافت نمی‌شود. فعال‌سازی خرید نیازمند نمایش قیمت نهایی و شرایط پرداخت و بازپرداخت پیش از خرید است.</p>
      <h3>۵. محتوا و به‌روزرسانی</h3><p>ممکن است برای رفع خطا، بهبود تعادل، تغییر محتوا یا ارتقای امنیت نسخه‌های تازه منتشر شوند. تلاش می‌شود پیشرفت بازیکن حفظ شود، اما نگهداری نسخه پشتیبان توسط بازیکن تا زمان فعال‌شدن پشتیبان‌گیری ابری ضروری است.</p>
      <h3>۶. دسترس‌پذیری و مسئولیت</h3><p>بازی برای اجرای آفلاین طراحی شده و امکانات آنلاین به اتصال اینترنت و در دسترس‌بودن سرویس میزبان وابسته‌اند. دسترس‌پذیری دائمی شبکه یا بازیابی داده‌های حذف‌شده تضمین نمی‌شود.</p>
      <h3>۷. به‌روزرسانی قوانین</h3><p>در صورت تغییر اساسی امکانات یا شیوه پردازش اطلاعات، قوانین در همین بخش به‌روزرسانی می‌شوند. نسخه ۲.۳.۰ · ۲۱ آذر ۱۴۰۵.</p>
    </article>`;
  openModal(title, body, { action: kind });
}

function renderHelp() {
  const body = `<div class="help-list"><p class="help-intro">به غذامذا خوش اومدی! اینجا مدیر یه کافه‌رستوران ایرانی هستی. مواد اولیه رو از ایستگاه‌ها بگیر، محصول‌های هم‌نوع رو ادغام کن، سفارش مشتری‌ها رو آماده کن و کم‌کم بخش‌های تازه‌ای به کافه اضافه کن.</p>
    <details open><summary>۱) چطور مواد و محصولات رو ترکیب کنم؟</summary><p>دو محصول کاملاً یکسان و هم‌سطح رو روی هم بکش. مثلاً دو دونه قهوه آسیاب‌شده با هم ترکیب می‌شن و محصول مرحله بعد رو می‌سازن. اگه کشیدن سخت بود، اول یک محصول رو لمس کن و بعد همتاش رو انتخاب کن. ادغام دستی رایگانه.</p></details>
    <details><summary>۲) ایستگاه‌های آماده‌سازی چه کار می‌کنن؟</summary><p>هر ایستگاه محصول زنجیره خودش رو به‌مرور تولید می‌کنه: آسیاب و اسپرسو، قنادی، گریل کباب، چای و دمنوش، آشپزخونه غذای ایرانی و بار شیک. وقتی محصول آماده شد، دکمه دریافت رو بزن؛ هر ایستگاه تا چهار محصول نگه می‌داره.</p></details>
    <details><summary>۳) چطور سفارش مشتری رو آماده کنم؟</summary><p>از نوار پایین وارد «مشتری‌ها» شو. هر سفارش، نام محصول و تعداد لازم رو نشون می‌ده. راه ساخت هم زیر هر محصول نوشته شده؛ دو محصول هم‌سطح رو ادغام کن تا به مرحله نهایی برسی. بعد سفارش رو تحویل بده و سکه و تجربه بگیر.</p></details>
    <details><summary>۴) هر زنجیره چه محصولاتی داره؟</summary><p>قهوه از دانه و آسیاب تا اسپرسو و لاته پیش می‌ره؛ قنادی از آرد و مایه کیک تا شیرینی و چیزکیک؛ زنجیره کباب به چلوکباب می‌رسه؛ چای و دمنوش، سبزی و قورمه‌سبزی و انواع شیک هم هرکدوم دستور و ایستگاه مخصوص خودشون رو دارن. جزئیات کامل توی دانشنامه محصول‌هاست.</p></details>
    <details><summary>۵) اگر تخته پر شد چه کنم؟</summary><p>محصول‌های اضافه رو به انبار منتقل کن، محصول‌های همسان رو ادغام کن یا سفارش‌های آماده رو تحویل بده. می‌تونی از گزینه گسترش تخته هم خانه‌های بیشتری باز کنی.</p></details>
    <details><summary>۶) سکه‌های بازی چطور به دست میان؟</summary><p>درآمد اصلی از تحویل سفارش‌هاست. قیمت و پاداش‌ها برای حال‌وهوای منوهای امروز کافه‌رستوران‌های ایران تنظیم شده؛ سفارش‌های بزرگ‌تر و چندبخشی معمولاً پاداش بیشتری دارن. خرید ماده اولیه فقط یک راه میان‌بُره.</p></details>
    <details><summary>۷) توان کمکی چیه؟</summary><p>توان فقط برای مرتب‌سازی تخته و جمع‌آوری یک‌جای محصولات آماده مصرف می‌شه. تموم شدنش جلوی ادغام دستی یا دریافت تکی محصول رو نمی‌گیره و هر پنج دقیقه یک واحدش خودکار برمی‌گرده.</p></details>
    <details><summary>۸) پیشرفت بازی کجا ذخیره می‌شه؟</summary><p>پیشرفت، سفارش‌ها و محصول‌ها روی همین دستگاه ذخیره می‌شن. پاک‌کردن داده‌های برنامه ممکنه ذخیره رو حذف کنه؛ حساب کاربری و پشتیبان ابری هنوز فعال نیست.</p></details>
  </div>`;
  openModal('راهنمای غذامذا', body, { action: 'help' });
}
const PROFILE_AVATARS = [
  ['boy-child','پسربچه'], ['girl-child','دختربچه'], ['boy-teen','پسر نوجوان'], ['girl-teen','دختر نوجوان'],
  ['young-man','مرد جوان'], ['young-woman','زن جوان'], ['middle-man','مرد میانسال'], ['middle-woman','زن میانسال'],
  ['elder-man','پیرمرد'], ['elder-woman','پیرزن'],
];
function getAvatarSrc() {
  if (state.profile?.photoData) return state.profile.photoData;
  const id = PROFILE_AVATARS.some(([key]) => key === state.profile?.avatarId) ? state.profile.avatarId : 'boy-child';
  return `assets/avatars/${id}.webp`;
}
function renderProfile() {
  const region = currentRegion();
  const avatarOptions = PROFILE_AVATARS.map(([id,label]) => `<button type="button" class="avatar-choice ${!state.profile?.photoData && state.profile?.avatarId === id ? 'selected' : ''}" data-action="select-avatar" data-avatar-id="${id}" aria-pressed="${!state.profile?.photoData && state.profile?.avatarId === id}"><img src="assets/avatars/${id}.webp" alt="${label}" loading="lazy"><small>${label}</small></button>`).join('');
  const handleLabel = state.profile?.handle ? `@${escapeHtml(state.profile.handle)} · ${state.profile.handleVerified ? 'تأییدشده آنلاین' : 'محلی و تأییدنشده'}` : 'شناسه ثبت نشده';
  const body = `<div class="profile-summary"><span class="profile-avatar"><img src="${getAvatarSrc()}" alt="تصویر پروفایل"></span><div><b>${escapeHtml(playerName() || 'مدیر غذامذا')}</b><small>مدیر غذامذا · سطح ${formatFa(state.level)} · ${formatFa(state.xp)} / ${formatFa(xpToNext(state.level))} تجربه</small><small>${region.name}</small><small class="profile-handle">${handleLabel}</small></div></div>
    <section class="profile-editor"><div class="section-heading"><div><h3>تصویر پروفایل</h3><small>یکی از شخصیت‌ها را انتخاب کن یا عکس دلخواهت را از گالری بردار.</small></div></div>
      <div class="avatar-grid">${avatarOptions}</div>
      <input id="profile-photo-input" class="visually-hidden-file" type="file" accept="image/*" aria-label="انتخاب عکس از گالری">
      <div class="profile-photo-actions"><button type="button" class="secondary-btn" data-action="choose-avatar-photo">🖼️ انتخاب از گالری</button><button type="button" class="secondary-btn" data-action="reset-avatar">بازگشت به آواتار</button></div>
      <small class="profile-storage-note">تصویر انتخابی پس از کوچک‌سازی، فقط روی همین دستگاه ذخیره می‌شود و به سرور ارسال نمی‌شود.</small>
    </section>
    <button class="secondary-btn full-btn" data-action="player-handle-edit">تغییر شناسه بازیکن</button><div class="stat-grid"><div class="stat-card"><small>ادغام موفق</small><b>${formatFa(state.merges)}</b></div><div class="stat-card"><small>سفارش تکمیل‌شده</small><b>${formatFa(state.ordersDone)}</b></div><div class="stat-card"><small>صندوقچه بازشده</small><b>${formatFa(state.chestsOpened)}</b></div><div class="stat-card"><small>بخش‌های راه‌اندازی‌شده</small><b>${formatFa(state.regionsCompleted)}</b></div><div class="stat-card"><small>سکه به‌دست‌آمده</small><b><span class="money-phrase">${formatCashHud(state.stats.totalCoinsEarned)}&nbsp;سکه</span></b></div><div class="stat-card"><small>محصول ساخته‌شده</small><b>${formatFa(state.stats.totalItemsMade)}</b></div></div>`;
  openModal('پروفایل بازیکن', body, { action: 'profile' });
}
function showLevelUps(levelUps) {
  if (!levelUps?.length) return;
  playTone('levelup');
  const rewards = levelUps.map((x) => `سطح ${formatFa(x.level)}: ${moneyPhrase(x.coins)} و ${formatFa(x.gems)} الماس`).join('<br>');
  const cafeNameUnlocked = levelUps.some((entry) => entry.level >= CAFE_NAME_UNLOCK_LEVEL) && state.cafeName === 'غذامذا';
  const unlockNote = cafeNameUnlocked ? `<div class="cafe-name-levelup"><b>🎉 جایزه تازه باز شد!</b><p>از حالا می‌تونی برای مغازه‌ات یک اسم اختصاصی انتخاب کنی.</p></div>` : '';
  const footer = cafeNameUnlocked ? '<button class="secondary-btn" data-action="close">بعداً</button><button class="primary-btn" data-action="cafe-name-edit">نام‌گذاری کافه</button>' : '<button class="primary-btn full-btn" data-action="close">ادامه</button>';
  openModal('غذامذا یه قدم حرفه‌ای‌تر شد!', `<div class="levelup-hero">🎉<b>آفرین! سطح غذامذا بالاتر رفت.</b><p>${rewards}</p><small>با بالا رفتن سطح، زنجیره‌های تازه و امکانات بیشتری در دسترس قرار می‌گیرند.</small>${unlockNote}</div>`, { footer });
}
function handleBoardTap(index) {
  const clicked = state.board[index];
  if (selectedBoardIndex === null) {
    if (clicked) { selectedBoardIndex = index; renderBoard(); const info = itemInfo(clicked); if (info) toast(`${info.name} · سطح ${formatFa(clicked.level)}`); }
    return;
  }
  const from = selectedBoardIndex;
  if (from === index) { selectedBoardIndex = null; renderBoard(); return; }
  if (!clicked) {
    state.board[index] = state.board[from]; state.board[from] = null;
    selectedBoardIndex = null; playTone('tap'); render(); return;
  }
  const result = mergeAt(state, from, index);
  if (result.ok) {
    lastMergedCell = index;
    selectedBoardIndex = null; playTone('merge', result.item.level); render();
    lastMergedCell = -1;
    const info = itemInfo(result.item);
    toast(`ادغام موفق! ${info.name} ساخته شد.`, 'gold');
    if (result.collectionUnlocked) toast('مجموعه کامل شد؛ نشان تازه‌ای به مجموعه غذامذا اضافه شد! ⭐', 'gold');
    if (result.levelUps.length) showLevelUps(result.levelUps);
  } else {
    selectedBoardIndex = index; renderBoard();
    if (result.reason === 'different') { playTone('fail'); toast('برای ادغام، دو محصول هم‌نوع و هم‌سطح لازم است.'); }
    if (result.reason === 'max') toast('این محصول به بالاترین سطح زنجیره رسیده است.');
  }
}
function handleBoardDrop(from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to || !state.board[from]) return;
  if (!state.board[to]) {
    state.board[to] = state.board[from]; state.board[from] = null;
    selectedBoardIndex = null; playTone('tap'); render(); return;
  }
  const result = mergeAt(state, from, to);
  selectedBoardIndex = null;
  if (result.ok) {
    lastMergedCell = to;
    playTone('merge', result.item.level); render();
    lastMergedCell = -1;
    toast(`ادغام موفق! ${itemInfo(result.item).name} ساخته شد.`, 'gold');
    if (result.collectionUnlocked) toast('مجموعه کامل شد؛ نشان تازه‌ای به مجموعه غذامذا اضافه شد! ⭐', 'gold');
    if (result.levelUps.length) showLevelUps(result.levelUps);
  } else {
    renderBoard();
    if (result.reason === 'different') { playTone('fail'); toast('این دو محصول قابل ادغام نیستند.'); }
    if (result.reason === 'max') toast('این محصول به بالاترین سطح زنجیره رسیده است.');
  }
}
function rerenderCurrentModal() {
  switch (currentModal) {
    case 'orders': if (currentModal) closeModal(); renderOrders(); break;
    case 'delivery': renderDelivery(); break;
    case 'leaderboard': renderLeaderboard(leaderboardPeriod); break;
    case 'online-setup': renderOnlineSetup(); break;
    case 'mission': renderMission(); break;
    case 'shop': renderShop(); break;
    case 'regions': renderRegions(); break;
    case 'warehouse': renderWarehouse(); break;
    case 'encyclopedia': renderEncyclopedia(); break;
    case 'chests': renderChests(); break;
    case 'daily': renderDaily(); break;
    case 'achievements': renderAchievements(); break;
    case 'season': renderSeason(); break;
    case 'settings': renderSettings(); break;
    case 'market': renderMarket(); break;

    default: break;
  }
}
function suggestStore(currency, context) {
  const now = Date.now();
  if (now - lastStoreNudgeAt < 4 * 60 * 60 * 1000) return;
  lastStoreNudgeAt = now;
  const premium = currency === 'gems';
  const body = premium
    ? `<p>برای این میان‌بُر به الماس بیشتری نیاز داری. می‌تونی فعلاً با سفارش‌ها و جایزه‌ها الماس جمع کنی یا بسته‌های فروشگاه رو ببینی.</p><div class="mission-tip">خرید واقعی هنوز فعال نشده؛ هیچ مبلغی از حسابت کم نمی‌شه.</div>`
    : `<p>برای ${context || 'این کار'} کمی سکه کم داری. سفارش‌های مشتری‌ها و فروش محصول‌های اضافه، راه اصلی و منصفانه‌ی جمع‌کردن پوله.</p><div class="mission-tip">اگر دوست داشتی، بسته‌های فروشگاه رو هم ببین؛ خرید واقعی هنوز فعال نیست.</div>`;
  openModal('یه میان‌بُر کوچولو؟ ✨', body, { action: 'shop-nudge', footer: '<button class="secondary-btn" data-action="close">ادامه بازی</button><button class="primary-btn" data-action="shop">دیدن فروشگاه</button>' });
}

async function removeOnlinePlayerAccount() {
  if (!state.profile?.handleVerified || !isOnlineConfigured()) { toast('شناسه آنلاین فعالی برای حذف وجود ندارد.'); return; }
  if (!confirm('شناسه و اطلاعات رتبه‌بندی آنلاین این بازیکن برای همیشه حذف شود؟ پیشرفت محلی بازی روی همین دستگاه باقی می‌ماند.')) return;
  try {
    await deleteOnlinePlayerAccount();
    state.profile.handle = '';
    state.profile.handleVerified = false;
    saveState();
    closeModal();
    renderSettings();
    toast('اطلاعات آنلاین حذف شد؛ پیشرفت محلی بازی باقی ماند.', 'gold');
  } catch (error) {
    toast(error?.message || 'حذف اطلاعات آنلاین انجام نشد. دوباره تلاش کن.', 'error');
  }
}

function runAction(action, target) {
  switch (action) {
    case 'close': if (currentModal === 'player-name') break; if (currentModal === 'merge-batch') pendingMergeBatch = null; if (currentModal === 'tutorial') { clearTutorialHighlight(); saveState(); closeModal(); } else closeModal(); break;
    case 'home': if (currentModal) closeModal(); setMainPage('home'); break;
    case 'cafe': if (currentModal) closeModal(); cafePanel = 'none'; cafeEditing = false; setMainPage('cafe'); break;
    case 'board': if (currentModal) closeModal(); setMainPage('board'); break;
    case 'workshop': if (currentModal) closeModal(); setMainPage('workshop'); break;
    case 'more': if (currentModal) closeModal(); setMainPage('more'); break;
    case 'orders': if (currentModal) closeModal(); renderOrders(); break;
    case 'delivery': renderDelivery(); break;
    case 'leaderboard': renderLeaderboard(); break;
    case 'leaderboard-period': renderLeaderboard(target.dataset.period); break;
    case 'auto-delivery-preview': renderAutoDeliveryPreview(); break;
    case 'merge-assistant-toggle': mergeAssistantOpen = !mergeAssistantOpen; renderMergeAssistant(); break;
    case 'merge-pair': {
      const from = Number(target.dataset.from), to = Number(target.dataset.to);
      const result = mergeAt(state, from, to);
      if (!result.ok) { playTone('fail'); toast(result.reason === 'max' ? 'این محصول به بالاترین سطح رسیده.' : result.reason === 'locked' ? 'این محصول برای سفارش یا عملیات دیگری رزرو شده است.' : 'این جفت دیگه آمادهٔ ادغام نیست؛ تخته به‌روز شد.'); }
      else { lastMergedCell = to; selectedBoardIndex = null; playTone('merge', result.item.level); toast(`${itemInfo(result.item)?.name || 'محصول جدید'} ساخته شد!`, 'gold'); }
      render();
      lastMergedCell = -1;
      break;
    }
    case 'merge-pairs': {
      const chain = String(target.dataset.chain || '');
      const level = Number(target.dataset.level);
      const pairs = findMergePairs(state, chain, level);
      if (!pairs.length) { toast('در این مرحله دیگر جفت آماده‌ای وجود ندارد.'); renderBoard(); break; }
      const ingredient = itemInfo({ chain, level });
      const output = itemInfo({ chain, level: level + 1 });
      const signature = JSON.stringify(state.board.map((item) => item ? [item.id, item.chain, item.level, item.locked, item.reserved, item.reservedBy] : null));
      pendingMergeBatch = { chain, level, count: pairs.length, signature };
      openModal('تأیید ادغام گروهی', `<div class="merge-batch-confirm"><div class="merge-batch-count">${formatFa(pairs.length)} <small>جفت آماده</small></div><p>با تأیید تو، ${formatFa(pairs.length * 2)} عدد <b>${escapeHtml(ingredient?.name || 'محصول')}</b> در همین مرحله مصرف و ${formatFa(pairs.length)} عدد <b>${escapeHtml(output?.name || 'محصول بعدی')}</b> ساخته می‌شود.</p><small>محصول‌های زنجیره‌ها و سطح‌های دیگر، سفارش‌ها و انبار دست‌نخورده می‌مانند.</small></div>`, {
        action: 'merge-batch',
        footer: '<button class="secondary-btn" data-action="close">انصراف</button><button class="primary-btn" data-action="confirm-merge-pairs">تأیید و ادغام</button>',
      });
      break;
    }
    case 'confirm-merge-pairs': {
      const pending = pendingMergeBatch;
      pendingMergeBatch = null;
      if (!pending) { closeModal(); toast('پیش‌نمایش ادغام منقضی شده است.'); break; }
      const signature = JSON.stringify(state.board.map((item) => item ? [item.id, item.chain, item.level, item.locked, item.reserved, item.reservedBy] : null));
      const livePairs = findMergePairs(state, pending.chain, pending.level);
      if (signature !== pending.signature || livePairs.length !== pending.count) {
        closeModal(); renderBoard(); toast('تخته تغییر کرده؛ پیش‌نمایش تازه را بررسی کن.'); break;
      }
      const result = mergeAllPairsAtLevel(state, pending.chain, pending.level);
      if (!result.ok) { playTone('fail'); toast('ادغام انجام نشد؛ تخته بدون تغییر باقی ماند.'); }
      else {
        selectedBoardIndex = null;
        playTone('merge', pending.level + 1);
        toast(`${formatFa(result.count)} جفت ترکیب شد؛ ${formatFa(result.count)} عدد ${itemInfo({ chain: pending.chain, level: pending.level + 1 })?.name || 'محصول جدید'} ساخته شد.`, 'gold');
      }
      closeModal();
      render();
      break;
    }
    case 'auto-delivery-confirm': confirmAutoDelivery(); break;
    case 'online-setup': renderOnlineSetup(); break;
    case 'mission': renderMission(); break;
    case 'regions': renderRegions(); break;
    case 'shop': renderShop(target.dataset.tab || shopTab); break;
    case 'shop-tab': renderShop(target.dataset.tab); break;
    case 'warehouse': renderWarehouse(); break;
    case 'encyclopedia': renderEncyclopedia(); break;
    case 'warehouse-sort': warehouseSort = target.dataset.sort; renderWarehouse(); break;
    case 'settings': renderSettings(); break;
    case 'help': renderHelp(); break;
    case 'stamina-help': openModal('توان کمکی چیه؟', `<div class="help-list"><p>توان کمکی برای دو کار مصرف می‌شه: <b>مرتب‌کردن تخته</b> و <b>جمع‌آوری یک‌جای محصولات آماده ایستگاه‌ها</b>.</p><div class="mission-requirement"><span>ظرفیت ذخیره</span><b>۵ واحد</b></div><div class="mission-requirement"><span>بازیابی خودکار</span><b>۱ واحد در هر ۵ دقیقه</b></div><p>ادغام دستی و دریافت محصول از هر ایستگاه به‌صورت جداگانه رایگان است. پس از مصرف، لازم نیست کاری انجام بدهی؛ زمان‌سنج به‌طور خودکار توان را برمی‌گرداند.</p></div>`, { action: 'stamina-help' }); break;
    case 'tutorial-toggle': {
      const root = $('#overlay-root');
      tutorialCollapsed = !tutorialCollapsed;
      root.dataset.tutorialCollapsed = tutorialCollapsed ? 'true' : 'false';
      break;
    }
    case 'tutorial-back': if (state.tutorial.step > 0) { clearTutorialHighlight(); state.tutorial.step -= 1; state.tutorial.paused = false; saveState(); renderTutorialStep(); } break;
    case 'tutorial-next': clearTutorialHighlight(); state.tutorial.paused = false; state.tutorial.step += 1; saveState(); renderTutorialStep(); break;
    case 'tutorial-pause': clearTutorialHighlight(); state.tutorial.paused = true; saveState(); closeModal(); toast('آموزش مکث شد؛ هر زمان خواستی از تنظیمات دوباره اجراش کن.'); break;
    case 'tutorial-skip': clearTutorialHighlight(); state.tutorial.completed = true; state.tutorial.paused = false; state.tutorial.step = 0; saveState(); closeModal(); toast('هر زمان خواستی از تنظیمات، آموزش را دوباره اجرا کن.'); break;
    case 'tutorial-restart': closeModal(); if (!playerName()) { requestPlayerName(false); break; } state.tutorial.completed = false; state.tutorial.paused = false; startTutorial(true); break;
    case 'notifications-later': state.settings.notificationAsked = true; state.settings.notifications = false; saveState(); closeModal(); if (!state.tutorial.completed && !state.tutorial.paused) startTutorial(false); break;
    case 'notifications-enable': {
      state.settings.notificationAsked = true;
      const granted = Boolean(window.VillaShahrAndroid?.requestNotifications?.());
      state.settings.notifications = true; saveState(); closeModal();
      toast(granted ? 'اعلان‌های غذامذا فعال شد؛ فقط خبرهای مهم رو می‌فرستیم.' : 'درخواست اجازه اعلان نمایش داده شد؛ اگر اجازه بدی خبرت می‌کنیم.', 'gold');
      if (!state.tutorial.completed && !state.tutorial.paused) setTimeout(() => startTutorial(false), 250);
      break;
    }
    case 'set-theme': state.settings.theme = target.dataset.theme === 'light' ? 'light' : 'dark'; state.settings.themePreferenceSet = true; applyTheme(); saveState(); renderSettings(); break;
    case 'profile': renderProfile(); break;
    case 'select-avatar': {
      const id = target.dataset.avatarId;
      if (PROFILE_AVATARS.some(([avatarId]) => avatarId === id)) {
        state.profile.avatarId = id; state.profile.photoData = ''; saveState(); renderHud(); renderProfile();
      }
      break;
    }
    case 'choose-avatar-photo': $('#profile-photo-input')?.click(); break;
    case 'reset-avatar': state.profile.photoData = ''; state.profile.avatarId = 'boy-child'; saveState(); renderHud(); renderProfile(); break;
    case 'player-name-edit': requestPlayerName(true); break;
    case 'cafe-name-edit': requestCafeName(); break;
    case 'player-handle-edit': requestPlayerHandle(true); break;
    case 'delete-online-account': void removeOnlinePlayerAccount(); break;
    case 'save-player-name': {
      const name = cleanPlayerName($('#player-name-input')?.value);
      if (!$('#player-handle-input')) {
        if (!name) { toast('یه اسم کوتاه برام بنویس.'); $('#player-name-input')?.focus?.(); break; }
        state.playerName = name; saveState(); closeModal(); renderTown(); toast(`اسم بازیکن به ${name} تغییر کرد.`); break;
      }
      void saveInitialIdentity(name, $('#player-handle-input')?.value || '');
      break;
    }
    case 'save-player-handle': void savePlayerHandle(); break;
    case 'save-cafe-name': {
      const name = cleanCafeName($('#cafe-name-input')?.value);
      if (name.length < 3) { toast('برای تابلوی کافه یک اسم حداقل سه‌حرفی بنویس.'); $('#cafe-name-input')?.focus?.(); break; }
      state.cafeName = name; saveState(); closeModal(); renderTown(); toast(`اسم مغازه به «${escapeHtml(name)}» تغییر کرد.`, 'gold'); playTone('reward'); break;
    }
    case 'use-handle-suggestion': {
      const input = $('#player-handle-input');
      if (input) { input.value = cleanPlayerHandle(target.dataset.handle); showHandleFeedback('این پیشنهاد انتخاب شد؛ حالا ثبتش کن.'); input.focus(); }
      break;
    }
    case 'chests': renderChests(); break;
    case 'daily': renderDaily(); break;
    case 'event': renderEvent(); break;
    case 'market': renderMarket(); break;
    case 'cafe-edit-toggle': cafeEditing = !cafeEditing; cafeSelectedId = null; renderCafePage(); toast(cafeEditing ? 'حالت چیدمان فعاله؛ وسایل رو بکش و در جای دلخواه رها کن.' : 'چیدمان کافه ذخیره شد.', 'gold'); break;
    case 'cafe-open-store': cafePanel = 'shop'; renderCafePage(); break;
    case 'cafe-open-inventory': cafePanel = 'inventory'; renderCafePage(); break;
    case 'cafe-close-panel': cafePanel = 'none'; renderCafePage(); break;
    case 'cafe-category': cafeCategory = CAFE_CATEGORIES.some((entry) => entry.id === target.dataset.category) ? target.dataset.category : 'furniture'; renderCafePage(); break;
    case 'cafe-buy': {
      const result = purchaseCafeItem(state, target.dataset.sku);
      if (!result.ok) { playTone('fail'); toast(result.reason === 'funds' ? `برای خرید ${formatCashHud(result.cost)} سکه کم داری.` : result.reason === 'level' ? `این وسیله در سطح ${formatFa(result.requiredLevel)} باز می‌شه.` : result.reason === 'owned-limit' ? 'از این مدل به حداکثر تعداد مجاز رسیدی.' : 'خرید انجام نشد.'); }
      else { cafeEditing = false; cafeSelectedId = result.item.instanceId; cafePanel = 'shop'; playTone('reward'); toast(result.stored ? 'خرید انجام شد؛ وسیله در انبار مغازه قرار گرفت.' : 'خرید انجام شد و وسیله به کافه اضافه شد!', 'gold'); saveState(); renderHud(); renderCafePage(); }
      break;
    }
    case 'cafe-select': {
      if (Date.now() < cafeSuppressClickUntil) break;
      const entry = getCafeItem(state, target.dataset.cafeId);
      if (!entry) break;
      cafeSelectedId = entry.instanceId;
      if (cafeEditing) { renderCafePage(); toast('برای جابه‌جایی، وسیله رو نگه دار و بکش. برای جزئیات، حالت چیدمان رو خاموش کن.'); }
      else renderCafeItemDetails(entry.instanceId);
      break;
    }
    case 'cafe-upgrade': {
      const result = upgradeCafeItem(state, target.dataset.cafeId);
      if (!result.ok) toast(result.reason === 'funds' ? `برای ارتقا ${formatCashHud(result.cost)} سکه لازم داری.` : 'این وسیله دیگه قابل ارتقا نیست.');
      else { playTone('reward'); saveState(); renderHud(); renderCafePage(); renderCafeItemDetails(result.item.instanceId); toast('تجهیزات کافه ارتقا پیدا کرد.', 'gold'); }
      break;
    }
    case 'cafe-store-item': {
      const result = storeCafeItem(state, target.dataset.cafeId);
      if (result.ok) { cafeSelectedId = null; cafeEditing = false; cafePanel = 'inventory'; saveState(); renderHud(); renderCafePage(); toast('وسیله به انبار مغازه منتقل شد.'); }
      break;
    }
    case 'cafe-place-item': {
      const result = placeCafeItem(state, target.dataset.cafeId);
      if (!result.ok) toast(result.reason === 'room-full' ? 'فضای چیدمان پره؛ اول یک وسیله رو به انبار منتقل کن.' : 'امکان قراردادن وسیله وجود نداره.');
      else { cafeSelectedId = result.item.instanceId; saveState(); renderHud(); renderCafePage(); toast('وسیله در کافه قرار گرفت.', 'gold'); }
      break;
    }
    case 'cafe-visitor': openModal('بازدید از کافه‌ها', '<div class="cafe-future-note"><span>🌐</span><b>ویترین آنلاین کافه‌ها</b><p>ساختار نمایش عمومی چیدمان کافه در این نسخه آماده‌سازی شده؛ جست‌وجوی بازیکن‌ها و بازدید آنلاین بعد از راه‌اندازی سرویس عمومی و کنترل‌های حریم خصوصی فعال می‌شه.</p><small>در حال حاضر کافهٔ تو فقط روی همین دستگاه ذخیره می‌شه.</small></div>', { action: 'cafe-visitor', footer: '<button class="primary-btn full-btn" data-action="close">متوجه شدم</button>' }); break;

    case 'season': renderSeason(); break;
    case 'achievements': renderAchievements(); break;
    case 'spawn': {
      const result = spawnFromGenerator(state, target.dataset.chain);
      if (!result.ok) { if (result.reason === 'full') playTone('fail'); toast(result.reason === 'full' ? 'تخته پر است؛ ابتدا کمی فضا باز کن.' : 'هنوز محصول آماده‌ای وجود ندارد.'); }
      else { playTone('coin'); toast('یک محصول تازه به تخته اضافه شد.'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'upgrade-generator': {
      const chain = target.dataset.chain;
      const result = upgradeGenerator(state, chain);
      if (!result.ok) toast(result.reason === 'funds' ? `برای ارتقای دستگاه به ${formatCashHud(result.cost)} سکه نیاز داری.` : result.reason === 'max' ? 'این دستگاه به بالاترین سطح رسیده.' : 'این دستگاه فعلاً در دسترس نیست.');
      else { playTone('reward'); toast(`دستگاه ${CHAINS[chain]?.name || ''} به سطح ${formatFa(result.level)} ارتقا پیدا کرد!`, 'gold'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'call-courier': {
      const result = createCourierOrder(state);
      if (!result.ok) toast(result.reason === 'locked' ? 'سفارش تلفنی از سطح ۳ باز می‌شه.' : 'اول سفارش تلفنی فعلی رو آماده و تحویل پیک بده.');
      else { playTone('notification'); render(); renderDelivery(); toast('تلفن کافه زنگ خورد؛ یه سفارش تازه داریم! ☎️', 'gold'); }
      break;
    }
    case 'speed-generator': {
      const result = speedUpGenerator(state, target.dataset.chain, Date.now(), target.dataset.currency);
      if (!result.ok) { toast(result.reason === 'funds' ? `موجودی کافی نیست؛ ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' سکه'} نیاز داری.` : 'تولیدکننده آماده است.'); if (result.reason === 'funds') suggestStore(result.currency, 'تسریع تولید'); }
      else { playTone('reward'); toast(`زمان تولید با ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' سکه'} کامل شد.`, 'gold'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'collect-all': {
      const result = collectAllGenerators(state);
      if (!result.ok) toast(result.reason === 'stamina' ? 'توان کمکی تموم شده؛ کمی بعد دوباره امتحان کن.' : result.reason === 'full' ? 'تخته پر است.' : 'هنوز تولیدکننده‌ای آماده نیست.');
      else { toast(`${formatFa(result.made)} محصول از ایستگاه‌ها جمع شد.`); playTone('coin'); }
      render(); break;
    }
    case 'deliver': {
      const result = fulfillOrder(state, target.dataset.id);
      if (!result.ok) toast('همه محصولات سفارش هنوز آماده نیستن.');
      else {
        animateCoinFlight(target); playTone('order'); render(); if (result.channel === 'phone') renderDelivery(); else renderOrderList();
        toast(result.channel === 'phone' ? `پیک ${result.courier?.name || ''} راه افتاد؛ ${formatCashHud(result.reward.coins)} سکه به دخل غذامذا اضافه شد! 🛵` : `سفارش با موفقیت تحویل شد؛ ${formatCashHud(result.reward.coins)} سکه به دخل غذامذا اضافه شد.`, 'gold');
        if (result.levelUps.length) showLevelUps(result.levelUps);
        if (result.completedRegion) {
          if (result.completedGame) toast('تبریک! همه بخش‌های غذامذا راه‌اندازی شد؛ حالا صاحب یه کافه‌رستوران حسابی هستی! 🏆');
          else if (result.completedCycle) toast(`شعبه ویژه دوباره ارتقا پیدا کرد؛ پاداش دوره‌ای هم مال توئه! 🏆`);
          else toast('یک بخش تازه برای راه‌اندازی غذامذا باز شد!');
        }
      }
      break;
    }
    case 'sort-board': {
      const result = sortBoard(state);
      if (!result.ok) toast(result.reason === 'stamina' ? 'برای مرتب‌سازی به توان کمکی نیاز داری.' : 'محصول کافی برای مرتب‌سازی وجود ندارد.');
      else { selectedBoardIndex = null; toast(result.alreadySorted ? 'تخته از قبل مرتب شده؛ توان کمکی‌ات محفوظ موند.' : `${formatFa(result.count)} محصول مرتب شد.`); if (result.consumed) playTone('tap'); }
      render(); break;
    }
    case 'upgrade-board': {
      const currency = target.dataset.currency || 'coins';
      const result = upgradeBoard(state, currency);
      if (!result.ok) { toast(result.reason === 'funds' ? `برای گسترش به ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' سکه'} نیاز داری.` : 'تخته به بیشترین اندازه رسیده است.'); if (result.reason === 'funds') suggestStore(result.currency, 'گسترش تخته'); }
      else { toast(`۷ خانه تازه با ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' سکه'} باز شد.`, 'gold'); playTone('reward'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'move-to-warehouse': {
      const result = moveToWarehouse(state, Number(target.dataset.index));
      if (!result.ok) toast(result.reason === 'full' ? 'انبار پر است.' : 'محصولی برای انتقال وجود ندارد.');
      else { selectedBoardIndex = null; toast('محصول به انبار منتقل شد.'); render(); renderWarehouse(); }
      break;
    }
    case 'return-item': {
      const result = returnFromWarehouse(state, Number(target.dataset.index));
      if (!result.ok) toast(result.reason === 'boardFull' ? 'تخته جا ندارد.' : 'محصول پیدا نشد.');
      else { toast('محصول به تخته برگشت.'); render(); renderWarehouse(); }
      break;
    }
    case 'open-chest': {
      const result = openChest(state, target.dataset.type);
      if (!result.ok) toast(result.reason === 'key' ? 'کلید مناسب نداری.' : 'برای باز کردن صندوقچه یک خانه خالی لازم است.');
      else { playTone('chest'); render(); const reward = itemInfo(result.item); openModal('صندوقچه باز شد!', `<div class="chest-reveal ${target.dataset.type}"><div class="reveal-reward-art">${itemPicture(result.item, 'reward-item-art')}</div><div class="reveal-sparkles">✦ ✧ ✦ ✧ ✦</div><b>${reward.name}</b><small>یک محصول سطح ${formatFa(reward.level)} به تخته اضافه شد.</small></div>`, { action: 'chests', footer: '<button class="primary-btn full-btn" data-action="chests">ادامه</button>' }); }
      break;
    }
    case 'shop-test-grant': {
      const result = grantDemoShopPack(target.dataset.pack);
      if (!result.ok) toast(result.reason === 'claimed' ? 'این پیشنهاد قبلاً دریافت شده یا دیگر در دسترس نیست.' : 'این بسته در دسترس نیست.');
      else { playTone('reward'); render(); renderShop(); toast(`${result.label} اضافه شد؛ هیچ پرداختی انجام نشد.`, 'gold'); }
      break;
    }
    case 'buy': {
      const result = buyWithCurrency(state, target.dataset.sku);
      if (!result.ok) toast('موجودی کافی نیست.');
      else { playTone('reward'); render(); renderShop(); toast(`${result.label} دریافت شد.`, 'gold'); }
      break;
    }
    case 'buy-base': {
      const result = purchaseBaseItem(state, target.dataset.chain);
      if (!result.ok) toast(result.reason === 'full' ? 'تخته پر است.' : result.reason === 'funds' ? `به ${formatCashHud(result.cost)} سکه نیاز داری.` : 'این زنجیره هنوز باز نشده است.');
      else { playTone('reward'); render(); renderMarket(); toast('محصول پایه به تخته اضافه شد.'); }
      break;
    }
    case 'activate-cosmetic': {
      const id = target.dataset.cosmetic;
      if (!state.cosmetics.unlocked.includes(id)) break;
      state.cosmetics.active = id; saveState(); render(); renderShop('decor'); toast('زینت تازه فعال شد؛ مزیتش از همین حالا همراهته! ✨', 'gold'); playTone('reward'); break;
    }
    case 'buy-cosmetic': {
      const result = purchaseCosmetic(state, target.dataset.cosmetic);
      if (!result.ok) { toast(result.reason === 'funds' ? `به ${formatFa(result.cost)} الماس نیاز داری.` : result.reason === 'locked' ? `این زینت در سطح ${formatFa(result.level)} باز می‌شه.` : 'این زینت قبلاً دریافت شده است.'); if (result.reason === 'funds') suggestStore('gems', 'دریافت زینت تازه'); }
      else { playTone('reward'); render(); renderShop('decor'); toast(`${result.label} فعال شد.`, 'gold'); }
      break;
    }
    case 'claim-daily': {
      const result = claimDailyReward(state);
      if (!result.ok) toast('هدیه امروز را قبلاً دریافت کرده‌ای.');
      else { playTone('reward'); render(); renderDaily(); toast(`هدیه روز ${formatFa(result.day)} دریافت شد.`, 'gold'); }
      break;
    }
    case 'claim-event': {
      const result = claimEventReward(state);
      if (!result.ok) toast(result.reason === 'claimed' ? 'جایزه این رویداد را قبلاً گرفته‌ای.' : 'رویداد فعالی وجود ندارد.');
      else { playTone('reward'); render(); renderEvent(); toast('جایزه رویداد دریافت شد!', 'gold'); }
      break;
    }
    case 'claim-achievement': {
      const result = claimAchievement(state, target.dataset.type);
      if (!result.ok) toast('این دستاورد هنوز آماده دریافت نیست.');
      else { playTone('reward'); render(); renderAchievements(); toast(`${formatFa(result.gems)} الماس دریافت کردی.`, 'gold'); }
      break;
    }
    case 'season-premium-claim': {
      const result = claimSeasonReward(state, Number(target.dataset.tier), true);
      if (!result.ok) toast('جایزه ویژه هنوز آماده دریافت نیست.');
      else { playTone('reward'); render(); renderSeason(); toast('جایزه ویژه فصل دریافت شد.', 'gold'); }
      break;
    }
    case 'season-claim': {
      const result = claimSeasonReward(state, Number(target.dataset.tier), false);
      if (!result.ok) toast('جایزه این مرحله هنوز آماده دریافت نیست.');
      else { playTone('reward'); render(); renderSeason(); toast('جایزه فصلی دریافت شد.', 'gold'); }
      break;
    }
    case 'preview-audio':
      if (state.settings.silent || state.settings.sfx <= 0) toast('برای شنیدن نمونه، حالت بی‌صدا را خاموش و صدای جلوه‌ها را بیشتر کن.');
      else { playTone('merge'); setTimeout(() => playTone('coin'), 360); setTimeout(() => playTone('chest'), 720); setTimeout(() => playTone('order'), 1320); }
      break;
    case 'restore': toast('خرید درون‌برنامه‌ای هنوز فعال نشده است.'); break;
    case 'terms': renderLegalDocument('terms'); break;
    case 'privacy': renderLegalDocument('privacy'); break;
    case 'support': openModal('پشتیبانی غذامذا', '<div class="legal-document"><p>برای جلوگیری از پاک‌شدن پیشرفت، فعلاً داده‌های برنامه را حذف نکن و پیش از تعویض گوشی از ذخیره بازی نسخه پشتیبان تهیه کن.</p><p>بخش پشتیبانی آنلاین پس از راه‌اندازی سرویس رسمی فعال می‌شود.</p></div>'); break;
    case 'rate': toast('لینک امتیازدهی پس از انتشار در فروشگاه فعال می‌شود.'); break;
    case 'reset': {
      openModal('بازنشانی بازی', '<div class="settings-reset-confirm"><span>⚠️</span><b>همهٔ پیشرفت محلی این دستگاه پاک می‌شود.</b><p>سطح، سکه، الماس، تخته، سفارش‌ها و تنظیمات به حالت شروع برمی‌گردند. این کار قابل بازگشت نیست و اطلاعات آنلاین را حذف نمی‌کند.</p></div>', {
        action: 'reset-confirm',
        footer: '<button class="secondary-btn" data-action="close">انصراف</button><button class="settings-reset-confirm-button" data-action="confirm-reset">بازنشانی و شروع دوباره</button>',
      });
      break;
    }
    case 'confirm-reset': {
      state = createInitialState();
      selectedBoardIndex = null;
      pendingMergeBatch = null;
      saveState();
      closeModal();
      setMainPage('home');
      render();
      toast('غذامذا دوباره آماده شروعه؛ خوش اومدی!');
      setTimeout(() => requestPlayerName(false), 350);
      break;
    }
    default: break;
  }
}

// One delegated router keeps dynamically rendered screens light and consistent.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target?.id === 'player-name-input') {
    event.preventDefault();
    const saveButton = $('#overlay-root [data-action="save-player-name"]');
    if (saveButton) runAction('save-player-name', saveButton);
  }
});

async function saveProfilePhoto(file) {
  if (!file || !/^image\//i.test(file.type || '')) { toast('لطفاً یک عکس معتبر انتخاب کن.', 'error'); return; }
  if (file.size > 12 * 1024 * 1024) { toast('حجم عکس باید کمتر از ۱۲ مگابایت باشد.', 'error'); return; }
  try {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const imageWidth = image.naturalWidth || image.width;
        const imageHeight = image.naturalHeight || image.height;
        const sourceSide = Math.min(imageWidth, imageHeight);
        const sx = Math.max(0, (imageWidth - sourceSide) / 2);
        const sy = Math.max(0, (imageHeight - sourceSide) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = 384; canvas.height = 384;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('canvas unavailable');
        context.drawImage(image, sx, sy, sourceSide, sourceSide, 0, 0, 384, 384);
        let compressed = canvas.toDataURL('image/jpeg', 0.76);
        if (compressed.length > 300_000) compressed = canvas.toDataURL('image/jpeg', 0.62);
        if (compressed.length > 300_000) throw new Error('image too large after compression');
        state.profile.photoData = compressed;
        saveState(); renderHud(); renderProfile();
        toast('عکس پروفایلت ذخیره شد. 🌷', 'gold');
      } catch {
        toast('این عکس آماده‌سازی نشد؛ عکس دیگری را امتحان کن.', 'error');
      } finally { URL.revokeObjectURL(objectUrl); }
    };
    image.onerror = () => { URL.revokeObjectURL(objectUrl); toast('خواندن عکس انتخاب‌شده ممکن نشد.', 'error'); };
    image.src = objectUrl;
  } catch { toast('باز کردن عکس در این دستگاه ممکن نشد.', 'error'); }
}
document.addEventListener('change', (event) => {
  if (event.target?.id === 'profile-photo-input') {
    const file = event.target.files?.[0];
    if (file) saveProfilePhoto(file);
  }
});

document.addEventListener('click', (event) => {
  const actionTarget = event.target.closest('[data-action]');
  if (actionTarget) { event.preventDefault(); ensureAudio(); resumeGameAudio(); if (!state.settings.silent) startMusic(); runAction(actionTarget.dataset.action, actionTarget); return; }
  const cell = event.target.closest('.board-cell');
  if (cell) {
    event.preventDefault();
    if (Date.now() < suppressBoardClickUntil) return;
    handleBoardTap(Number(cell.dataset.index));
  }
});

// Pointer events provide drag-and-drop plus two-finger zoom/pan on touch devices.
function applyBoardTransform() {
  const board = $('#board');
  if (!board) return;
  board.style.transformOrigin = 'center center';
  board.style.transform = `translate3d(${boardPanX}px, ${boardPanY}px, 0) scale(${boardZoom})`;
}
function pointerDistance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function pointerMidpoint(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

document.addEventListener('pointerdown', (event) => {
  ensureAudio(); resumeGameAudio();
  if (!state.settings.silent && state.settings.music > 0) startMusic();
  const cafeObject = event.target.closest?.('.cafe-object');
  if (cafeObject && cafeEditing) {
    const scene = $('#cafe-scene');
    const rect = scene?.getBoundingClientRect?.();
    if (rect?.width > 0 && rect?.height > 0) {
      cafePointerGesture = { pointerId: event.pointerId, id: cafeObject.dataset.cafeId, rect, element: cafeObject, startX: event.clientX, startY: event.clientY, moved: false };
      try { cafeObject.setPointerCapture?.(event.pointerId); } catch { /* Pointer capture is optional in embedded WebViews. */ }
      return;
    }
  }
  const viewport = event.target.closest('.board-viewport');
  if (!viewport) return;
  activeBoardPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const cell = event.target.closest('.board-cell');
  if (activeBoardPointers.size === 1) {
    pointerGesture = cell ? { from: Number(cell.dataset.index), x: event.clientX, y: event.clientY, moved: false, axis: null } : null;
    if (cell && event.pointerType !== 'touch') { try { cell.setPointerCapture(event.pointerId); } catch { /* Optional mouse capture. */ } }
  } else if (activeBoardPointers.size === 2) {
    const points = [...activeBoardPointers.values()];
    pinchGesture = {
      distance: Math.max(1, pointerDistance(points[0], points[1])),
      zoom: boardZoom,
      panX: boardPanX,
      panY: boardPanY,
      midpoint: pointerMidpoint(points[0], points[1]),
    };
    pointerGesture = null;
  }
});
document.addEventListener('pointermove', (event) => {
  if (cafePointerGesture?.pointerId === event.pointerId) {
    const gesture = cafePointerGesture;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (!gesture.moved && Math.hypot(dx, dy) > 6) gesture.moved = true;
    if (gesture.moved) {
      const x = Math.min(92, Math.max(8, ((event.clientX - gesture.rect.left) / gesture.rect.width) * 100));
      const y = Math.min(88, Math.max(30, ((event.clientY - gesture.rect.top) / gesture.rect.height) * 100));
      gesture.element.classList.add('is-dragging');
      gesture.element.style.left = `${x}%`;
      gesture.element.style.top = `${y}%`;
      if (event.cancelable) event.preventDefault();
    }
    return;
  }
  if (activeBoardPointers.has(event.pointerId)) activeBoardPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinchGesture && activeBoardPointers.size >= 2) {
    const points = [...activeBoardPointers.values()].slice(0, 2);
    const mid = pointerMidpoint(points[0], points[1]);
    boardZoom = Math.min(1.55, Math.max(1, pinchGesture.zoom * pointerDistance(points[0], points[1]) / pinchGesture.distance));
    boardPanX = Math.max(-100, Math.min(100, pinchGesture.panX + mid.x - pinchGesture.midpoint.x));
    boardPanY = Math.max(-90, Math.min(90, pinchGesture.panY + mid.y - pinchGesture.midpoint.y));
    applyBoardTransform();
    suppressBoardClickUntil = Date.now() + 450;
    return;
  }
  if (!pointerGesture) return;
  const dx = event.clientX - pointerGesture.x;
  const dy = event.clientY - pointerGesture.y;
  if (Math.hypot(dx, dy) > 9) {
    pointerGesture.moved = true;
    if (pointerGesture.axis === null) pointerGesture.axis = Math.abs(dy) > Math.abs(dx) * 1.15 ? 'y' : 'x';
    if (pointerGesture.axis === 'y') {
      pointerGesture = null;
      suppressBoardClickUntil = Date.now() + 450;
    }
  }
});
document.addEventListener('pointerup', (event) => {
  if (cafePointerGesture?.pointerId === event.pointerId) {
    const gesture = cafePointerGesture;
    cafePointerGesture = null;
    if (gesture.moved) {
      const x = ((event.clientX - gesture.rect.left) / gesture.rect.width) * 100;
      const y = ((event.clientY - gesture.rect.top) / gesture.rect.height) * 100;
      const result = moveCafeItem(state, gesture.id, x, y);
      cafeSuppressClickUntil = Date.now() + 500;
      if (result.ok) {
        saveState(); renderHud(); renderCafePage();
        toast('جای وسیله ذخیره شد.', 'gold');
      } else {
        renderCafePage();
        toast(result.reason === 'occupied' ? 'این جایگاه با وسیلهٔ دیگری تداخل دارد؛ یک محل خالی انتخاب کن.' : 'امکان جابه‌جایی این وسیله وجود ندارد.');
      }
      if (event.cancelable) event.preventDefault();
    }
    return;
  }
  activeBoardPointers.delete(event.pointerId);
  if (pinchGesture) {
    if (activeBoardPointers.size < 2) pinchGesture = null;
    pointerGesture = null;
    suppressBoardClickUntil = Date.now() + 450;
    return;
  }
  if (!pointerGesture) return;
  const gesture = pointerGesture;
  pointerGesture = null;
  const targetCell = document.elementFromPoint(event.clientX, event.clientY)?.closest('.board-cell');
  suppressBoardClickUntil = Date.now() + 350;
  if (gesture.moved && gesture.axis === 'x' && targetCell) handleBoardDrop(gesture.from, Number(targetCell.dataset.index));
  else if (!gesture.moved) handleBoardTap(gesture.from);
});
document.addEventListener('pointercancel', () => {
  if (cafePointerGesture) { cafePointerGesture = null; renderCafePage(); }
  pointerGesture = null;
  pinchGesture = null;
  activeBoardPointers.clear();
  suppressBoardClickUntil = Date.now() + 450;
});

document.addEventListener('input', (event) => {
  if (event.target?.id === 'merge-target-search') { mergeAssistantQuery = event.target.value || ''; renderMergeAssistant(); return; }
  const setting = event.target.dataset.setting;
  if (!setting) return;
  state.settings[setting] = event.target.type === 'checkbox' ? event.target.checked : Number(event.target.value);
  const output = document.querySelector(`[data-setting-output="${setting}"]`);
  if (output && event.target.type === 'range') output.textContent = `${formatFa(state.settings[setting])}٪`;
  if (setting === 'silent') { state.settings.silentModeSet = true; if (state.settings.silent) stopMusic(); else startMusic(); }
  if (setting === 'music') { if (state.settings.music <= 0) stopMusic(); else startMusic(); }
  saveState();
});
document.addEventListener('change', (event) => {
  if (event.target?.id === 'merge-target-select') { if (event.target.value) mergeAssistantTargetId = event.target.value; renderMergeAssistant(); return; }
  const setting = event.target.dataset.setting;
  if (!setting) return;
  state.settings[setting] = event.target.type === 'checkbox' ? event.target.checked : Number(event.target.value);
  if (setting === 'silent') { state.settings.silentModeSet = true; if (state.settings.silent) { stopMusic(); } else { resumeGameAudio(); startMusic(); } }
  if (setting === 'notifications' && state.settings.notifications) {
    const supported = typeof window.VillaShahrAndroid?.requestNotifications === 'function'
      && typeof window.VillaShahrAndroid?.scheduleNotification === 'function';
    if (!supported) { state.settings.notifications = false; event.target.checked = false; toast('اعلان‌ها در این نسخه از دستگاه پشتیبانی نمی‌شوند.'); }
    else {
      const granted = window.VillaShahrAndroid.requestNotifications();
      if (granted === false) { state.settings.notifications = false; event.target.checked = false; toast('اجازهٔ اعلان‌ها فعال نشد.'); }
    }
  } else if (setting === 'notifications') { window.VillaShahrAndroid?.cancelNotification?.(); }
  if (setting === 'music') { if (state.settings.music <= 0) stopMusic(); else startMusic(); }
  saveState();
});


function scheduleReturnNotification() {
  if (!state.settings.notifications || !window.VillaShahrAndroid?.scheduleNotification) return;
  const now = Date.now();
  const readyTimes = Object.values(state.generators || {}).filter(g => (g.stored || 0) < (g.maxStored || 4) && g.readyAt > now).map(g => g.readyAt);
  const nextReady = readyTimes.length ? Math.min(...readyTimes) : 0;
  const delay = nextReady ? Math.max(15 * 60 * 1000, nextReady - now + 60 * 1000) : 2 * 60 * 60 * 1000;
  window.VillaShahrAndroid.scheduleNotification('غذامذا منتظرته 🌷', nextReady ? 'ایستگاه‌هات به‌زودی محصول تازه آماده می‌کنن. بیا ترکیبشون کنیم!' : 'یه سر به غذامذا بزن؛ سفارش‌ها و هدیه‌های تازه منتظرته.', Math.min(delay, 12 * 60 * 60 * 1000));
}
function tick() {
  const now = Date.now();
  const staminaGain = syncStamina(state, now);
  const generated = syncGeneratorProduction(state, now);
  renderHud();
  updateHomeDailyCountdown();
  renderGenerators();
  // The selected main theme loops continuously; no region-based track switching.
  if (staminaGain || generated.some((x) => x.count > 0)) saveState();
}
function handleBack() {
  if (currentModal === 'player-name' && !playerName()) return;
  if (currentModal) closeModal();
  else if (currentMainPage === 'cafe') { cafeEditing = false; cafePanel = 'none'; setMainPage('home'); }
  else if (selectedBoardIndex !== null) { selectedBoardIndex = null; renderBoard(); }
}
window.addEventListener('keydown', (event) => {
  const target = event.target;
  const isEditingText = target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '');
  if (event.key === 'Escape') { event.preventDefault(); handleBack(); }
  else if (event.key === 'Backspace' && !isEditingText) { event.preventDefault(); handleBack(); }
});
window.addEventListener('gameback', handleBack);
window.__ghazamazaCanHandleBack = () => Boolean(currentModal) || selectedBoardIndex !== null || currentMainPage === 'cafe';
window.addEventListener('beforeunload', saveState);
window.__ghazamazaScheduleNotification = scheduleReturnNotification;
window.addEventListener('pagehide', pauseGameAudio);
window.addEventListener('pageshow', resumeGameAudio);
window.addEventListener('focus', () => { if (!document.hidden) resumeGameAudio(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saveState(); scheduleReturnNotification(); pauseGameAudio(); }
  else { syncGeneratorProduction(state); syncStamina(state); render(); resumeGameAudio(); }
});
window.addEventListener('offline', () => toast('اتصال اینترنت قطع شد؛ بازی آفلاین همچنان قابل اجراست.'));
window.addEventListener('online', () => { toast('اتصال اینترنت برقرار شد.'); queueOnlineSync(); });

applyTheme();
render();
updateHomeDailyCountdown();
setMainPage('home');
queueOnlineSync();

const SPLASH_TIPS = [
  'برای ساختن هر محصول، دو محصول کاملاً یکسان و هم‌سطح رو با هم ادغام کن.',
  'دو دونه قهوه آسیاب‌شده رو ترکیب کن تا به مرحله بعدی نوشیدنی قهوه‌ای برسی.',
  'قهوه تازه و شیر سرد، پایه خیلی از نوشیدنی‌های محبوب کافه‌ان.',
  'برای یک چلوکباب خوش‌سرو، کباب داغ رو کنار برنج زعفرونی و دورچین آماده کن.',
  'سبزی قورمه‌سبزی باید خوب پاک و خرد بشه؛ مرحله‌ها رو به‌ترتیب جلو ببر.',
  'چیزکیک و کیک شکلاتی رو برای سفارش‌های عصرونه و قرارهای دوستانه نگه دار.',
  'شیک خوشمزه با شیر سرد، بستنی و طعم‌دهنده درست می‌شه؛ عجله نکن تا کاملش کنی.',
  'هر ایستگاه تا چهار محصول آماده نگه می‌داره؛ دریافت به‌موقع، تخته‌ات رو خالی‌تر نگه می‌داره.',
  'اگه تخته شلوغ شد، مواد لازم رو به انبار منتقل کن و فقط محصول‌های موردنیاز رو نگه دار.',
  'مشتری‌های چندمحصولی پاداش بیشتری می‌دن؛ سفارش رو از روی فهرست مواد مرحله‌به‌مرحله بخون.',
  'قیمت پایه یک محصول با ارزش محصول نهایی فرق داره؛ درآمد اصلی از تحویل سفارش کامل به دست میاد.',
  'هر سفارش تحویل‌شده، غذامذا رو به راه‌اندازی بخش بعدی مثل قنادی یا آشپزخونه نزدیک‌تر می‌کنه.',
];
function setSplashProgress(value) {
  const progress = Math.max(0, Math.min(100, Math.round(value)));
  const bar = $('#splash-progress-bar');
  const label = $('#splash-progress-value');
  if (bar) bar.style.width = `${progress}%`;
  $('#splash-progress')?.setAttribute('aria-valuenow', String(progress));
  if (label) label.textContent = `${formatFa(progress)}٪`;
}
function finishBootSequence() {
  setSplashProgress(100);
  const splashScreen = $('#splash-screen');
  setTimeout(() => {
    splashScreen?.classList.add('hide');
    setTimeout(() => splashScreen?.remove(), 420);
    if (!playerName()) requestPlayerName(false);
    else if (!state.profile?.handle) requestPlayerHandle(false);
    else if (!state.tutorial.completed && !state.tutorial.paused) startTutorial(false);
    startMusic();
  }, 220);
}
function bootGame() {
  const versionNode = $('#splash-version');
  if (versionNode) versionNode.textContent = `نسخهٔ ${formatFa(APP_VERSION)}`;
  const tip = SPLASH_TIPS[Math.floor(Math.random() * SPLASH_TIPS.length)];
  const tipNode = $('#splash-tip');
  if (tipNode) tipNode.textContent = `نکته امروز: ${tip}`;
  setSplashProgress(12); // JavaScript and the saved game state are already initialized.
  const imageReady = new Promise((resolve) => {
    if (typeof Image === 'undefined') return resolve();
    const image = new Image();
    image.onload = image.onerror = () => { setSplashProgress(48); resolve(); };
    image.src = $('#splash-screen .splash-art')?.getAttribute('src') || 'assets/regions/iranian-cafe-home.webp';
    if (image.complete) { setSplashProgress(48); resolve(); }
  });
  const audioReady = new Promise((resolve) => {
    if (typeof Audio === 'undefined') return resolve();
    let settled = false;
    const done = () => { if (settled) return; settled = true; setSplashProgress(82); resolve(); };
    try {
      const probe = new Audio('assets/audio/music/dream-town-theme.ogg');
      probe.preload = 'metadata';
      probe.addEventListener('loadedmetadata', done, { once: true });
      probe.addEventListener('canplay', done, { once: true });
      probe.addEventListener('error', done, { once: true });
      probe.load();
      setTimeout(done, 1_800);
    } catch { done(); }
  });
  Promise.all([imageReady, audioReady]).then(() => {
    // DOM-only test environments may not implement the browser animation API.
    if (typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => requestAnimationFrame(finishBootSequence));
  });
}
bootGame();
timerHandle = setInterval(tick, 1000);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Offline cache unavailable:', error)));
}
