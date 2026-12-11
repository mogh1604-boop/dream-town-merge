import {
  COLS, CHAINS, REGIONS, NPCS, createInitialState, normalizeState, itemInfo, itemMarketValue, countItems,
  mergeAt, spawnFromGenerator, speedUpGenerator, syncGeneratorProduction, syncStamina,
  collectAllGenerators, fulfillOrder, canFulfillOrder, moveToWarehouse, returnFromWarehouse,
  openChest, claimDailyReward, buyWithCurrency, purchaseBaseItem, upgradeBoard,
  claimAchievement, sortBoard, xpToNext, boardSpace, formatFa, formatDuration, baseItemPrice,
  purchaseCosmetic, getSeasonProgress, claimSeasonReward, getSeasonalEvent, claimEventReward,
} from './game.mjs';

const SAVE_KEY = 'dreamtown-merge-save-v2';
const LEGACY_SAVE_KEY = 'dreamtown-merge-save-v1';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let state = loadState();
let currentModal = null;
let shopTab = 'gems';
let warehouseSort = 'category';
let selectedBoardIndex = null;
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
  const body = `<div class="name-entry">
    <img src="assets/npcs/narges-happy.webp" alt="نرگس">
    <h3>${editing ? 'اسمت رو عوض کنیم؟' : 'سلام! من نرگسم 🌷'}</h3>
    <p>${editing ? 'اسم تازه‌ات رو بنویس تا از این به بعد با همون صدات کنم.' : 'قراره با هم یه شهرک قشنگ بسازیم. اول بگو دوست داری چی صدات کنم؟'}</p>
    <input id="player-name-input" class="player-name-input" type="text" maxlength="18" autocomplete="given-name" placeholder="مثلاً محمد" value="${escapeHtml(current)}" aria-label="اسم بازیکن">
    <small>اسمت فقط روی همین دستگاه ذخیره می‌شه.</small>
  </div>`;
  openModal(editing ? 'نام بازیکن' : 'آشنایی با هم', body, {
    action: 'player-name',
    hideClose: !editing,
    lock: !editing,
    footer: `<button class="primary-btn full-btn" data-action="save-player-name">${editing ? 'ذخیره اسم' : 'بزن بریم!'}</button>`,
  });
  const input = $('#player-name-input');
  input?.focus?.();
}
const TUTORIAL_STEPS = [
  { target: '.topbar', title: 'سطح و دارایی‌های شهرک', text: 'سلام {name} جان! من نرگسم و قدم‌به‌قدم کنارت هستم. این نوار همیشه بالای صفحه می‌مونه؛ سطح، پول و الماس‌هات رو همین‌جا می‌بینی.', hint: 'با اسکرول صفحه هم این نوار در دسترس می‌ماند.' },
  { target: '#board', title: 'تخته ادغام؛ محل ساخت آیتم‌های تازه', text: 'دو آیتم هم‌نام و هم‌سطح را روی هم بکش تا به سطح بالاتر تبدیل شوند. اگر کشیدن سخت بود، یک آیتم را لمس کن و سپس همتای آن را انتخاب کن. با لمس هر آیتم، نامش را می‌بینی. ادغام دستی رایگان است و توان کمکی مصرف نمی‌کند.', hint: 'دو آیتم یکسان را پیدا کن و با هم ترکیب کن.' },
  { target: '#generators', title: 'کارگاه‌ها برایت آیتم می‌سازند', text: 'کارگاه نجاری، مزرعه گندم، گلخانه، کارگاه سنگ‌تراشی و در سطح‌های بالاتر آشپزخانه محلی و کارگاه هنردستی در گذر زمان محصول تولید می‌کنند. وقتی آماده شدند، روی دریافت بزن تا آیتم وارد تخته شود.', hint: 'تولید خودکار است؛ دریافت محصول با توست.' },
  { target: '.nav-item[data-action="orders"]', title: 'سفارش‌ها؛ هدف اصلی تو', text: 'مشتری‌ها آیتم مشخصی می‌خواهند. روی سفارش‌ها بزن، مواد لازم را ببین، آن‌ها را با ادغام و تولید بساز و وقتی همه آماده شد سفارش را تحویل بده تا پول و تجربه بگیری.', hint: 'هر سفارش، یک هدف روشن برای ادغام‌هایت می‌دهد.' },
  { target: '.nav-item[data-action="warehouse"]', title: 'انبار برای خلوت‌کردن تخته', text: 'اگر خانه‌های تخته کم شد، آیتم‌های اضافی را به انبار بفرست. هر زمان لازم داشتی می‌توانی آن‌ها را به تخته برگردانی.', hint: 'خانه خالی یعنی فرصت بیشتر برای ادغام.' },
  { target: '.nav-item[data-action="regions"]', title: 'مناطق؛ دلیل ساختن شهرک', text: 'با تکمیل هدف‌های بازسازی، بخش‌های تازه‌ای از شهرک را آباد می‌کنی. پنل بازسازی در صفحه اصلی هم نشان می‌دهد برای قدم بعدی چه چیزی لازم داری.', hint: 'سفارش‌ها و ادغام‌ها به بازسازی شهر کمک می‌کنند.' },
  { target: '.stamina-count', title: 'توان کمکی؛ ابزارهای یک‌لمسی', text: 'توان کمکی برای مرتب‌سازی تخته و جمع‌آوری یک‌جای محصولات کارگاه‌ها مصرف می‌شود؛ هر بار یک واحد. حداکثر ۵ واحد داری و هر ۵ دقیقه، یک واحد به‌طور خودکار برمی‌گردد. ادغام دستی و دریافت تکی محصول به توان نیاز ندارند. مقدار باقی‌مانده را بالای بخش کارگاه‌ها می‌بینی.', hint: 'توان کمکی محدود است؛ آن را برای زمانی نگه دار که واقعاً لازم داری.' },
  { target: '.nav-item[data-action="shop"]', title: 'فروشگاه و ابزارهای کمکی', text: 'از فروشگاه می‌تونی امکانات و زینت‌های شهرکت رو ببینی. توی مغازه کوچیک هم آیتم‌های پایه رو با تومان می‌خری. قیمت و موجودی همیشه قبل از خرید مشخصه.', hint: 'قبل از خرج‌کردن، قیمت و کاربرد را بررسی کن.' },
  { target: '.encyclopedia-tool', title: 'دانشنامه آیتم‌ها و دستور ساخت', text: 'در دانشنامه می‌بینی هر زنجیره از چه آیتم‌هایی ساخته می‌شود، دو آیتم هم‌سطح چطور به مرحله بعد می‌رسند و کدام محصولات را هنوز کشف نکرده‌ای.', hint: 'هر بار محصول تازه‌ای بسازی، اینجا ثبت می‌شود.' },
  { target: '.settings-btn', title: 'هدیه‌ها، صندوقچه‌ها و تنظیمات', text: 'هدیه روزانه، صندوقچه‌ها، دستاوردها و گذر فصل جایزه‌های جانبی دارند. از تنظیمات هم می‌توانی حالت تاریک، صدا و اجرای دوباره آموزش را مدیریت کنی. حالا آماده‌ای شهرک را بسازی!', hint: 'هر وقت خواستی، آموزش را دوباره ببین.' },
];
function applyTheme() { if (document.documentElement) document.documentElement.dataset.theme = state.settings.theme === 'dark' ? 'dark' : 'light'; }
function clearTutorialHighlight() { if (tutorialTarget) tutorialTarget.classList.remove('tutorial-focus'); tutorialTarget = null; }
function renderTutorialStep() {
  state.tutorial.paused = false;
  const step = TUTORIAL_STEPS[state.tutorial.step];
  clearTutorialHighlight();
  if (!step) { state.tutorial.completed = true; state.tutorial.step = 0; saveState(); closeModal(); toast('آفرین! حالا می‌توانی شهرک را خودت بسازی.'); return; }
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
  const body = `<div class="coach-card"><div class="coach-avatar"><img src="assets/npcs/narges-happy.webp" alt="نرگس، راهنمای شهرک"></div><div class="coach-copy"><span class="coach-kicker">راهنمای قدم‌به‌قدم · ${progress}</span><h3>${step.title}</h3><p>${personalize(step.text)}</p><small>${personalize(step.hint)}</small></div></div><div class="coach-progress"><i style="width:${((state.tutorial.step + 1) / TUTORIAL_STEPS.length) * 100}%"></i></div>`;
  openModal('آموزش شهرک', body, { action: 'tutorial', footer: `<button class="secondary-btn" data-action="tutorial-pause">بستن آموزش و ورود به بازی</button><button class="primary-btn" data-action="tutorial-next">${state.tutorial.step === TUTORIAL_STEPS.length - 1 ? 'پایان آموزش' : 'مرحله بعد'}</button>` });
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
  $$('.nav-item').forEach((el) => el.classList.toggle('active', el.dataset.action === action));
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
window.__dreamtownPauseAudio = pauseGameAudio;
window.__dreamtownResumeAudio = resumeGameAudio;
function itemAsset(chain, level) { return `assets/items/${chain}_${level}.svg`; }
const NPC_ASSETS = { 'نرگس خانم': 'narges', 'آرمان': 'arman', 'عمو رحیم': 'rahim', 'رها': 'raha', 'خانم مهتاب': 'mahtab', 'استاد بهرام': 'bahram' };
function npcPortrait(npc, mood = 'neutral') {
  const key = NPC_ASSETS[npc?.name] || 'narges';
  return `assets/npcs/${key}-${mood}.webp`;
}
function shopArt(name) { return `assets/shop/${name}.svg`; }
function itemPicture(item, className = 'item-art') {
  const info = itemInfo(item);
  if (['decor', 'kitchen', 'craft'].includes(item.chain)) return `<span class="${className} item-svg-art" role="img" aria-label="${info?.name || 'آیتم'}"><img src="${itemAsset(item.chain, item.level)}" alt="" loading="lazy"></span>`;
  const atlasRows = { wood: 0, farm: 1, nature: 3 };
  const row = atlasRows[item.chain];
  const col = Math.max(0, Math.min(5, item.level - 1));
  if (row === undefined) return `<span class="${className} item-emoji-art" role="img" aria-label="${info?.name || 'آیتم'}">${info?.emoji || '✨'}</span>`;
  return `<span class="${className} item-atlas" role="img" aria-label="${info?.name || 'آیتم'}" style="background-position:${col * 20}% ${row * (100 / 3)}%"></span>`;
}
function animateCoinFlight(source) {
  if (!source || typeof document.createElement !== 'function' || !document.body) return;
  const target = document.querySelector('.wallet-chip.coin');
  if (!target || typeof source.getBoundingClientRect !== 'function') return;
  const from = source.getBoundingClientRect(), to = target.getBoundingClientRect();
  const coin = document.createElement('span'); coin.className = 'reward-coin-flight'; coin.textContent = '💵';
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
function compactTomanText(value) {
  return String(value).replace(/([۰-۹0-9٬,٫/]+)\s*تومان/g, (match, raw) => {
    const normalized = raw.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,]/g, '').replace('/', '.').replace('٫','.');
    const amount = Number(normalized);
    return Number.isFinite(amount)
      ? `<span class="money-phrase" dir="rtl">${formatCashHud(amount)}&nbsp;تومان</span>`
      : match;
  });
}

function moneyPhrase(value, icon = '') {
  return `<span class="money-phrase" dir="rtl">${icon ? `${icon} ` : ''}${formatCashHud(value)}&nbsp;تومان</span>`;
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
  $('#stamina-count').innerHTML = `توان کمکی ${formatFa(state.stamina.value)}/${formatFa(state.stamina.max)} <span class=\"helper-info\" aria-hidden=\"true\">!</span>`;
  $('#order-dot')?.classList.toggle('show', state.orders.some((o) => canFulfillOrder(state, o)));
}
function currentRegion() { return REGIONS[Math.min(state.regionIndex, REGIONS.length - 1)]; }
function renderTown() {
  const region = currentRegion();
  const banner = $('.town-banner');
  banner.className = `town-banner region-${region.palette} cosmetic-${state.cosmetics.active || 'default'}`;
  $('#region-caption').textContent = state.allRegionsCompleted && state.renovationCycle > 0 ? `دوره بازسازی ${formatFa(state.renovationCycle)}؛ قصر رویایی را دوباره زیباتر کن.` : region.story;
  const greeting = $('#welcome-greeting');
  if (greeting) greeting.textContent = playerName() ? `سلام ${playerName()} جان، خوش اومدی!` : 'به ویلاشهر خوش اومدی';
  $('#region-progress-label').textContent = state.allRegionsCompleted && state.renovationCycle > 0 ? 'بازسازی دوباره قصر رویایی' : 'بازسازی ' + region.name;
  const progress = Math.min(100, state.regionProgress / region.goal * 100);
  $('#region-progress-bar').style.width = `${progress}%`;
  $('#region-progress-count').textContent = `${formatFa(state.regionProgress)} از ${formatFa(region.goal)}`;
  const sceneMap = { bazaar: '🏮', garden: '⛲', mountain: '🏡', desert: '🌴', coast: '⛵', palace: '🏰' };
  $('#region-scene-emoji').textContent = sceneMap[region.id] || region.emoji;
  startMusic();
  const statues = Object.entries(state.collections || {}).filter(([, done]) => done).map(([chain]) => `<span title="یادگاری ${CHAINS[chain].name}">${CHAINS[chain].icon}</span>`).join('');
  $('#collection-display').innerHTML = statues;
  const event = getSeasonalEvent();
  const eventButton = $('#event-mini');
  if (eventButton) {
    eventButton.hidden = !event;
    if (event) eventButton.textContent = `${event.emoji} ${event.name}`;
  }
}
function renderRegionBuild() {
  const region = currentRegion();
  const panel = $('#region-build-panel');
  if (!panel) return;
  const built = Math.min(state.regionProgress, region.builds.length);
  const items = region.builds.map((name, index) => `<div class="build-step ${index < built ? 'done' : index === built ? 'current' : ''}"><span>${index < built ? '✓' : formatFa(index + 1)}</span><b>${name}</b><small>${index < built ? 'ساخته شد' : index === built ? 'هدف بعدی' : 'در انتظار'}</small></div>`).join('');
  const stage = Math.min(4, Math.floor((built / region.goal) * 4));
  const building = `<div class="build-visual stage-${stage}" aria-label="نمای پیشرفت آبادانی ویلاشهر"><img src="assets/regions/villashahr-build.webp" alt="نمای رنگارنگ محله در حال آبادانی"><div class="build-visual-shade"></div><span class="build-stage-pill">${stage===4?'محله آباد شد ✓':stage===0?'شروع آبادانی':`مرحله ${formatFa(stage)} از ۴`}</span><div class="build-visual-sparkles" aria-hidden="true">✦ ✧ ✦</div></div>`
  panel.innerHTML = `<div class="section-heading"><div><span class="eyebrow">آبادانی شهر</span><h3>ساخت‌وسازهای ${region.name}</h3></div><span class="build-count">${formatFa(built)} / ${formatFa(region.goal)}</span></div>${building}<div class="build-steps">${items}</div>`;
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
  selectedActions.innerHTML = selectedBoardIndex !== null && state.board[selectedBoardIndex] ? `<button data-action="move-to-warehouse" data-index="${selectedBoardIndex}">📦 انتقال آیتم انتخاب‌شده به انبار</button>` : '';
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
    return `<div class="generator-card ${ready && !full ? 'ready' : ''}">
      <span class="generator-emoji">${itemPicture({chain, level:1}, 'generator-art')}</span><b>${generator.label}</b>
      <small>${ready ? `${formatFa(stored)} آیتم آماده` : formatDuration(remaining)}</small>
      <div class="generator-stock"><i style="width:${stored / (generator.maxStored || 4) * 100}%"></i></div>
      <button data-action="spawn" data-chain="${chain}" ${!ready || full ? 'disabled' : ''}>${ready ? 'دریافت آیتم' : 'در حال تولید'}</button>
      ${!ready ? `<div class="speed-actions"><button data-action="speed-generator" data-chain="${chain}" data-currency="coins">💵 ${formatCashHud(speedCoin)}</button><button data-action="speed-generator" data-chain="${chain}" data-currency="gems">💎 ${formatFa(speedGem)}</button></div>` : ''}
      <small class="generator-chain">${info.name} · ذخیره ${formatFa(stored)}/${formatFa(generator.maxStored || 4)}</small>
    </div>`;
  }).join('');
}
function render() {
  renderHud(); renderTown(); renderBoard(); renderGenerators(); renderRegionBuild(); saveState();
}
function openModal(title, body, options = {}) {
  currentModal = options.action || 'modal';
  const root = $('#overlay-root');
  root.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
    <header class="modal-head"><div><h2>${escapeHtml(title)}</h2></div>
      <div class="modal-head-tools"><div class="modal-wallet"><span>${moneyPhrase(state.coins, "💵")}</span><span>💎 ${formatFa(state.gems)}</span></div>
      ${options.hideClose ? '' : '<button class="close-btn" data-action="close" aria-label="بستن" type="button">×</button>'}</div>
    </header>
    <div class="modal-body">${body}</div>
    ${options.footer ? `<footer class="modal-foot">${options.footer}</footer>` : ''}
  </section>`;
  $('#overlay-root').onclick = (event) => { if (event.target === root && currentModal !== 'tutorial' && !options.lock) closeModal(); };
  if (options.action === 'tutorial') root.dataset.tutorialOpen = 'true'; else delete root.dataset.tutorialOpen;
}
function closeModal() {
  const wasTutorial = currentModal === 'tutorial';
  $('#overlay-root').innerHTML = '';
  delete $('#overlay-root').dataset.tutorialOpen;
  currentModal = null;
  if (wasTutorial && !state.tutorial.completed) { state.tutorial.paused = true; saveState(); }
  activeNav('home');
  if (selectedBoardIndex !== null) renderBoard();
}

function recipeHint(chain, level) {
  const chainData = CHAINS[chain];
  if (!chainData) return 'از کارگاه مربوطه دریافت کن.';
  if (level <= 1) return `از کارگاه «${chainData.name}» دریافتش کن؛ نیازی به ترکیب نداره.`;
  const previous = chainData.items[level - 2]?.[1] || 'آیتم سطح قبلی';
  const current = chainData.items[level - 1]?.[1] || 'آیتم درخواستی';
  return `۲ عدد «${previous}» رو با هم ترکیب کن تا «${current}» ساخته بشه.`;
}
function renderOrders() {
  const cards = state.orders.map((order) => {
    const req = order.requires.map((r) => {
      const info = itemInfo({ chain: r.chain, level: r.level });
      const count = state.board.filter((x) => x?.chain === r.chain && x.level === r.level).length + state.inventory.filter((x) => x?.chain === r.chain && x.level === r.level).length;
      return `<em class="order-requirement-item">${info.emoji} ${info.name} × ${formatFa(r.qty)} <small>(${formatFa(count)}/${formatFa(r.qty)})</small><small class="recipe-hint">روش ساخت: ${recipeHint(r.chain, r.level)}</small></em>`;
    }).join('');
    const ready = canFulfillOrder(state, order);
    const partlyReady = order.requires.some((req) => countItems(state, req.chain, req.level) > 0);
    const mood = ready ? 'happy' : partlyReady ? 'surprised' : 'neutral';
    return `<article class="order-card"><div class="npc-face"><img src="${npcPortrait(order.npc, mood)}" alt="${order.npc.name}"></div><div class="order-copy"><b>${order.npc.name}</b><p>${personalize(order.npc.line)}</p><div class="requirement">${req}</div><div class="order-reward"><span>${moneyPhrase(order.reward.coins, "💵")}</span><span>✦ ${formatFa(order.reward.xp)} XP</span>${order.reward.gems ? `<span>💎 ${formatFa(order.reward.gems)}</span>` : ''}${order.reward.keys?.bronze ? `<span>🗝️ ${formatFa(order.reward.keys.bronze)}</span>` : ''}</div></div><button class="order-deliver" data-action="deliver" data-id="${order.id}" ${ready ? '' : 'disabled'}>${ready ? 'تحویل' : 'آماده نیست'}</button></article>`;
  }).join('');
  const body = `<p class="shop-note" style="margin-top:0">همسایه‌های شهرک سفارش‌هایی دارند. آیتم‌های لازم را از کارگاه‌ها بگیر، ادغام کن و برای دریافت تومان، تجربه و گاهی کلید تحویل بده.</p><div class="order-list">${cards || '<div class="empty-state">فعلاً سفارشی وجود ندارد.</div>'}</div>`;
  openModal('تابلوی سفارش‌ها', body, { action: 'orders' }); activeNav('orders');
}

function renderMission() {
  const order = state.orders.find((candidate) => !canFulfillOrder(state, candidate)) || state.orders[0];
  let body = '';
  if (order) {
    const rows = order.requires.map((req) => {
      const info = itemInfo({ chain: req.chain, level: req.level });
      const have = countItems(state, req.chain, req.level);
      const done = have >= req.qty;
      return `<div class="mission-requirement ${done ? 'done' : ''}"><span>${info.emoji} ${info.name}<small class="recipe-hint">${recipeHint(req.chain, req.level)}</small></span><b>${formatFa(Math.min(have, req.qty))} از ${formatFa(req.qty)}</b></div>`;
    }).join('');
    const ready = canFulfillOrder(state, order);
    body = `<div class="mission-hero"><span>🎯 مأموریت جاری</span><h3>سفارش ${order.npc.name} را آماده کن</h3><p>${personalize(order.npc.line)}</p></div><div class="mission-steps"><b>برای پیشرفت:</b><p>راهنمای ساخت هر آیتم زیر همان سفارش نوشته شده؛ از کارگاه شروع کن و دو آیتم هم‌سطح را با هم ترکیب کن تا به محصول خواسته‌شده برسی.</p>${rows}</div><div class="mission-tip">${ready ? 'همه آیتم‌ها آماده‌اند؛ به سفارش‌ها برو و آن را تحویل بده.' : 'لازم نیست همه‌چیز را یک‌باره بسازی؛ با ادغام‌های کوچک شروع کن و پیشرفت را اینجا دنبال کن.'}</div><button class="primary-btn full-btn" data-action="orders">رفتن به سفارش‌ها</button>`;
  } else {
    body = `<div class="mission-hero"><span>🌿 شهرک در انتظار توست</span><h3>به آبادانی منطقه بعدی ادامه بده</h3><p>آیتم بساز، سفارش‌ها را تحویل بده و پیشرفت بازسازی را در صفحه اصلی دنبال کن.</p></div><button class="primary-btn full-btn" data-action="home">بازگشت به شهرک</button>`;
  }
  openModal('ماموریت من', body, { action: 'mission' });
}

function shopTabs(tab) {
  const tabs = [['welcome','پیشنهاد شروع'],['gems','الماس'],['coins','اسکناس'],['keys','کلیدها'],['pass','پاس فصلی'],['decor','زینت‌آلات']];
  return `<div class="tab-row store-tabs">${tabs.map(([id,label]) => `<button class="tab-btn ${tab === id ? 'active' : ''}" data-action="shop-tab" data-tab="${id}">${label}</button>`).join('')}</div>`;
}
function paymentCard(asset, title, description, amount, pack, badge = '', available = true) {
  const claimed = pack === 'starter' && state.testShop?.starter;
  const disabled = claimed || !available;
  const buttonLabel = claimed ? 'دریافت شده' : 'به‌زودی';
  return `<article class="shop-card paid-product ${badge ? 'featured-product' : ''}"><div class="shop-art"><img src="${shopArt(asset)}" alt=""></div>${badge ? `<span class="product-ribbon">${badge}</span>` : ''}<b>${title}</b><small>${description}</small><div class="price">${compactTomanText(amount)}</div><button type="button" disabled>${buttonLabel}</button></article>`;
}
function renderShop(tab = shopTab) {
  shopTab = tab;
  let cards = '';
  let note = '';
  if (tab === 'welcome') {
    const age = Date.now() - state.createdAt;
    const eligible = age <= 48 * 60 * 60 * 1000 && !state.testShop?.starter;
    cards = paymentCard('chest','پیشنهاد آغاز شهرک','بسته یک‌بارمصرف برای شروع راحت‌تر؛ شامل اسکناس، الماس و کلید شیشه‌ای.', '۳۰۰٬۰۰۰ تومان · ۴۰ الماس · ۲ کلید شیشه‌ای · قیمت پیشنهادی ۱۹٬۰۰۰ تومان', 'starter', 'پیشنهاد ویژه شروع', eligible);
    note = '';
  } else if (tab === 'gems') {
    const packs = [
      ['کیسه الماس','۸۰ الماس · قیمت ۱۹٬۰۰۰ تومان','gem-0',''],['صندوق الماس','۲۲۰ الماس · ۴٪ تخفیف · قیمت ۵۰٬۰۰۰ تومان','gem-1',''],['گنجینه الماس','۵۰۰ الماس · ۱۶٪ تخفیف · قیمت ۱۰۰٬۰۰۰ تومان','gem-2','پرفروش‌ترین'],
      ['خزانه الماس','۱٬۱۰۰ الماس · ۲۳٪ تخفیف · قیمت ۲۰۰٬۰۰۰ تومان','gem-3',''],['گنجینه بزرگ','۲٬۸۰۰ الماس · ۲۵٪ تخفیف · قیمت ۵۰۰٬۰۰۰ تومان','gem-4','بهترین ارزش'],['گنجینه افسانه‌ای','۶٬۰۰۰ الماس · ۳۰٪ تخفیف · قیمت ۱٬۰۰۰٬۰۰۰ تومان','gem-5','']
    ];
    cards = packs.map(([title,amount,sku,badge],i) => paymentCard('gem',title,`بسته ${['پایه','اقتصادی','میانی','پیشرفته','بزرگ','افسانه‌ای'][i]} الماس برای تسریع پیشرفت.`,amount,sku,badge)).join('');
    note = 'قیمت‌ها پیشنهادی‌اند و تا زمان اتصال درگاه پرداخت، خرید واقعی انجام نمی‌شود.';
  } else if (tab === 'coins') {
    const packs = [
      ['کیسه اسکناس','۱٬۰۰۰٬۰۰۰ تومان · قیمت ۱۹٬۰۰۰ تومان','coin-0',''],['بسته اقتصادی','۲٬۵۰۰٬۰۰۰ تومان · ۵٪ تخفیف · قیمت ۴۵٬۰۰۰ تومان','coin-1',''],['صندوق اسکناس','۶٬۰۰۰٬۰۰۰ تومان · ۱۴٪ تخفیف · قیمت ۱۰۰٬۰۰۰ تومان','coin-2','پرفروش‌ترین'],
      ['گنجینه اسکناس','۱۵٬۰۰۰٬۰۰۰ تومان · ۲۰٪ تخفیف · قیمت ۲۳۰٬۰۰۰ تومان','coin-3',''],['خزانه شهرک','۳۵٬۰۰۰٬۰۰۰ تومان · ۲۷٪ تخفیف · قیمت ۵۰۰٬۰۰۰ تومان','coin-4','بهترین ارزش'],['ثروت افسانه‌ای','۸۰٬۰۰۰٬۰۰۰ تومان · ۳۲٪ تخفیف · قیمت ۱٬۰۰۰٬۰۰۰ تومان','coin-5','']
    ];
    cards = packs.map(([title,amount,sku,badge],i) => paymentCard('coin',title,`حدود ${['۱','۲٫۵','۶','۱۵','۳۵','۸۰'][i]} ساعت درآمد پایه بازی؛ برای کاهش زمان انتظار و پیشرفت سریع‌تر.`,amount,sku,badge)).join('');
    note = 'مبنای تبدیل پیشنهادی: حدود یک ساعت درآمد فعال بازی برابر با بسته پایه ۱٬۰۰۰٬۰۰۰ تومانی است. خریدها فعلاً غیرفعال‌اند و قیمت‌ها برای آماده‌سازی فروشگاه نمایش داده می‌شوند.';
  } else if (tab === 'keys') {
    const keyPacks=[['یک کلید','۱ کلید شیشه‌ای · قیمت ۱۰٬۰۰۰ تومان','key-0',''],['بسته کوچک','۳ کلید شیشه‌ای · ۱۷٪ تخفیف · قیمت ۲۵٬۰۰۰ تومان','key-1',''],['بسته استاندارد','۵ کلید شیشه‌ای · ۲۰٪ تخفیف · قیمت ۴۰٬۰۰۰ تومان','key-2','پرفروش‌ترین'],['بسته بزرگ','۸ کلید شیشه‌ای · ۲۵٪ تخفیف · قیمت ۶۰٬۰۰۰ تومان','key-3',''],['گنجینه کلید','۱۳ کلید شیشه‌ای · ۳۱٪ تخفیف · قیمت ۹۰٬۰۰۰ تومان','key-4',''],['گنجینه ویژه','۲۰ کلید شیشه‌ای · ۳۵٪ تخفیف · قیمت ۱۳۰٬۰۰۰ تومان','key-5','بهترین ارزش']];
    cards = keyPacks.map(([title,amount,sku,badge],i)=>paymentCard('key',title,`برای بازکردن صندوقچه شیشه‌ای و دریافت آیتم‌های سطح بالا · بسته ${['تکی','کوچک','معمولی','بزرگ','ویژه','افسانه‌ای'][i]}.`,amount,sku,badge)).join('');
    cards += `<div class="key-currency-section"><b>کلیدهای پایه با ارز داخل بازی</b><div class="shop-grid">${shopCard(['🗝️','کلید برنزی','صندوقچه چوبی؛ آیتم‌های سطح پایین و میانی','۱۲۰٬۰۰۰ تومان','bronze_key'])}${shopCard(['🔑','کلید نقره‌ای','صندوقچه نقره‌ای؛ آیتم‌های سطح میانی تا بالا','۵ الماس','silver_key'])}${shopCard(['💠','کلید شیشه‌ای','یک کلید برای صندوقچه لوکس','۱۸ الماس','glass_key'])}</div></div>`;
    note = 'قیمت‌ها پیشنهادی‌اند؛ تا اتصال درگاه پرداخت، خرید واقعی انجام نمی‌شود.';
  } else if (tab === 'pass') {
    cards = `<article class="shop-card paid-product"><div class="shop-art"><img src="${shopArt('pass')}" alt=""></div><b>گذر فصل چهار هفته‌ای</b><small>مسیر رایگان و مسیر ویژه با پاداش‌های تزئینی و الماس در طول فصل.</small><div class="price">مسیر رایگان فعال · مسیر ویژه ${moneyPhrase(80_000)}</div><button type="button" disabled>${state.season.premium ? 'مسیر ویژه فعال است' : 'به‌زودی'}</button></article><button class="secondary-btn full-btn" data-action="season">مشاهده مسیر و جوایز فصل</button>`;
    note = 'مسیر ویژه چهار هفته‌ای با پاداش‌های تزئینی و الماس؛ قیمت پیشنهادی ۸۰٬۰۰۰ تومان است و تا اتصال درگاه غیرفعال می‌ماند.';
  } else if (tab === 'decor') {
    const cosmetics = [
      ['lantern','فانوس زرین','🏮',8,'۳٪ پاداش تومان بیشتر از هر سفارش'],
      ['turquoise','نشان فیروزه‌ای','💠',12,'۵٪ تجربه بیشتر از هر سفارش'],
      ['seasonal','تاج گل بهاری','🌸',16,'۲٪ تومان و ۱ تجربه اضافه در هر سفارش'],
    ];
    cards = cosmetics.map(([asset,title,symbol,cost,perk]) => { const owned = state.cosmetics.unlocked.includes(asset); const active = state.cosmetics.active === asset; return `<article class="shop-card jewelry-card ${active ? 'jewelry-active' : ''}"><div class="jewelry-emblem jewelry-${asset}">${symbol}</div><b>${title}</b><small>${perk}</small><div class="price">💎 ${formatFa(cost)} الماس</div><button data-action="${owned ? 'activate-cosmetic' : 'buy-cosmetic'}" data-cosmetic="${asset}" ${active ? 'disabled' : ''}>${active ? 'فعال است ✓' : owned ? 'فعال‌سازی' : 'دریافت و فعال‌سازی'}</button></article>`; }).join('');
    note = 'هر زینت علاوه بر تغییر ظاهر شهر، یک مزیت کوچک و دائمی دارد. فقط یک زینت در هر لحظه فعال می‌شود؛ هر زمان خواستی می‌توانی بین زینت‌های خریداری‌شده جابه‌جا شوی.';
  }
  openModal('فروشگاه ویلاشهر', `${shopTabs(tab)}<div class="shop-grid">${cards}</div><div class="shop-note">${note}</div>`, { action: 'shop' }); activeNav('shop');
}
function grantDemoShopPack(pack) {
  state.testShop ||= { starter: false, purchases: [] };
  if (pack === 'starter') {
    if (state.testShop.starter || Date.now() - state.createdAt > 48 * 60 * 60 * 1000) return { ok:false, reason:'claimed' };
    state.coins += 300_000; state.gems += 40; state.keys.glass += 2; state.stats.totalGemsEarned += 40;
    state.testShop.starter = true;
    return { ok:true, label:'پیشنهاد آغاز شهرک' };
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
  return { ok:true, label:gemMatch?'بسته الماس':coinMatch?'بسته اسکناس':'بسته کلید شیشه‌ای' };
}
function shopCard([art,title,description,price,sku]) {
  return `<article class="shop-card"><div class="shop-art">${art}</div><b>${title}</b><small>${description}</small><div class="price">${compactTomanText(price)}</div><button data-action="buy" data-sku="${sku}">دریافت</button></article>`;
}
function renderRegions() {
  const cards = REGIONS.map((region, index) => {
    const unlocked = index <= state.regionIndex;
    const active = index === state.regionIndex;
    const completed = index < state.regionIndex || (index === state.regionIndex && state.allRegionsCompleted && state.renovationCycle === 0);
    const progress = index < state.regionIndex ? region.goal : active ? state.regionProgress : 0;
    const status = completed ? '✓' : active ? '📍' : '🔒';
    const built = Math.min(progress, region.builds.length);
    const nextBuild = region.builds[built] || (index === REGIONS.length - 1 && state.renovationCycle > 0 ? 'مرحله بازسازی دوباره قصر' : 'تمام ساختمان‌ها تکمیل شده‌اند');
    const stars = completed ? 3 : unlocked ? Math.min(3, Math.floor((progress / region.goal) * 3)) : 0;
    const starRow = `<div class="region-stars">${Array.from({length:3},(_,i)=>`<span class="${i < stars ? 'earned' : ''}">★</span>`).join('')}</div>`;
    return `<article class="region-card ${unlocked ? '' : 'locked'} ${active ? 'active-region' : ''}"><div class="region-art"><img src="assets/regions/${region.id}.svg" alt="${region.name}"></div><div class="region-copy"><b>${region.name}</b><p>${region.subtitle}</p><small>${unlocked ? (index === REGIONS.length - 1 && state.renovationCycle > 0 ? `دوره ${formatFa(state.renovationCycle)} · بازسازی ${formatFa(progress)} از ${formatFa(region.goal)}` : `بازسازی ${formatFa(progress)} از ${formatFa(region.goal)}`) : 'با تکمیل منطقه قبلی باز می‌شود'}</small>${starRow}<small class="region-story">${unlocked ? (completed ? 'این منطقه آباد شده است.' : `ساخت بعدی: ${nextBuild}`) : region.story}</small></div><span class="region-status">${status}</span></article>`;
  }).join('');
  openModal('نقشه مناطق', `<p class="shop-note" style="margin-top:0">شش منطقه اصلی را آباد کن؛ پس از تکمیل قصر رویایی، فصل‌های بازسازی دوباره با پاداش‌های تازه ادامه پیدا می‌کنند.</p><div class="region-map-route"><div class="region-list">${cards}</div></div>`, { action: 'regions' }); activeNav('regions');
}
function renderEncyclopedia() {
  const chains = Object.entries(CHAINS).map(([key, chain]) => {
    const chainLocked = state.level < chain.unlockLevel;
    const items = chain.items.map((row, index) => {
      const [id, name, emoji] = row;
      const discovered = Array.isArray(state.discoveredItems) && state.discoveredItems.includes(id);
      const previous = index === 0 ? null : chain.items[index - 1];
      const recipe = previous ? `۲ × ${previous[1]} → ${name}` : `دریافت از ${chain.name}`;
      const status = chainLocked ? `قفل تا سطح ${formatFa(chain.unlockLevel)}` : discovered ? 'کشف‌شده' : 'هنوز کشف نشده';
      const valueLabel = !chainLocked ? `<small class="item-value">ارزش پیشنهادی: ${moneyPhrase(itemMarketValue(key, index + 1, state.level))}</small>` : '';
      return `<article class="encyclopedia-item ${discovered ? 'discovered' : 'undiscovered'} ${chainLocked ? 'locked' : ''}">
        <span class="encyclopedia-emoji" aria-hidden="true">${chainLocked && !discovered ? '🔒' : discovered ? itemPicture({chain:key, level:index + 1}, 'encyclopedia-art') : '❔'}</span>
        <span class="encyclopedia-copy"><b>${chainLocked && !discovered ? 'آیتم ناشناخته' : name}</b><small>سطح ${formatFa(index + 1)} · ${recipe}</small>${valueLabel}</span>
        <em>${status}</em>
      </article>`;
    }).join('');
    return `<section class="encyclopedia-chain ${chainLocked ? 'locked' : ''}">
      <header><span>${chain.icon}</span><div><b>${chain.name}</b><small>${chainLocked ? `بازشدن در سطح ${formatFa(chain.unlockLevel)}` : `${chain.items.filter((row) => state.discoveredItems?.includes(row[0])).length} از ${formatFa(chain.items.length)} آیتم کشف شده`}</small></div></header>
      <div class="encyclopedia-items">${items}</div>
    </section>`;
  }).join('');
  const discoveredCount = state.discoveredItems?.length || 0;
  const totalCount = Object.values(CHAINS).reduce((sum, chain) => sum + chain.items.length, 0);
  openModal('دانشنامه آیتم‌ها', `<div class="encyclopedia-summary"><b>📚 ${formatFa(discoveredCount)} از ${formatFa(totalCount)} آیتم کشف شده</b><p>برای ساخت هر مرحله، دو آیتم یکسان و هم‌سطح را با هم ادغام کن. زنجیره‌های قفل‌شده با بالا رفتن سطح باز می‌شوند.</p></div>${chains}`, { action: 'encyclopedia' });
}

function renderWarehouse() {
  const entries = state.inventory.map((item, index) => ({ item, index }));
  entries.sort((a, b) => warehouseSort === 'level' ? b.item.level - a.item.level : Object.keys(CHAINS).indexOf(a.item.chain) - Object.keys(CHAINS).indexOf(b.item.chain) || a.item.level - b.item.level);
  const cards = entries.map(({ item, index }) => {
    const info = itemInfo(item);
    return `<article class="warehouse-item">${itemPicture(item, 'warehouse-art')}<b>${info.name}</b><small>سطح ${formatFa(item.level)}</small><button data-action="return-item" data-index="${index}">بازگرداندن</button></article>`;
  }).join('');
  const sortTabs = `<div class="tab-row"><button class="tab-btn ${warehouseSort === 'category' ? 'active' : ''}" data-action="warehouse-sort" data-sort="category">مرتب‌سازی دسته‌ای</button><button class="tab-btn ${warehouseSort === 'level' ? 'active' : ''}" data-action="warehouse-sort" data-sort="level">مرتب‌سازی سطحی</button></div>`;
  const body = state.inventory.length ? `${sortTabs}<div class="warehouse-grid">${cards}</div>` : `<div class="empty-state">انبار هنوز خالی است.<br>برای خالی کردن تخته، یک آیتم را انتخاب و به انبار منتقل کن.</div>`;
  openModal(`انبار (${formatFa(state.inventory.length)}/${formatFa(state.inventoryCapacity)})`, `<p class="shop-note" style="margin-top:0">آیتم‌های مهم را اینجا نگه دار تا فضای تخته برای ادغام‌های تازه باز شود.</p>${body}`, { action: 'warehouse' }); activeNav('warehouse');
}
function renderChests() {
  const configs = [
    ['bronze','🧰','صندوقچه چوبی','آیتم‌های سطح پایین تا میانی؛ پاداش رایج سفارش‌ها','bronze'],
    ['silver','🥈','صندوقچه نقره‌ای','آیتم‌های سطح میانی تا بالا؛ گاهی آیتم کمیاب تضمینی','silver'],
    ['glass','💠','صندوقچه شیشه‌ای','یک آیتم سطح بسیار بالا و یک الماس؛ کمیاب و درخشان','glass'],
  ];
  const cards = configs.map(([type, art, name, desc, key]) => `<article class="chest-card chest-${type}"><div class="chest-emoji">${art}</div><div><b>${name}</b><p>${desc}</p><small>کلید موجود: ${formatFa(state.keys[key])}</small></div><button data-action="open-chest" data-type="${type}" ${state.keys[key] <= 0 || boardSpace(state) <= 0 ? 'disabled' : ''}>باز کردن</button></article>`).join('');
  openModal('صندوقچه‌ها و کلیدها', `<p class="shop-note" style="margin-top:0">هر صندوقچه یک آیتم روی تخته می‌گذارد. برای صندوقچه شیشه‌ای، آیتم سطح بالا تضمین شده است.</p><div class="chest-grid">${cards}</div>`, { action: 'chests' });
}
function renderDaily() {
  const todayClaimed = state.daily.lastClaim === localDateKey();
  const day = state.daily.nextDay;
  const prizes = ['💵','💵','🗝️','💎','🎁','🔑','💎'];
  const prizeNames = [moneyPhrase(35_000), moneyPhrase(50_000), 'یک کلید برنزی', '۲ الماس', `${moneyPhrase(75_000)} و یک کلید برنزی`, 'یک کلید نقره‌ای', '۵ الماس و یک کلید برنزی'];
  const strip = prizes.map((prize, index) => `<div class="daily-day ${index + 1 === day ? 'today' : ''} ${index + 1 < day ? 'past' : ''}"><span>روز ${formatFa(index + 1)}</span><b>${prize}</b><small>${index + 1 === day ? 'جایزه امروز' : 'هدیه'}</small></div>`).join('');
  openModal('هدیه روزانه', `<p class="shop-note" style="margin-top:0">چرخه هفت‌روزه جایزه‌ها صعودی است. اگر یک روز غیبت کنی، چرخه از صفر شروع نمی‌شود.</p><div class="daily-strip">${strip}</div><div class="empty-state">جایزه امروز: ${prizeNames[day - 1]}<br>${todayClaimed ? 'هدیه امروز را دریافت کرده‌ای. فردا دوباره سر بزن.' : 'هدیه آماده دریافت است.'}</div>`, { action: 'daily', footer: `<button class="primary-btn full-btn" data-action="claim-daily" ${todayClaimed ? 'disabled' : ''}>${todayClaimed ? 'دریافت شده' : 'دریافت هدیه'}</button>` });
}
function renderEvent() {
  const event = getSeasonalEvent();
  if (!event) { toast('در حال حاضر رویداد فصلی فعالی وجود ندارد.'); return; }
  const claimed = state.daily.eventClaims.includes(event.key || event.id);
  const rewards = Object.entries(event.reward).map(([key,value]) => `${key === 'coins' ? '💵' : key === 'gems' ? '💎' : '🗝️'} ${formatFa(value)}`).join(' · ');
  openModal(`${event.emoji} ${event.name}`, `<div class="event-hero"><span>${event.emoji}</span><h3>${event.name}</h3><p>${event.description}</p><b>${rewards}</b></div><div class="shop-note">رویدادهای فرهنگی نوروز و شب یلدا، پاداش ورود و بازگشت به شهرک را فراهم می‌کنند.</div>`, { action: 'event', footer: `<button class="primary-btn full-btn" data-action="claim-event" ${claimed ? 'disabled' : ''}>${claimed ? 'جایزه دریافت شده' : 'دریافت جایزه رویداد'}</button>` });
}
function renderAchievements() {
  const rows = [
    { type: 'merges', title: 'هنرمند ادغام', desc: 'تعداد ادغام‌های موفق', current: state.merges, targets: [10,30,75,150], prizes: [2,4,8,12] },
    { type: 'orders', title: 'همسایه مهربان', desc: 'سفارش‌های تکمیل‌شده', current: state.ordersDone, targets: [5,20,50,100], prizes: [2,5,10,15] },
    { type: 'chests', title: 'شکارچی گنج', desc: 'صندوقچه‌های بازشده', current: state.chestsOpened, targets: [3,10,25,60], prizes: [2,5,10,15] },
  ];
  const cards = rows.map((row) => {
    const claimed = state.achievementsClaimed.filter((x) => x.startsWith(`${row.type}:`)).length;
    const tier = row.targets[claimed];
    const ready = tier !== undefined && row.current >= tier;
    const progress = tier ? Math.min(100, row.current / tier * 100) : 100;
    return `<article class="achievement-card"><div class="achievement-top"><span>🏅 ${row.title}</span><span>💎 ${row.prizes[claimed] ?? 'تمام'}</span></div><p>${row.desc}: ${formatFa(row.current)} ${tier ? `/ ${formatFa(tier)}` : '— تکمیل شده'}</p><div class="achievement-progress"><i style="width:${progress}%"></i></div><button data-action="claim-achievement" data-type="${row.type}" ${ready ? '' : 'disabled'}>${ready ? 'دریافت الماس' : tier ? 'در حال پیشرفت' : 'همه مراحل دریافت شد'}</button></article>`;
  }).join('');
  const statues = Object.entries(CHAINS).map(([chain, data]) => `<article class="achievement-card collection-card"><div class="achievement-top"><span>${data.icon} ${data.name}</span><span>${state.collections?.[chain] ? '🏛️ یادگاری باز شد' : '🔒 در انتظار'}</span></div><p>${state.collections?.[chain] ? 'نماد این زنجیره برای همیشه در شهرک ثبت شده است.' : `برای تکمیل این مجموعه، آیتم سطح ${formatFa(data.items.length)} را با ادغام بساز.`}</p><div class="chain-steps">${data.items.map((row, i) => `<span class="${state.collections?.[chain] || state.board.some(x => x?.chain === chain && x.level >= i+1) || state.inventory.some(x => x?.chain === chain && x.level >= i+1) ? 'seen' : ''}" title="${row[1]}">${row[2]}</span>`).join('')}</div></article>`).join('');
  openModal('دستاوردها و مجموعه‌ها', `<div class="achievement-list">${cards}${statues}</div>`, { action: 'achievements' });
}
function renderSeason() {
  const progress = getSeasonProgress(state);
  const free = Array.from({length:10}, (_,i) => i+1).map((tier) => {
    const ready = state.season.xp >= tier * 120;
    const claimed = state.season.claimedFree.includes(tier);
    return `<article class="season-tier ${ready ? 'ready' : ''}"><span>مرحله ${formatFa(tier)}</span><b>💵 ${formatFa(25_000 + tier * 5_000)}</b><small>${formatFa(tier * 120)} تجربه</small><button data-action="season-claim" data-tier="${tier}" ${!ready || claimed ? 'disabled' : ''}>${claimed ? 'دریافت شد' : ready ? 'دریافت' : 'قفل'}</button></article>`;
  }).join('');
  const premium = Array.from({length:10}, (_,i) => i+1).map((tier) => { const ready=state.season.xp>=tier*120; const claimed=state.season.claimedPremium.includes(tier); return `<article class="season-tier premium-tier ${ready?'ready':''}"><span>ویژه ${formatFa(tier)}</span><b>💎 ۳ الماس</b><small>${formatFa(tier*120)} تجربه</small><button data-action="season-premium-claim" data-tier="${tier}" ${!state.season.premium||!ready||claimed?'disabled':''}>${claimed?'دریافت شد':ready&&state.season.premium?'دریافت':'قفل'}</button></article>`; }).join('');
  const body = `<div class="season-summary"><span>🌸</span><div><b>گذر فصل شهرک</b><small>روز ${formatFa(progress.day)} از ۲۸ · ${formatFa(progress.xp)} تجربه فصلی · مرحله ${formatFa(progress.tier)} از ۱۰</small><div class="achievement-progress"><i style="width:${Math.min(100, progress.xp / 1200 * 100)}%"></i></div></div></div><div class="season-grid">${free}${state.season.premium?premium:''}</div><div class="premium-track">${state.season.premium?'مسیر ویژه فعاله؛ هر مرحله ۳ الماس و در مرحله آخر یک پوسته طلایی می‌گیری.':'مسیر ویژه به‌زودی در دسترس قرار می‌گیره.'}</div>`;
  openModal('گذر فصل', body, { action: 'season' });
}
function renderMarket() {
  const cards = Object.entries(CHAINS).filter(([chain]) => CHAINS[chain].unlockLevel <= state.level).map(([chain, info]) => {
    const price = baseItemPrice(state, chain);
    return `<article class="shop-card"><div class="shop-art">${itemPicture({chain, level:1}, "market-item-art")}</div><b>${info.name}</b><small>یک آیتم سطح اول برای شروع زنجیره</small><div class="price"><span class="money-phrase">💵 ${formatCashHud(price)}&nbsp;تومان</span></div><button data-action="buy-base" data-chain="${chain}" ${state.coins < price || boardSpace(state) <= 0 ? 'disabled' : ''}>خرید آیتم پایه</button></article>`;
  }).join('');
  openModal('مغازه کوچک داخل تخته', `<p class="shop-note" style="margin-top:0">برای تکمیل سفارش‌ها یا شروع یک زنجیره تازه، آیتم پایه را با تومان بخر. اگر تخته پر باشد، ابتدا فضا باز کن.</p><div class="shop-grid">${cards}</div>`, { action: 'market' });
}
function renderSettings() {
  const body = `<div class="settings-list">
    <div class="setting-row theme-setting"><span><b>پوسته</b></span><div class="theme-switch"><button data-action="set-theme" data-theme="light" class="${state.settings.theme === 'light' ? 'active' : ''}">روشن</button><button data-action="set-theme" data-theme="dark" class="${state.settings.theme === 'dark' ? 'active' : ''}">تاریک</button></div></div>
    <label class="setting-row"><span>موسیقی پس‌زمینه</span><input type="range" min="0" max="100" value="${state.settings.music}" data-setting="music"></label>
    <label class="setting-row"><span>جلوه‌های صوتی</span><input type="range" min="0" max="100" value="${state.settings.sfx}" data-setting="sfx"></label>
    <label class="setting-row"><span>بی‌صدا کردن بازی</span><input type="checkbox" data-setting="silent" ${state.settings.silent ? 'checked' : ''}></label>
    <label class="setting-row"><span>اعلان‌ها</span><input type="checkbox" data-setting="notifications" ${state.settings.notifications ? 'checked' : ''}></label>
    <button class="secondary-btn full-btn" data-action="player-name-edit">تغییر نام بازیکن</button><button class="secondary-btn full-btn" data-action="tutorial-restart">🎓 آموزش دوباره</button>
    <button class="secondary-btn full-btn" data-action="preview-audio">پخش نمونه صداها</button>
    <button class="secondary-btn full-btn" data-action="restore">بازیابی خریدها</button>
    <button class="secondary-btn full-btn" data-action="terms">📜 قوانین استفاده از ویلاشهر</button>
    <button class="secondary-btn full-btn" data-action="privacy">🔒 سیاست حفظ حریم خصوصی</button>
    <button class="secondary-btn full-btn" data-action="support">پشتیبانی و تماس با ما</button>
    <button class="secondary-btn full-btn" data-action="rate">امتیاز دادن به بازی</button>
    <button class="secondary-btn full-btn" data-action="reset">شروع دوباره از ابتدا</button>
  </div>`;
  openModal('تنظیمات', body, { action: 'settings' });
}
function renderLegalDocument(kind) {
  const isPrivacy = kind === 'privacy';
  const title = isPrivacy ? 'سیاست حفظ حریم خصوصی ویلاشهر' : 'قوانین استفاده از ویلاشهر';
  const body = isPrivacy ? `
    <article class="legal-document">
      <p class="legal-lead">این سند توضیح می‌دهد نسخه فعلی ویلاشهر چه اطلاعاتی را روی دستگاه نگه می‌دارد و امکانات آن چگونه از داده‌های شما استفاده می‌کنند.</p>
      <h3>۱. ناشر و راه ارتباطی</h3><p>نام مالک یا ناشر: <b>[نام شخص یا شخصیت حقوقی مالک بازی تکمیل شود]</b></p><p>راه ارتباطی رسمی و درخواست‌های حریم خصوصی: <b>[نشانی ایمیل یا راه ارتباطی رسمی تکمیل شود]</b></p>
      <h3>۲. اطلاعات ذخیره‌شده</h3><p>در نسخه فعلی، نام بازیکن، سطح، پول و الماس بازی، آیتم‌ها، سفارش‌ها، تنظیمات، وضعیت آموزش و تصویر پروفایل در فضای ذخیره‌سازی محلی برنامه روی همان دستگاه نگهداری می‌شوند. حساب کاربری و همگام‌سازی ابری در این نسخه فعال نیست.</p>
      <h3>۳. تصویر پروفایل و گالری</h3><p>برای انتخاب تصویر، فقط هنگام فشردن گزینه «انتخاب از گالری» پنجره انتخاب عکس سیستم باز می‌شود. بازی به‌صورت پیش‌فرض به کل گالری دسترسی نمی‌گیرد. تصویر انتخاب‌شده در برنامه کوچک و فشرده می‌شود و در حافظه محلی برنامه می‌ماند؛ در نسخه فعلی بارگذاری آن روی سرور بازی پیاده‌سازی نشده است.</p>
      <h3>۴. اعلان‌ها</h3><p>اعلان‌ها اختیاری‌اند و تنها پس از درخواست اجازه از سیستم‌عامل زمان‌بندی می‌شوند. یادآورها از قابلیت اعلان محلی دستگاه استفاده می‌کنند و به‌معنای عضویت در پیامک یا اعلان پوشِ سروری نیستند. امکان خاموش‌کردن اعلان‌ها در تنظیمات وجود دارد.</p>
      <h3>۵. اطلاعات دستگاه و تحلیل‌گرها</h3><p>در نسخه فعلی حساب کاربری، ابزار تحلیل رفتار، تبلیغات شخصی‌سازی‌شده یا ارسال گزارش بازی به سرور اختصاصی پیاده‌سازی نشده است. بازی برای اجرای محلی از WebView اندروید و فضای ذخیره‌سازی خود برنامه استفاده می‌کند.</p>
      <h3>۶. حذف اطلاعات</h3><p>با پاک‌کردن داده‌های برنامه یا حذف آن، اطلاعات محلی و تصویر پروفایل ممکن است از دستگاه حذف شوند. پیش از پاک‌کردن داده‌ها یا تعویض گوشی، فرض را بر قابل‌بازیابی‌نبودن ذخیره محلی بگذارید؛ نسخه فعلی پشتیبان ابری ندارد.</p>
      <h3>۷. تغییرات این سند</h3><p>با اضافه‌شدن حساب آنلاین، درگاه پرداخت، آمارگیر یا سرویس شخص ثالث، این سند باید پیش از فعال‌سازی آن قابلیت‌ها بازبینی و به‌روزرسانی شود. نسخه: ۱.۳.۱ · تاریخ بازبینی: ۲۰ آذر ۱۴۰۵.</p>
    </article>` : `
    <article class="legal-document">
      <p class="legal-lead">با نصب یا استفاده از ویلاشهر، این قوانین را می‌پذیرید. لطفاً پیش از ادامه، آن‌ها را بخوانید.</p>
      <h3>۱. معرفی و مالکیت</h3><p>ویلاشهر یک بازی سرگرمیِ ادغام آیتم‌ها و آبادانی شهر است. نام، طراحی، تصاویر، صداها و کد بازی متعلق به مالک یا صاحبان مجوز آن است و استفاده خارج از مجوز قانونی مجاز نیست.</p><p>نام مالک یا ناشر: <b>[نام شخص یا شخصیت حقوقی مالک بازی تکمیل شود]</b></p>
      <h3>۲. حساب و پیشرفت بازی</h3><p>در نسخه فعلی حساب آنلاین وجود ندارد و پیشرفت روی همان دستگاه ذخیره می‌شود. پاک‌کردن داده‌های برنامه، حذف برنامه یا تعویض دستگاه می‌تواند باعث از دست رفتن پیشرفت شود. انتقال یا بازیابی ابری در این نسخه تضمین نمی‌شود.</p>
      <h3>۳. رفتارهای ممنوع</h3><p>دستکاری غیرمجاز فایل‌ها یا ذخیره بازی با هدف تقلب، استفاده از نسخه مخرب یا دست‌کاری‌شده، ایجاد اختلال در عملکرد برنامه، نقض حقوق دیگران و استفاده غیرقانونی از محتوا ممنوع است. قابلیت‌های آنلاین و رقابتی تا زمان معرفی رسمی، فعال یا تضمین‌شده نیستند.</p>
      <h3>۴. خریدهای درون‌برنامه‌ای</h3><p>در نسخه ۱.۳.۱ درگاه پرداخت و خرید واقعی فعال نیست. قیمت‌های پیشنهادی فروشگاه صرفاً برای نمایش هستند و نباید به‌عنوان پیشنهاد پرداخت یا رسید خرید تلقی شوند. هیچ وجهی از طریق این نسخه دریافت نمی‌شود. فعال‌سازی خرید در آینده نیازمند اعلام قیمت نهایی، روش پرداخت، شرایط تحویل و ضوابط بازپرداخت پیش از خرید خواهد بود.</p>
      <h3>۵. محتوا و به‌روزرسانی</h3><p>ممکن است برای رفع خطا، بهبود تعادل بازی یا افزودن قابلیت‌ها، نسخه‌های تازه منتشر شود. تغییرات اقتصادی یا محتوایی ممکن است بر شیوه پیشرفت اثر بگذارد؛ با این حال تلاش می‌شود ذخیره‌های قبلی تا حد فنی ممکن حفظ شوند.</p>
      <h3>۶. مسئولیت و دسترس‌پذیری</h3><p>بازی در نسخه فعلی عمدتاً به‌صورت محلی اجرا می‌شود. مالک تلاش می‌کند برنامه پایدار باشد، اما سازگاری با همه دستگاه‌ها و بازیابی داده‌های حذف‌شده تضمین نمی‌شود. بازیکن باید از اطلاعات دستگاه خود مراقبت کند.</p>
      <h3>۷. پشتیبانی و حل اختلاف</h3><p>راه ارتباطی رسمی پشتیبانی: <b>[نشانی ایمیل یا راه ارتباطی رسمی تکمیل شود]</b>. مقررات لازم‌الاجرا و حقوق آمره مصرف‌کننده بر مفاد این متن مقدم هستند. این متن باید پیش از انتشار تجاری با مشخصات واقعی مالک و مشاوره حقوقی تطبیق داده شود.</p>
      <h3>۸. به‌روزرسانی قوانین</h3><p>نسخه: ۱.۳.۱ · تاریخ بازبینی: ۲۰ آذر ۱۴۰۵. در صورت تغییر اساسی قوانین، متن به‌روز در همین بخش نمایش داده می‌شود.</p>
    </article>`;
  openModal(title, body, { action: kind });
}

function renderHelp() {
  const body = `<div class="help-list"><p class="help-intro">سلام! برای ساختن شهرک، آیتم‌ها را ترکیب کن، سفارش مشتری‌ها را انجام بده و با جایزه‌ها منطقه‌ها را بازسازی کن. برای دیدن دوباره آموزش قدم‌به‌قدم، از تنظیمات گزینه «آموزش دوباره» را انتخاب کن.</p>
    <details open><summary>۱) چطور آیتم‌ها را ترکیب کنم؟</summary><p>دو آیتم کاملاً یکسان را روی هم بکش. اگر کشیدن سخت بود، یک آیتم را لمس کن و بعد همتای آن را بزن. یک آیتم با سطح بالاتر می‌سازی. برای ادغام، انرژی لازم نیست.</p></details>
    <details><summary>۲) کارگاه‌ها چطور کار می‌کنند؟</summary><p>کارگاه‌ها به‌مرور و خودکار محصول می‌سازند. وقتی عبارت «آیتم آماده» را دیدی، دکمه دریافت را بزن تا محصول وارد تخته شود. هر کارگاه تا چهار محصول نگه می‌دارد.</p></details>
    <details><summary>۳) سفارش‌ها را از کجا انجام بدهم؟</summary><p>از نوار پایین، سفارش‌ها را باز کن. آیتم‌های خواسته‌شده را با کارگاه و ادغام بساز؛ سپس تحویل بده تا پول و تجربه بگیری.</p></details>
    <details><summary>۴) اگر تخته پر شد چه کنم؟</summary><p>آیتم‌های اضافه را به انبار بفرست، آیتم‌های همسان را ادغام کن یا سفارش‌ها را تحویل بده. در صورت نیاز می‌توانی از دکمه گسترش تخته، خانه‌های بیشتری بخری.</p></details>
    <details><summary>کلیدها چه فرقی دارند؟</summary><p>کلید برنزی برای صندوقچه چوبی، نقره‌ای برای صندوقچه سطح میانی و شیشه‌ای برای صندوقچه لوکس با آیتم سطح بالا استفاده می‌شود.</p></details>
    <details><summary>۵) توان کمکی چیست؟</summary><p>توان فقط برای کارهای کمکی مثل مرتب‌سازی یا جمع‌آوری یک‌جای محصولات است. تمام شدن آن جلوی ادغام دستی یا دریافت تکی محصول را نمی‌گیرد.</p></details>
    <details><summary>۶) بازی و پیشرفت من کجا ذخیره می‌شود؟</summary><p>پیشرفت بازی روی همین دستگاه ذخیره می‌شود. پاک کردن داده‌های برنامه ممکن است ذخیره را حذف کند. حساب کاربری و ذخیره ابری هنوز متصل نیست.</p></details>
  </div>`;
  openModal('راهنمای بازی', body, { action: 'help' });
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
  const body = `<div class="profile-summary"><span class="profile-avatar"><img src="${getAvatarSrc()}" alt="تصویر پروفایل"></span><div><b>${escapeHtml(playerName() || 'سازنده شهرک')}</b><small>سطح ${formatFa(state.level)} · ${formatFa(state.xp)} / ${formatFa(xpToNext(state.level))} تجربه</small><small>${region.name}</small></div></div>
    <section class="profile-editor"><div class="section-heading"><div><h3>تصویر پروفایل</h3><small>یکی از شخصیت‌ها را انتخاب کن یا عکس دلخواهت را از گالری بردار.</small></div></div>
      <div class="avatar-grid">${avatarOptions}</div>
      <input id="profile-photo-input" class="visually-hidden-file" type="file" accept="image/*" aria-label="انتخاب عکس از گالری">
      <div class="profile-photo-actions"><button type="button" class="secondary-btn" data-action="choose-avatar-photo">🖼️ انتخاب از گالری</button><button type="button" class="secondary-btn" data-action="reset-avatar">بازگشت به آواتار</button></div>
      <small class="profile-storage-note">تصویر انتخابی پس از کوچک‌سازی، فقط روی همین دستگاه ذخیره می‌شود و به سرور ارسال نمی‌شود.</small>
    </section>
    <div class="stat-grid"><div class="stat-card"><small>ادغام موفق</small><b>${formatFa(state.merges)}</b></div><div class="stat-card"><small>سفارش تکمیل‌شده</small><b>${formatFa(state.ordersDone)}</b></div><div class="stat-card"><small>صندوقچه بازشده</small><b>${formatFa(state.chestsOpened)}</b></div><div class="stat-card"><small>مناطق بازسازی‌شده</small><b>${formatFa(state.regionsCompleted)}</b></div><div class="stat-card"><small>پول به‌دست‌آمده</small><b><span class="money-phrase">${formatCashHud(state.stats.totalCoinsEarned)}&nbsp;تومان</span></b></div><div class="stat-card"><small>آیتم ساخته‌شده</small><b>${formatFa(state.stats.totalItemsMade)}</b></div></div>`;
  openModal('پروفایل بازیکن', body, { action: 'profile' });
}
function showLevelUps(levelUps) {
  if (!levelUps?.length) return;
  playTone('levelup');
  const rewards = levelUps.map((x) => `سطح ${formatFa(x.level)}: ${moneyPhrase(x.coins)} و ${formatFa(x.gems)} الماس`).join('<br>');
  openModal('یک قدم به شهرک زیباتر!', `<div class="levelup-hero">🎉<b>آفرین! سطح جدید باز شد.</b><p>${rewards}</p><small>با بالا رفتن سطح، زنجیره‌های تازه و امکانات بیشتری در دسترس قرار می‌گیرند.</small></div>`, { footer: '<button class="primary-btn full-btn" data-action="close">ادامه</button>' });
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
    if (result.collectionUnlocked) toast('مجموعه کامل شد؛ یادگاری تازه‌ای برای شهرک باز شد! 🏛️', 'gold');
    if (result.levelUps.length) showLevelUps(result.levelUps);
  } else {
    selectedBoardIndex = index; renderBoard();
    if (result.reason === 'different') { playTone('fail'); toast('برای ادغام، دو آیتم هم‌نوع و هم‌سطح لازم است.'); }
    if (result.reason === 'max') toast('این آیتم به بالاترین سطح زنجیره رسیده است.');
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
    if (result.collectionUnlocked) toast('مجموعه کامل شد؛ یادگاری تازه‌ای برای شهرک باز شد! 🏛️', 'gold');
    if (result.levelUps.length) showLevelUps(result.levelUps);
  } else {
    renderBoard();
    if (result.reason === 'different') { playTone('fail'); toast('این دو آیتم قابل ادغام نیستند.'); }
    if (result.reason === 'max') toast('این آیتم به بالاترین سطح زنجیره رسیده است.');
  }
}
function rerenderCurrentModal() {
  switch (currentModal) {
    case 'orders': renderOrders(); break;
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
    : `<p>برای ${context || 'این کار'} کمی تومان کم داری. سفارش‌های مشتری‌ها و فروش آیتم‌های اضافه، راه اصلی و منصفانه‌ی جمع‌کردن پوله.</p><div class="mission-tip">اگر دوست داشتی، بسته‌های فروشگاه رو هم ببین؛ خرید واقعی هنوز فعال نیست.</div>`;
  openModal('یه میان‌بُر کوچولو؟ ✨', body, { action: 'shop-nudge', footer: '<button class="secondary-btn" data-action="close">ادامه بازی</button><button class="primary-btn" data-action="shop">دیدن فروشگاه</button>' });
}

function runAction(action, target) {
  switch (action) {
    case 'close': if (currentModal === 'player-name') break; if (currentModal === 'tutorial') { clearTutorialHighlight(); saveState(); closeModal(); } else closeModal(); break;
    case 'home': closeModal(); activeNav('home'); break;
    case 'orders': renderOrders(); break;
    case 'mission': renderMission(); break;
    case 'regions': renderRegions(); break;
    case 'shop': renderShop(target.dataset.tab || shopTab); break;
    case 'shop-tab': renderShop(target.dataset.tab); break;
    case 'warehouse': renderWarehouse(); break;
    case 'encyclopedia': renderEncyclopedia(); break;
    case 'warehouse-sort': warehouseSort = target.dataset.sort; renderWarehouse(); break;
    case 'settings': renderSettings(); break;
    case 'help': renderHelp(); break;
    case 'stamina-help': openModal('توان کمکی چیست؟', `<div class="help-list"><p>توان کمکی برای دو کار مصرف می‌شود: <b>مرتب‌سازی تخته</b> و <b>جمع‌آوری یک‌جای محصولات آماده کارگاه‌ها</b>.</p><div class="mission-requirement"><span>ظرفیت ذخیره</span><b>۵ واحد</b></div><div class="mission-requirement"><span>بازیابی خودکار</span><b>۱ واحد در هر ۵ دقیقه</b></div><p>ادغام دستی و دریافت محصول از هر کارگاه به‌صورت جداگانه رایگان است. پس از مصرف، لازم نیست کاری انجام بدهی؛ زمان‌سنج به‌طور خودکار توان را برمی‌گرداند.</p></div>`, { action: 'stamina-help' }); break;
    case 'tutorial-next': clearTutorialHighlight(); state.tutorial.paused = false; state.tutorial.step += 1; saveState(); renderTutorialStep(); break;
    case 'tutorial-pause': clearTutorialHighlight(); state.tutorial.paused = true; saveState(); closeModal(); toast('آموزش مکث شد؛ هر زمان خواستی از تنظیمات دوباره اجراش کن.'); break;
    case 'tutorial-skip': clearTutorialHighlight(); state.tutorial.completed = true; state.tutorial.paused = false; state.tutorial.step = 0; saveState(); closeModal(); toast('هر زمان خواستی از تنظیمات، آموزش را دوباره اجرا کن.'); break;
    case 'tutorial-restart': closeModal(); if (!playerName()) { requestPlayerName(false); break; } state.tutorial.completed = false; state.tutorial.paused = false; startTutorial(true); break;
    case 'notifications-later': state.settings.notificationAsked = true; state.settings.notifications = false; saveState(); closeModal(); if (!state.tutorial.completed && !state.tutorial.paused) startTutorial(false); break;
    case 'notifications-enable': {
      state.settings.notificationAsked = true;
      const granted = Boolean(window.VillaShahrAndroid?.requestNotifications?.());
      state.settings.notifications = true; saveState(); closeModal();
      toast(granted ? 'اعلان‌های ویلاشهر فعال شد؛ فقط خبرهای مهم رو می‌فرستیم.' : 'درخواست اجازه اعلان نمایش داده شد؛ اگر اجازه بدی خبرت می‌کنیم.', 'gold');
      if (!state.tutorial.completed && !state.tutorial.paused) setTimeout(() => startTutorial(false), 250);
      break;
    }
    case 'set-theme': state.settings.theme = target.dataset.theme === 'dark' ? 'dark' : 'light'; applyTheme(); saveState(); renderSettings(); break;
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
    case 'save-player-name': {
      const name = cleanPlayerName($('#player-name-input')?.value);
      if (!name) { toast('یه اسم کوتاه برام بنویس تا شروع کنیم.'); $('#player-name-input')?.focus?.(); break; }
      state.playerName = name;
      saveState();
      closeModal();
      renderTown();
      toast(`خوش اومدی ${name} جان! 🌷`, 'gold');
      if (!state.settings.notificationAsked && window.VillaShahrAndroid?.requestNotifications) {
        setTimeout(() => {
          openModal('خبرهای خوب ویلاشهر 🔔', '<div class="help-list"><p>دوست داری وقتی کارگاه‌ها محصولشون رو آماده کردن یا هدیه روزانه منتظرته، بهت خبر بدیم؟ اعلان‌ها فقط برای اتفاق‌های مهم و با اجازه خودت فرستاده می‌شن.</p></div>', { action: 'notification-consent', footer: '<button class="secondary-btn" data-action="notifications-later">فعلاً نه</button><button class="primary-btn" data-action="notifications-enable">آره، خبرم کن</button>' });
        }, 220);
      } else if (!state.tutorial.completed && !state.tutorial.paused) setTimeout(() => startTutorial(false), 350);
      break;
    }
    case 'chests': renderChests(); break;
    case 'daily': renderDaily(); break;
    case 'event': renderEvent(); break;
    case 'market': renderMarket(); break;
    case 'season': renderSeason(); break;
    case 'achievements': renderAchievements(); break;
    case 'spawn': {
      const result = spawnFromGenerator(state, target.dataset.chain);
      if (!result.ok) { if (result.reason === 'full') playTone('fail'); toast(result.reason === 'full' ? 'تخته پر است؛ ابتدا کمی فضا باز کن.' : 'هنوز آیتم آماده‌ای وجود ندارد.'); }
      else { playTone('coin'); toast('یک آیتم تازه دریافت شد.'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'speed-generator': {
      const result = speedUpGenerator(state, target.dataset.chain, Date.now(), target.dataset.currency);
      if (!result.ok) { toast(result.reason === 'funds' ? `موجودی کافی نیست؛ ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' تومان'} نیاز داری.` : 'تولیدکننده آماده است.'); if (result.reason === 'funds') suggestStore(result.currency, 'تسریع تولید'); }
      else { playTone('reward'); toast(`زمان تولید با ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' تومان'} کامل شد.`, 'gold'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'collect-all': {
      const result = collectAllGenerators(state);
      if (!result.ok) toast(result.reason === 'stamina' ? 'توان کمکی تمام شده؛ کمی بعد دوباره امتحان کن.' : result.reason === 'full' ? 'تخته پر است.' : 'هنوز تولیدکننده‌ای آماده نیست.');
      else { toast(`${formatFa(result.made)} آیتم جمع‌آوری شد.`); playTone('coin'); }
      render(); break;
    }
    case 'deliver': {
      const result = fulfillOrder(state, target.dataset.id);
      if (!result.ok) toast('آیتم‌های سفارش هنوز کامل نیستند.');
      else {
        animateCoinFlight(target); playTone('order'); render(); renderOrders();
        toast(`سفارش انجام شد؛ ${formatCashHud(result.reward.coins)} تومان دریافت کردی.`, 'gold');
        if (result.levelUps.length) showLevelUps(result.levelUps);
        if (result.completedRegion) {
          if (result.completedGame) toast('تبریک! هر شش منطقه شهرک آباد شد! 🏰');
          else if (result.completedCycle) toast(`قصر دوباره بازسازی شد؛ پاداش ویژه دوره دریافت کردی! 🏰`);
          else toast('یک منطقه تازه برای آبادانی باز شد!');
        }
      }
      break;
    }
    case 'sort-board': {
      const result = sortBoard(state);
      if (!result.ok) toast(result.reason === 'stamina' ? 'برای مرتب‌سازی به توان کمکی نیاز داری.' : 'آیتم کافی برای مرتب‌سازی وجود ندارد.');
      else { selectedBoardIndex = null; toast(result.alreadySorted ? 'تخته از قبل مرتب شده؛ توان کمکی‌ات محفوظ موند.' : `${formatFa(result.count)} آیتم مرتب شد.`); if (result.consumed) playTone('tap'); }
      render(); break;
    }
    case 'upgrade-board': {
      const currency = target.dataset.currency || 'coins';
      const result = upgradeBoard(state, currency);
      if (!result.ok) { toast(result.reason === 'funds' ? `برای گسترش به ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' تومان'} نیاز داری.` : 'تخته به بیشترین اندازه رسیده است.'); if (result.reason === 'funds') suggestStore(result.currency, 'گسترش تخته'); }
      else { toast(`۷ خانه تازه با ${result.currency === 'gems' ? formatFa(result.cost) + ' الماس' : formatCashHud(result.cost) + ' تومان'} باز شد.`, 'gold'); playTone('reward'); }
      render(); rerenderCurrentModal(); break;
    }
    case 'move-to-warehouse': {
      const result = moveToWarehouse(state, Number(target.dataset.index));
      if (!result.ok) toast(result.reason === 'full' ? 'انبار پر است.' : 'آیتمی برای انتقال وجود ندارد.');
      else { selectedBoardIndex = null; toast('آیتم به انبار منتقل شد.'); render(); renderWarehouse(); }
      break;
    }
    case 'return-item': {
      const result = returnFromWarehouse(state, Number(target.dataset.index));
      if (!result.ok) toast(result.reason === 'boardFull' ? 'تخته جا ندارد.' : 'آیتم پیدا نشد.');
      else { toast('آیتم به تخته برگشت.'); render(); renderWarehouse(); }
      break;
    }
    case 'open-chest': {
      const result = openChest(state, target.dataset.type);
      if (!result.ok) toast(result.reason === 'key' ? 'کلید مناسب نداری.' : 'برای باز کردن صندوقچه یک خانه خالی لازم است.');
      else { playTone('chest'); render(); const reward = itemInfo(result.item); openModal('صندوقچه باز شد!', `<div class="chest-reveal ${target.dataset.type}"><div class="reveal-reward-art">${itemPicture(result.item, 'reward-item-art')}</div><div class="reveal-sparkles">✦ ✧ ✦ ✧ ✦</div><b>${reward.name}</b><small>یک آیتم سطح ${formatFa(reward.level)} به تخته اضافه شد.</small></div>`, { action: 'chests', footer: '<button class="primary-btn full-btn" data-action="chests">ادامه</button>' }); }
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
      if (!result.ok) toast(result.reason === 'full' ? 'تخته پر است.' : result.reason === 'funds' ? `به ${formatCashHud(result.cost)} تومان نیاز داری.` : 'این زنجیره هنوز باز نشده است.');
      else { playTone('reward'); render(); renderMarket(); toast('آیتم پایه به تخته اضافه شد.'); }
      break;
    }
    case 'activate-cosmetic': {
      const id = target.dataset.cosmetic;
      if (!state.cosmetics.unlocked.includes(id)) break;
      state.cosmetics.active = id; saveState(); render(); renderShop('decor'); toast('زینت تازه فعال شد؛ مزیتش از همین حالا همراهته! ✨', 'gold'); playTone('reward'); break;
    }
    case 'buy-cosmetic': {
      const result = purchaseCosmetic(state, target.dataset.cosmetic);
      if (!result.ok) { toast(result.reason === 'funds' ? `به ${formatFa(result.cost)} الماس نیاز داری.` : 'این زینت‌آلات قبلاً دریافت شده است.'); if (result.reason === 'funds') suggestStore('gems', 'دریافت زینت تازه'); }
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
    case 'support': openModal('پشتیبانی', '<div class="legal-document"><p>راه ارتباطی رسمی پشتیبانی پس از ثبت اطلاعات ناشر در نسخه انتشار درج می‌شود.</p><p><b>[ایمیل یا نشانی پشتیبانی را پیش از انتشار تکمیل کنید]</b></p></div>'); break;
    case 'rate': toast('لینک امتیازدهی پس از انتشار در فروشگاه فعال می‌شود.'); break;
    case 'reset': {
      if (confirm('همه پیشرفت ذخیره‌شده پاک شود و بازی از ابتدا شروع شود؟')) {
        state = createInitialState(); selectedBoardIndex = null; closeModal(); activeNav('home'); render(); toast('شهرک تازه‌ای برای ساختن آماده است.'); setTimeout(() => requestPlayerName(false), 350);
      }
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
  pointerGesture = null;
  pinchGesture = null;
  activeBoardPointers.clear();
  suppressBoardClickUntil = Date.now() + 450;
});

document.addEventListener('input', (event) => {
  const setting = event.target.dataset.setting;
  if (!setting) return;
  state.settings[setting] = event.target.type === 'checkbox' ? event.target.checked : Number(event.target.value);
  if (setting === 'silent') { state.settings.silentModeSet = true; if (state.settings.silent) stopMusic(); else startMusic(); }
  if (setting === 'music') { if (state.settings.music <= 0) stopMusic(); else startMusic(); }
  saveState();
});
document.addEventListener('change', (event) => {
  const setting = event.target.dataset.setting;
  if (!setting) return;
  state.settings[setting] = event.target.type === 'checkbox' ? event.target.checked : Number(event.target.value);
  if (setting === 'silent') { state.settings.silentModeSet = true; if (state.settings.silent) { stopMusic(); } else { resumeGameAudio(); startMusic(); } }
  if (setting === 'notifications' && state.settings.notifications) { window.VillaShahrAndroid?.requestNotifications?.(); } else if (setting === 'notifications') { window.VillaShahrAndroid?.cancelNotification?.(); }
  if (setting === 'music') { if (state.settings.music <= 0) stopMusic(); else startMusic(); }
  saveState();
});


function scheduleReturnNotification() {
  if (!state.settings.notifications || !window.VillaShahrAndroid?.scheduleNotification) return;
  const now = Date.now();
  const readyTimes = Object.values(state.generators || {}).filter(g => (g.stored || 0) < (g.maxStored || 4) && g.readyAt > now).map(g => g.readyAt);
  const nextReady = readyTimes.length ? Math.min(...readyTimes) : 0;
  const delay = nextReady ? Math.max(15 * 60 * 1000, nextReady - now + 60 * 1000) : 2 * 60 * 60 * 1000;
  window.VillaShahrAndroid.scheduleNotification('ویلاشهر منتظرته 🌷', nextReady ? 'کارگاه‌هات به‌زودی محصول تازه آماده می‌کنن. بیا ترکیبشون کنیم!' : 'یه سر به ویلاشهر بزن؛ سفارش‌ها و هدیه‌های تازه منتظرته.', Math.min(delay, 12 * 60 * 60 * 1000));
}
function tick() {
  const now = Date.now();
  const staminaGain = syncStamina(state, now);
  const generated = syncGeneratorProduction(state, now);
  renderHud();
  renderGenerators();
  // The selected main theme loops continuously; no region-based track switching.
  if (staminaGain || generated.some((x) => x.count > 0)) saveState();
}
function handleBack() {
  if (currentModal === 'player-name' && !playerName()) return;
  if (currentModal) closeModal();
  else if (selectedBoardIndex !== null) { selectedBoardIndex = null; renderBoard(); }
}
window.addEventListener('keydown', (event) => { if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); handleBack(); } });
window.addEventListener('gameback', handleBack);
window.__dreamtownCanHandleBack = () => Boolean(currentModal) || selectedBoardIndex !== null;
window.addEventListener('beforeunload', saveState);
window.__dreamtownScheduleNotification = scheduleReturnNotification;
window.addEventListener('pagehide', pauseGameAudio);
window.addEventListener('pageshow', resumeGameAudio);
window.addEventListener('focus', () => { if (!document.hidden) resumeGameAudio(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saveState(); scheduleReturnNotification(); pauseGameAudio(); }
  else { syncGeneratorProduction(state); syncStamina(state); render(); resumeGameAudio(); }
});
window.addEventListener('offline', () => toast('اتصال اینترنت قطع شد؛ بازی آفلاین همچنان قابل اجراست.'));
window.addEventListener('online', () => toast('اتصال اینترنت برقرار شد.'));

applyTheme();
render();
activeNav('home');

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
    else if (!state.tutorial.completed && !state.tutorial.paused) startTutorial(false);
    startMusic();
  }, 520);
}
function bootGame() {
  setSplashProgress(18);
  let progress = 18;
  const progressTimer = setInterval(() => {
    progress = Math.min(88, progress + 7);
    setSplashProgress(progress);
    if (progress >= 88) clearInterval(progressTimer);
  }, 100);
  const imageReady = new Promise((resolve) => {
    if (typeof Image === 'undefined') return resolve();
    const image = new Image();
    image.onload = image.onerror = resolve;
    image.src = 'assets/regions/welcome-town.svg';
  });
  const audioReady = new Promise((resolve) => {
    if (typeof Audio === 'undefined') return resolve();
    try {
      const probe = new Audio('assets/audio/music/dream-town-theme.ogg');
      probe.preload = 'metadata';
      probe.addEventListener('loadedmetadata', resolve, { once: true });
      probe.addEventListener('canplay', resolve, { once: true });
      probe.addEventListener('error', resolve, { once: true });
      probe.load();
      setTimeout(resolve, 1800);
    } catch { resolve(); }
  });
  Promise.all([imageReady, audioReady]).then(() => {
    clearInterval(progressTimer);
    finishBootSequence();
  });
}
bootGame();
timerHandle = setInterval(tick, 1000);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Offline cache unavailable:', error)));
}
