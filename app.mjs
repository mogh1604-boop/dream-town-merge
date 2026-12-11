import {
  COLS, CHAINS, REGIONS, NPCS, createInitialState, normalizeState, itemInfo, countItems,
  mergeAt, spawnFromGenerator, speedUpGenerator, syncGeneratorProduction, syncStamina,
  collectAllGenerators, fulfillOrder, canFulfillOrder, moveToWarehouse, returnFromWarehouse,
  openChest, claimDailyReward, buyWithCurrency, purchaseBaseItem, upgradeBoard,
  claimAchievement, sortBoard, xpToNext, boardSpace, formatFa, formatDuration,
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
let musicTimer = null;
let musicStep = 0;
let pointerGesture = null;
let pinchGesture = null;
const activeBoardPointers = new Map();
let boardZoom = 1;
let boardPanX = 0;
let boardPanY = 0;
let suppressBoardClickUntil = 0;
let lastMergedCell = -1;
let tutorialTarget = null;
const TUTORIAL_STEPS = [
  { target: '.topbar', title: 'سطح و دارایی‌های شهرک', text: 'من نرگس هستم؛ راهنمای تو. این نوار همیشه بالای صفحه می‌ماند. سطح، سکه و الماس‌هایت را از همین‌جا می‌بینی؛ برای خرید و ارتقا، موجودی‌ات را بررسی کن.', hint: 'با اسکرول صفحه هم این نوار در دسترس می‌ماند.' },
  { target: '#board', title: 'تخته ادغام؛ محل ساخت آیتم‌های تازه', text: 'دو آیتم هم‌نام و هم‌سطح را روی هم بکش تا به سطح بالاتر تبدیل شوند. اگر کشیدن سخت بود، یک آیتم را لمس کن و سپس همتای آن را انتخاب کن. با لمس هر آیتم، نامش را می‌بینی. ادغام دستی رایگان است و توان کمکی مصرف نمی‌کند.', hint: 'دو آیتم یکسان را پیدا کن و با هم ترکیب کن.' },
  { target: '#generators', title: 'کارگاه‌ها برایت آیتم می‌سازند', text: 'کارگاه چوب، باغچه، گلخانه و چشمه سنگی در گذر زمان محصول تولید می‌کنند. وقتی آماده شدند، روی دریافت بزن تا آیتم وارد تخته شود.', hint: 'تولید خودکار است؛ دریافت محصول با توست.' },
  { target: '.nav-item[data-action="orders"]', title: 'سفارش‌ها؛ هدف اصلی تو', text: 'مشتری‌ها آیتم مشخصی می‌خواهند. روی سفارش‌ها بزن، مواد لازم را ببین، آن‌ها را با ادغام و تولید بساز و وقتی همه آماده شد سفارش را تحویل بده تا سکه و تجربه بگیری.', hint: 'هر سفارش، یک هدف روشن برای ادغام‌هایت می‌دهد.' },
  { target: '.nav-item[data-action="warehouse"]', title: 'انبار برای خلوت‌کردن تخته', text: 'اگر خانه‌های تخته کم شد، آیتم‌های اضافی را به انبار بفرست. هر زمان لازم داشتی می‌توانی آن‌ها را به تخته برگردانی.', hint: 'خانه خالی یعنی فرصت بیشتر برای ادغام.' },
  { target: '.nav-item[data-action="regions"]', title: 'مناطق؛ دلیل ساختن شهرک', text: 'با تکمیل هدف‌های بازسازی، بخش‌های تازه‌ای از شهرک را آباد می‌کنی. پنل بازسازی در صفحه اصلی هم نشان می‌دهد برای قدم بعدی چه چیزی لازم داری.', hint: 'سفارش‌ها و ادغام‌ها به بازسازی شهر کمک می‌کنند.' },
  { target: '.stamina-count', title: 'توان کمکی؛ ابزارهای یک‌لمسی', text: 'توان کمکی برای مرتب‌سازی تخته و جمع‌آوری یک‌جای محصولات کارگاه‌ها مصرف می‌شود؛ هر بار یک واحد. حداکثر ۵ واحد داری و هر ۵ دقیقه، یک واحد به‌طور خودکار برمی‌گردد. ادغام دستی و دریافت تکی محصول به توان نیاز ندارند. مقدار باقی‌مانده را بالای بخش کارگاه‌ها می‌بینی.', hint: 'توان کمکی محدود است؛ آن را برای زمانی نگه دار که واقعاً لازم داری.' },
  { target: '.nav-item[data-action="shop"]', title: 'فروشگاه و ابزارهای کمکی', text: 'در فروشگاه می‌توانی بسته‌ها و امکانات نسخه آزمایشی را ببینی. مغازه کوچک هم آیتم پایه زنجیره‌ها را با سکه می‌فروشد. خرید پولی در این بیلد آزمایشی فعال نیست.', hint: 'قبل از خرج‌کردن، قیمت و کاربرد را بررسی کن.' },
  { target: '.settings-btn', title: 'هدیه‌ها، صندوقچه‌ها و تنظیمات', text: 'هدیه روزانه، صندوقچه‌ها، دستاوردها و گذر فصل جایزه‌های جانبی دارند. از تنظیمات هم می‌توانی حالت تاریک، صدا و اجرای دوباره آموزش را مدیریت کنی. حالا آماده‌ای شهرک را بسازی!', hint: 'هر وقت خواستی، آموزش را دوباره ببین.' },
];
function applyTheme() { if (document.documentElement) document.documentElement.dataset.theme = state.settings.theme === 'dark' ? 'dark' : 'light'; }
function clearTutorialHighlight() { if (tutorialTarget) tutorialTarget.classList.remove('tutorial-focus'); tutorialTarget = null; }
function renderTutorialStep() {
  state.tutorial.paused = false;
  const resumeButton = $('#tutorial-resume'); if (resumeButton) resumeButton.hidden = true;
  const step = TUTORIAL_STEPS[state.tutorial.step];
  clearTutorialHighlight();
  if (!step) { state.tutorial.completed = true; state.tutorial.step = 0; saveState(); closeModal(); toast('آفرین! حالا می‌توانی شهرک را خودت بسازی.'); return; }
  const target = document.querySelector(step.target);
  if (target) { tutorialTarget = target; target.classList.add('tutorial-focus'); target.scrollIntoView?.({ behavior: 'smooth', block: 'center' }); }
  const progress = `${formatFa(state.tutorial.step + 1)} از ${formatFa(TUTORIAL_STEPS.length)}`;
  const body = `<div class="coach-card"><div class="coach-avatar"><img src="assets/npcs/narges-happy.webp" alt="نرگس، راهنمای شهرک"></div><div class="coach-copy"><span class="coach-kicker">راهنمای قدم‌به‌قدم · ${progress}</span><h3>${step.title}</h3><p>${step.text}</p><small>${step.hint}</small></div></div><div class="coach-progress"><i style="width:${((state.tutorial.step + 1) / TUTORIAL_STEPS.length) * 100}%"></i></div>`;
  openModal('آموزش شهرک', body, { action: 'tutorial', footer: `<button class="secondary-btn" data-action="tutorial-pause">بستن آموزش و ورود به بازی</button><button class="primary-btn" data-action="tutorial-next">${state.tutorial.step === TUTORIAL_STEPS.length - 1 ? 'پایان آموزش' : 'مرحله بعد'}</button>` });
}
function startTutorial(force = false) { if (!force && (state.tutorial.completed || state.tutorial.paused)) { const resume = $('#tutorial-resume'); if (resume) resume.hidden = state.tutorial.completed; return; } if (force || !Number.isInteger(state.tutorial.step)) state.tutorial.step = 0; state.tutorial.paused = false; renderTutorialStep(); }

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    const loaded = raw ? normalizeState(JSON.parse(raw)) : createInitialState();
    if (!loaded.settings.silentModeSet && typeof window !== 'undefined' && window.DreamTownAndroid && typeof window.DreamTownAndroid.isSystemSilentMode === 'function') {
      try { loaded.settings.silent = Boolean(window.DreamTownAndroid.isSystemSilentMode()); loaded.settings.silentModeSet = true; } catch { /* Keep the safe silent default. */ }
    }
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
let fadingMusicPlayer = null;
let musicFadeTimer = null;
let musicTrackIndex = -1;
let musicRegionIndex = -1;
let musicVariantIndex = -1;
let musicNextSwitch = 0;
function playTone(kind = 'tap', level = 1) {
  if (state.settings.silent || state.settings.sfx <= 0 || typeof Audio === 'undefined') return;
  try {
    const file = kind === 'merge' ? `merge-${Math.max(1, Math.min(6, Number(level) || 1))}` : (SFX_FILES[kind] || 'tap');
    const audio = new Audio(`assets/audio/sfx/${file}.ogg`);
    audio.preload = 'auto';
    audio.volume = Math.min(1, Math.max(0, state.settings.sfx / 100 * .72));
    audio.play().catch(() => {});
  } catch { /* Optional audio must never interrupt a game action. */ }
}
function stopMusic() {
  if (musicFadeTimer) clearInterval(musicFadeTimer);
  musicFadeTimer = null;
  for (const player of [musicPlayer, fadingMusicPlayer]) {
    if (!player) continue;
    try { player.pause(); player.currentTime = 0; } catch { /* Ignore unavailable media state. */ }
  }
  musicPlayer = null; fadingMusicPlayer = null;
  musicTrackIndex = -1; musicRegionIndex = -1; musicVariantIndex = -1; musicNextSwitch = 0;
}
function startMusic() {
  if (state.settings.silent || state.settings.music <= 0 || typeof Audio === 'undefined') { stopMusic(); return; }
  const region = Math.max(0, Math.min(5, state.regionIndex || 0));
  const now = Date.now();
  const targetVolume = Math.min(1, state.settings.music / 100 * .38);
  if (musicPlayer && musicRegionIndex === region && now < musicNextSwitch) {
    musicPlayer.volume = targetVolume;
    if (musicPlayer.paused) musicPlayer.play().catch(() => {});
    return;
  }
  const variant = 0;
  const next = new Audio('assets/audio/music/dream-town-theme.ogg');
  next.loop = true; next.preload = 'auto'; next.volume = musicPlayer && !musicPlayer.paused ? 0 : targetVolume;
  const previous = musicPlayer;
  musicPlayer = next; musicRegionIndex = region; musicVariantIndex = variant;
  musicTrackIndex = region * 4 + variant; musicNextSwitch = now + 180_000;
  next.play().catch(() => { musicNextSwitch = Date.now() + 1000; });
  if (musicFadeTimer) clearInterval(musicFadeTimer);
  fadingMusicPlayer = previous;
  if (previous && !previous.paused) {
    const previousVolume = previous.volume;
    let step = 0; const steps = 14;
    musicFadeTimer = setInterval(() => {
      step += 1;
      if (musicPlayer) musicPlayer.volume = targetVolume * Math.min(1, step / steps);
      previous.volume = previousVolume * Math.max(0, 1 - step / steps);
      if (step >= steps) {
        try { previous.pause(); previous.currentTime = 0; } catch { /* Ignore media cleanup errors. */ }
        if (fadingMusicPlayer === previous) fadingMusicPlayer = null;
        clearInterval(musicFadeTimer); musicFadeTimer = null;
      }
    }, 140);
  } else {
    if (previous) { try { previous.pause(); } catch { /* Ignore cleanup errors. */ } }
    fadingMusicPlayer = null;
    musicPlayer.volume = targetVolume;
  }
}
function itemAsset(chain, level) { return `assets/items/${chain}_${level}.svg`; }
const NPC_ASSETS = { 'نرگس خانم': 'narges', 'آرمان': 'arman', 'عمو رحیم': 'rahim', 'رها': 'raha', 'خانم مهتاب': 'mahtab', 'استاد بهرام': 'bahram' };
function npcPortrait(npc, mood = 'neutral') {
  const key = NPC_ASSETS[npc?.name] || 'narges';
  return `assets/npcs/${key}-${mood}.webp`;
}
function shopArt(name) { return `assets/shop/${name}.svg`; }
function itemPicture(item, className = 'item-art') {
  const row = ['wood','farm','decor','nature'].indexOf(item.chain);
  const col = Math.max(0, Math.min(5, item.level - 1));
  return `<span class="${className} item-atlas" role="img" aria-label="${itemInfo(item)?.name || 'آیتم'}" style="background-position:${col * 20}% ${row * (100 / 3)}%"></span>`;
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
function renderHud() {
  $('#level').textContent = formatFa(state.level);
  $('#coins').textContent = formatFa(state.coins);
  $('#gems').textContent = formatFa(state.gems);
  $('#bronze-keys').textContent = formatFa(state.keys.bronze);
  $('#silver-keys').textContent = formatFa(state.keys.silver);
  $('#glass-keys').textContent = formatFa(state.keys.glass);
  $('#stamina-count').textContent = `توان کمکی ${formatFa(state.stamina.value)}/${formatFa(state.stamina.max)}  ⓘ`;
  $('#order-dot')?.classList.toggle('show', state.orders.some((o) => canFulfillOrder(state, o)));
}
function currentRegion() { return REGIONS[Math.min(state.regionIndex, REGIONS.length - 1)]; }
function renderTown() {
  const region = currentRegion();
  const banner = $('.town-banner');
  banner.className = `town-banner region-${region.palette} cosmetic-${state.cosmetics.active || 'default'}`;
  $('#region-caption').textContent = region.story;
  $('#region-progress-label').textContent = 'بازسازی ' + region.name;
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
  const building = `<div class="build-visual stage-${stage}" aria-label="نمای پیشرفت ساخت منطقه"><svg viewBox="0 0 220 160" role="img"><path d="M16 145h188" stroke="#9c815b" stroke-width="8" stroke-linecap="round"/><path d="M42 145V32h136v113M30 52h160M42 32l18 20M178 32l-18 20M42 92l136-40M178 92 42 52" stroke="#b58c5b" stroke-width="4" fill="none" class="scaffold-lines"/>${stage>=1?'<rect x="62" y="74" width="96" height="71" rx="4" fill="#e7c99b" stroke="#a77a4f" stroke-width="4"/>':''}${stage>=2?'<path d="M54 76 110 30l62 46" fill="#bb7952" stroke="#86573d" stroke-width="5"/><rect x="78" y="94" width="22" height="27" rx="3" fill="#82bdb7" stroke="#fff0d4" stroke-width="4"/><rect x="121" y="94" width="22" height="27" rx="3" fill="#82bdb7" stroke="#fff0d4" stroke-width="4"/>':''}${stage>=3?'<path d="M104 145V111q7-13 14 0v34" fill="#88583d"/><path d="M172 74h18v-26" stroke="#b96b4e" stroke-width="5" fill="none"/><path d="M190 48q13-9 13 3t-13 3" fill="#9abf91"/>':''}${stage>=4?'<circle cx="49" cy="130" r="7" fill="#80a96c"/><circle cx="183" cy="130" r="7" fill="#80a96c"/><path d="M109 19l4-8 4 8" stroke="#d7ad5e" stroke-width="4" fill="none"/>':''}</svg><span>${stage===4?'ساخت تکمیل شد':stage===0?'آغاز ساخت':`مرحله ${formatFa(stage)} از ۴`}</span></div>`;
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
  $('#generators').innerHTML = Object.entries(state.generators).map(([chain, generator]) => {
    const info = CHAINS[chain];
    const remaining = Math.max(0, generator.readyAt - now);
    const stored = generator.stored || 0;
    const ready = stored > 0;
    const full = boardSpace(state) <= 0;
    const speedCoin = Math.max(5, Math.ceil(remaining / 60_000) * 5);
    const speedGem = Math.max(1, Math.ceil(remaining / 120_000));
    return `<div class="generator-card ${ready && !full ? 'ready' : ''}">
      <span class="generator-emoji">${itemPicture({chain, level:1}, 'generator-art')}</span><b>${generator.label}</b>
      <small>${ready ? `${formatFa(stored)} آیتم آماده` : formatDuration(remaining)}</small>
      <div class="generator-stock"><i style="width:${stored / (generator.maxStored || 4) * 100}%"></i></div>
      <button data-action="spawn" data-chain="${chain}" ${!ready || full ? 'disabled' : ''}>${ready ? 'دریافت آیتم' : 'در حال تولید'}</button>
      ${!ready ? `<div class="speed-actions"><button data-action="speed-generator" data-chain="${chain}" data-currency="coins">⚡ ${formatFa(speedCoin)} سکه</button><button data-action="speed-generator" data-chain="${chain}" data-currency="gems">💎 ${formatFa(speedGem)}</button></div>` : ''}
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
  root.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-label="${title}">
    <header class="modal-head"><div><span class="eyebrow">شهرک رویایی</span><h2>${title}</h2></div><button class="close-btn" data-action="close" aria-label="بستن" type="button">×</button></header>
    <div class="modal-body">${body}</div>
    ${options.footer ? `<footer class="modal-foot">${options.footer}</footer>` : ''}
  </section>`;
  $('#overlay-root').onclick = (event) => { if (event.target === root && currentModal !== 'tutorial') closeModal(); };
  if (options.action === 'tutorial') root.dataset.tutorialOpen = 'true'; else delete root.dataset.tutorialOpen;
}
function closeModal() {
  const wasTutorial = currentModal === 'tutorial';
  $('#overlay-root').innerHTML = '';
  delete $('#overlay-root').dataset.tutorialOpen;
  currentModal = null;
  if (wasTutorial && !state.tutorial.completed) { state.tutorial.paused = true; saveState(); const resume = $('#tutorial-resume'); if (resume) resume.hidden = false; }
  activeNav('home');
  if (selectedBoardIndex !== null) renderBoard();
}
function renderOrders() {
  const cards = state.orders.map((order) => {
    const req = order.requires.map((r) => {
      const info = itemInfo({ chain: r.chain, level: r.level });
      const count = state.board.filter((x) => x?.chain === r.chain && x.level === r.level).length + state.inventory.filter((x) => x?.chain === r.chain && x.level === r.level).length;
      return `<em>${info.emoji} ${info.name} × ${formatFa(r.qty)} <small>(${formatFa(count)}/${formatFa(r.qty)})</small></em>`;
    }).join('');
    const ready = canFulfillOrder(state, order);
    const partlyReady = order.requires.some((req) => countItems(state, req.chain, req.level) > 0);
    const mood = ready ? 'happy' : partlyReady ? 'surprised' : 'neutral';
    return `<article class="order-card"><div class="npc-face"><img src="${npcPortrait(order.npc, mood)}" alt="${order.npc.name}"></div><div class="order-copy"><b>${order.npc.name}</b><p>${order.npc.line}</p><div class="requirement">${req}</div><div class="order-reward"><span>🪙 ${formatFa(order.reward.coins)}</span><span>✦ ${formatFa(order.reward.xp)} XP</span>${order.reward.gems ? `<span>💎 ${formatFa(order.reward.gems)}</span>` : ''}${order.reward.keys?.bronze ? `<span>🗝️ ${formatFa(order.reward.keys.bronze)}</span>` : ''}</div></div><button class="order-deliver" data-action="deliver" data-id="${order.id}" ${ready ? '' : 'disabled'}>${ready ? 'تحویل' : 'آماده نیست'}</button></article>`;
  }).join('');
  const body = `<p class="shop-note" style="margin-top:0">همسایه‌های شهرک سفارش‌هایی دارند. آیتم‌های لازم را از کارگاه‌ها بگیر، ادغام کن و برای دریافت سکه، تجربه و گاهی کلید تحویل بده.</p><div class="order-list">${cards || '<div class="empty-state">فعلاً سفارشی وجود ندارد.</div>'}</div>`;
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
      return `<div class="mission-requirement ${done ? 'done' : ''}"><span>${info.emoji} ${info.name}</span><b>${formatFa(Math.min(have, req.qty))} از ${formatFa(req.qty)}</b></div>`;
    }).join('');
    const ready = canFulfillOrder(state, order);
    body = `<div class="mission-hero"><span>🎯 مأموریت جاری</span><h3>سفارش ${order.npc.name} را آماده کن</h3><p>${order.npc.line}</p></div><div class="mission-steps"><b>برای پیشرفت:</b><p>از کارگاه‌ها محصول بگیر و آیتم‌های هم‌نوع را ادغام کن تا به سطح درخواستی برسی.</p>${rows}</div><div class="mission-tip">${ready ? 'همه آیتم‌ها آماده‌اند؛ به سفارش‌ها برو و آن را تحویل بده.' : 'لازم نیست همه‌چیز را یک‌باره بسازی؛ با ادغام‌های کوچک شروع کن و پیشرفت را اینجا دنبال کن.'}</div><button class="primary-btn full-btn" data-action="orders">رفتن به سفارش‌ها</button>`;
  } else {
    body = `<div class="mission-hero"><span>🌿 شهرک در انتظار توست</span><h3>به آبادانی منطقه بعدی ادامه بده</h3><p>آیتم بساز، سفارش‌ها را تحویل بده و پیشرفت بازسازی را در صفحه اصلی دنبال کن.</p></div><button class="primary-btn full-btn" data-action="home">بازگشت به شهرک</button>`;
  }
  openModal('ماموریت من', body, { action: 'mission' });
}

function shopTabs(tab) {
  const tabs = [['welcome','پیشنهاد شروع'],['gems','الماس'],['coins','سکه'],['keys','کلیدها'],['pass','پاس فصلی'],['decor','زینت‌آلات']];
  return `<div class="tab-row store-tabs">${tabs.map(([id,label]) => `<button class="tab-btn ${tab === id ? 'active' : ''}" data-action="shop-tab" data-tab="${id}">${label}</button>`).join('')}</div>`;
}
function paymentCard(asset, title, description, amount, pack, badge = '', available = true) {
  const claimed = pack === 'starter' && state.testShop?.starter;
  const disabled = claimed || !available;
  const buttonLabel = claimed ? 'دریافت شده' : !available ? 'پیشنهاد در دسترس نیست' : 'افزودن آزمایشی به حساب';
  return `<article class="shop-card paid-product ${badge ? 'featured-product' : ''}"><div class="shop-art"><img src="${shopArt(asset)}" alt=""></div>${badge ? `<span class="product-ribbon">${badge}</span>` : ''}<b>${title}</b><small>${description}</small><div class="price">${amount}</div><span class="test-only-label">دریافت آزمایشی · بدون پرداخت</span><button data-action="shop-test-grant" data-pack="${pack}" ${disabled ? 'disabled' : ''}>${buttonLabel}</button></article>`;
}
function renderShop(tab = shopTab) {
  shopTab = tab;
  let cards = '';
  let note = '';
  if (tab === 'welcome') {
    const age = Date.now() - state.createdAt;
    const eligible = age <= 48 * 60 * 60 * 1000 && !state.testShop?.starter;
    cards = paymentCard('chest','پیشنهاد آغاز شهرک','بسته یک‌بارمصرف برای شروع راحت‌تر؛ شامل سکه، الماس و کلید شیشه‌ای.', '۲٬۵۰۰ سکه · ۱۲۵ الماس · ۳ کلید شیشه‌ای', 'starter', 'پیشنهاد ویژه شروع', eligible);
    note = eligible ? 'این پیشنهاد در بیلد آزمایشی فقط یک‌بار و بدون کسر وجه فعال می‌شود. در نسخه انتشار، قیمت واقعی باید از کافه‌بازار یا مایکت دریافت شود.' : 'پیشنهاد آغازین قبلاً دریافت شده یا بازه ۴۸ ساعته آن پایان یافته است.';
  } else if (tab === 'gems') {
    const packs = [
      ['کیسه الماس','۴۰ الماس','gem-0',''],['صندوق الماس','۱۱۰ الماس','gem-1',''],['گنجینه الماس','۲۶۰ الماس · ۱۰٪ هدیه','gem-2','پرفروش‌ترین'],
      ['خزانه الماس','۵۸۰ الماس · ۲۰٪ هدیه','gem-3',''],['گنجینه بزرگ','۱٬۳۰۰ الماس · ۳۰٪ هدیه','gem-4','بهترین ارزش'],['گنجینه افسانه‌ای','۲٬۸۰۰ الماس · ۴۰٪ هدیه','gem-5','']
    ];
    cards = packs.map(([title,amount,sku,badge],i) => paymentCard('gem',title,`بسته ${['کوچک','اقتصادی','میانی','بزرگ','ویژه','افسانه‌ای'][i]} الماس برای تسریع پیشرفت.`,amount,sku,badge)).join('');
    note = 'این شش پله برای آزمودن چیدمان و جریان فروشگاه هستند. دکمه‌ها فقط اعتبار آزمایشی محلی اضافه می‌کنند؛ قیمت تومان و پرداخت واقعی در این بیلد فعال نیست.';
  } else if (tab === 'coins') {
    const packs = [
      ['کیسه کوچک سکه','۱٬۰۰۰ سکه','coin-0',''],['کیسه سکه','۲٬۵۰۰ سکه','coin-1',''],['صندوق سکه','۶٬۰۰۰ سکه · ۱۰٪ هدیه','coin-2','پرفروش‌ترین'],
      ['گنجینه سکه','۱۴٬۰۰۰ سکه · ۲۰٪ هدیه','coin-3',''],['خزانه سکه','۳۲٬۰۰۰ سکه · ۳۰٪ هدیه','coin-4','بهترین ارزش'],['ثروت شهرک','۷۵٬۰۰۰ سکه · ۴۰٪ هدیه','coin-5','']
    ];
    cards = packs.map(([title,amount,sku,badge],i) => paymentCard('coin',title,`بسته ${['پایه','روزمره','میانی','پیشرفته','بزرگ','ویژه'][i]} سکه برای ساخت‌وساز و سرعت‌بخشی.`,amount,sku,badge)).join('');
    note = 'این بسته‌ها شبیه‌ساز فروشگاه برای تست هستند؛ هیچ پرداخت یا تراکنش بانکی انجام نمی‌شود.';
  } else if (tab === 'keys') {
    const keyPacks=[['یک کلید','۱ کلید شیشه‌ای','key-0',''],['بسته کوچک','۳ کلید شیشه‌ای','key-1',''],['بسته استاندارد','۵ کلید شیشه‌ای','key-2','پرفروش‌ترین'],['بسته بزرگ','۸ کلید شیشه‌ای','key-3',''],['گنجینه کلید','۱۳ کلید شیشه‌ای','key-4',''],['گنجینه ویژه','۲۰ کلید شیشه‌ای','key-5','بهترین ارزش']];
    cards = keyPacks.map(([title,amount,sku,badge],i)=>paymentCard('key',title,`برای بازکردن صندوقچه شیشه‌ای و دریافت آیتم‌های سطح بالا · بسته ${['تکی','کوچک','معمولی','بزرگ','ویژه','افسانه‌ای'][i]}.`,amount,sku,badge)).join('');
    cards += `<div class="key-currency-section"><b>کلیدهای پایه با ارز داخل بازی</b><div class="shop-grid">${shopCard(['🗝️','کلید برنزی','صندوقچه چوبی؛ آیتم‌های سطح پایین و میانی','۸۰ سکه','bronze_key'])}${shopCard(['🔑','کلید نقره‌ای','صندوقچه نقره‌ای؛ آیتم‌های سطح میانی تا بالا','۵ الماس','silver_key'])}${shopCard(['💠','کلید شیشه‌ای','یک کلید برای صندوقچه لوکس','۱۸ الماس','glass_key'])}</div></div>`;
    note = 'بسته‌های شیشه‌ای فقط در حالت آزمایشی به حساب محلی اضافه می‌شوند. کلیدهای برنزی/نقره‌ای/شیشه‌ای پایین این صفحه با ارز داخل بازی قابل خریدند.';
  } else if (tab === 'pass') {
    cards = `<article class="shop-card paid-product"><div class="shop-art"><img src="${shopArt('pass')}" alt=""></div><b>گذر فصل چهار هفته‌ای</b><small>مسیر رایگان و مسیر ویژه با پاداش‌های تزئینی و الماس در طول فصل.</small><div class="price">مسیر رایگان فعال · مسیر ویژه آزمایشی</div><span class="test-only-label">بازکردن آزمایشی · بدون پرداخت</span><button data-action="shop-test-grant" data-pack="pass" ${state.season.premium ? 'disabled' : ''}>${state.season.premium ? 'مسیر ویژه فعال است' : 'فعال‌سازی آزمایشی مسیر ویژه'}</button></article><button class="secondary-btn full-btn" data-action="season">مشاهده مسیر و جوایز فصل</button>`;
    note = 'پاس در این بیلد فقط برای آزمودن مسیر و دریافت جوایز شبیه‌سازی می‌شود. خرید واقعی نیازمند اتصال به فروشگاه اندروید است.';
  } else if (tab === 'decor') {
    const cosmetics = [['lantern','فانوس زرین','lantern',8],['turquoise','فیروزه ایرانی','turquoise',12],['seasonal','جشن بهار','seasonal',16]];
    cards = cosmetics.map(([asset,title,id,cost]) => `<article class="shop-card"><div class="shop-art"><img src="${shopArt('cosmetic')}" alt=""></div><b>${title}</b><small>پوسته ظاهری؛ بدون مزیت گیم‌پلی</small><div class="price">💎 ${formatFa(cost)}</div><button data-action="buy-cosmetic" data-cosmetic="${id}" ${state.cosmetics.unlocked.includes(id) ? 'disabled' : ''}>${state.cosmetics.unlocked.includes(id) ? 'دریافت شده' : 'دریافت و فعال‌سازی'}</button></article>`).join('');
    note = 'زینت‌آلات صرفاً تزئینی‌اند؛ هیچ‌کدام سرعت تولید، شانس ادغام یا پاداش سفارش را افزایش نمی‌دهند.';
  }
  openModal('فروشگاه شهرک', `${shopTabs(tab)}<div class="shop-grid">${cards}</div><div class="shop-note">${note}</div>`, { action: 'shop' }); activeNav('shop');
}
function grantDemoShopPack(pack) {
  state.testShop ||= { starter: false, purchases: [] };
  if (pack === 'starter') {
    if (state.testShop.starter || Date.now() - state.createdAt > 48 * 60 * 60 * 1000) return { ok:false, reason:'claimed' };
    state.coins += 2500; state.gems += 125; state.keys.glass += 3; state.stats.totalGemsEarned += 125;
    state.testShop.starter = true;
    return { ok:true, label:'پیشنهاد آغاز شهرک' };
  }
  if (pack === 'pass') {
    if (state.season.premium) return { ok:false, reason:'claimed' };
    state.season.premium = true;
    state.testShop.purchases.push('pass');
    return { ok:true, label:'مسیر ویژه فصل' };
  }
  const gemPacks=[40,110,260,580,1300,2800], coinPacks=[1000,2500,6000,14000,32000,75000], keyPacks=[1,3,5,8,13,20];
  const gemMatch=/^gem-([0-5])$/.exec(pack||''), coinMatch=/^coin-([0-5])$/.exec(pack||''), keyMatch=/^key-([0-5])$/.exec(pack||'');
  if (gemMatch) { const amount=gemPacks[Number(gemMatch[1])]; state.gems+=amount; state.stats.totalGemsEarned+=amount; }
  else if (coinMatch) { state.coins+=coinPacks[Number(coinMatch[1])]; state.stats.totalCoinsEarned+=coinPacks[Number(coinMatch[1])]; }
  else if (keyMatch) state.keys.glass += keyPacks[Number(keyMatch[1])];
  else return { ok:false, reason:'invalid' };
  state.testShop.purchases.push(pack);
  return { ok:true, label:gemMatch?'بسته الماس آزمایشی':coinMatch?'بسته سکه آزمایشی':'بسته کلید شیشه‌ای آزمایشی' };
}
function shopCard([art,title,description,price,sku]) {
  return `<article class="shop-card"><div class="shop-art">${art}</div><b>${title}</b><small>${description}</small><div class="price">${price}</div><button data-action="buy" data-sku="${sku}">دریافت</button></article>`;
}
function renderRegions() {
  const cards = REGIONS.map((region, index) => {
    const unlocked = index <= state.regionIndex;
    const active = index === state.regionIndex;
    const completed = index < state.regionIndex || (index === state.regionIndex && state.allRegionsCompleted);
    const progress = index < state.regionIndex ? region.goal : active ? state.regionProgress : 0;
    const status = completed ? '✓' : active ? '📍' : '🔒';
    const built = Math.min(progress, region.builds.length);
    const nextBuild = region.builds[built] || 'تمام ساختمان‌ها تکمیل شده‌اند';
    const stars = completed ? 3 : unlocked ? Math.min(3, Math.floor((progress / region.goal) * 3)) : 0;
    const starRow = `<div class="region-stars">${Array.from({length:3},(_,i)=>`<span class="${i < stars ? 'earned' : ''}">★</span>`).join('')}</div>`;
    return `<article class="region-card ${unlocked ? '' : 'locked'} ${active ? 'active-region' : ''}"><div class="region-art"><img src="assets/regions/${region.id}.svg" alt="${region.name}"></div><div class="region-copy"><b>${region.name}</b><p>${region.subtitle}</p><small>${unlocked ? `بازسازی ${formatFa(progress)} از ${formatFa(region.goal)}` : 'با تکمیل منطقه قبلی باز می‌شود'}</small>${starRow}<small class="region-story">${unlocked ? (completed ? 'این منطقه آباد شده است.' : `ساخت بعدی: ${nextBuild}`) : region.story}</small></div><span class="region-status">${status}</span></article>`;
  }).join('');
  openModal('نقشه مناطق', `<p class="shop-note" style="margin-top:0">مسیر شش منطقه از بازار قدیمی تا قصر رویایی؛ با تکمیل سفارش‌ها ستاره‌های هر منطقه روشن می‌شوند.</p><div class="region-map-route"><div class="region-list">${cards}</div></div>`, { action: 'regions' }); activeNav('regions');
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
    ['silver','🪙','صندوقچه نقره‌ای','آیتم‌های سطح میانی تا بالا؛ گاهی آیتم کمیاب تضمینی','silver'],
    ['glass','💠','صندوقچه شیشه‌ای','یک آیتم سطح بسیار بالا و یک الماس؛ کمیاب و درخشان','glass'],
  ];
  const cards = configs.map(([type, art, name, desc, key]) => `<article class="chest-card chest-${type}"><div class="chest-emoji">${art}</div><div><b>${name}</b><p>${desc}</p><small>کلید موجود: ${formatFa(state.keys[key])}</small></div><button data-action="open-chest" data-type="${type}" ${state.keys[key] <= 0 || boardSpace(state) <= 0 ? 'disabled' : ''}>باز کردن</button></article>`).join('');
  openModal('صندوقچه‌ها و کلیدها', `<p class="shop-note" style="margin-top:0">هر صندوقچه یک آیتم روی تخته می‌گذارد. برای صندوقچه شیشه‌ای، آیتم سطح بالا تضمین شده است.</p><div class="chest-grid">${cards}</div>`, { action: 'chests' });
}
function renderDaily() {
  const todayClaimed = state.daily.lastClaim === localDateKey();
  const day = state.daily.nextDay;
  const prizes = ['🪙','🪙','🗝️','💎','🎁','🔑','💎'];
  const prizeNames = ['۵۰ سکه', '۷۰ سکه', 'یک کلید برنزی', '۲ الماس', '۱۲۰ سکه و یک کلید برنزی', 'یک کلید نقره‌ای', '۵ الماس و یک کلید برنزی'];
  const strip = prizes.map((prize, index) => `<div class="daily-day ${index + 1 === day ? 'today' : ''} ${index + 1 < day ? 'past' : ''}"><span>روز ${formatFa(index + 1)}</span><b>${prize}</b><small>${index + 1 === day ? 'جایزه امروز' : 'هدیه'}</small></div>`).join('');
  openModal('هدیه روزانه', `<p class="shop-note" style="margin-top:0">چرخه هفت‌روزه جایزه‌ها صعودی است. اگر یک روز غیبت کنی، چرخه از صفر شروع نمی‌شود.</p><div class="daily-strip">${strip}</div><div class="empty-state">جایزه امروز: ${prizeNames[day - 1]}<br>${todayClaimed ? 'هدیه امروز را دریافت کرده‌ای. فردا دوباره سر بزن.' : 'هدیه آماده دریافت است.'}</div>`, { action: 'daily', footer: `<button class="primary-btn full-btn" data-action="claim-daily" ${todayClaimed ? 'disabled' : ''}>${todayClaimed ? 'دریافت شده' : 'دریافت هدیه'}</button>` });
}
function renderEvent() {
  const event = getSeasonalEvent();
  if (!event) { toast('در حال حاضر رویداد فصلی فعالی وجود ندارد.'); return; }
  const claimed = state.daily.eventClaims.includes(event.key || event.id);
  const rewards = Object.entries(event.reward).map(([key,value]) => `${key === 'coins' ? '🪙' : key === 'gems' ? '💎' : '🗝️'} ${formatFa(value)}`).join(' · ');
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
    return `<article class="season-tier ${ready ? 'ready' : ''}"><span>مرحله ${formatFa(tier)}</span><b>🪙 ${formatFa(60 + tier * 15)}</b><small>${formatFa(tier * 120)} تجربه</small><button data-action="season-claim" data-tier="${tier}" ${!ready || claimed ? 'disabled' : ''}>${claimed ? 'دریافت شد' : ready ? 'دریافت' : 'قفل'}</button></article>`;
  }).join('');
  const premium = Array.from({length:10}, (_,i) => i+1).map((tier) => { const ready=state.season.xp>=tier*120; const claimed=state.season.claimedPremium.includes(tier); return `<article class="season-tier premium-tier ${ready?'ready':''}"><span>ویژه ${formatFa(tier)}</span><b>💎 ۳ الماس</b><small>${formatFa(tier*120)} تجربه</small><button data-action="season-premium-claim" data-tier="${tier}" ${!state.season.premium||!ready||claimed?'disabled':''}>${claimed?'دریافت شد':ready&&state.season.premium?'دریافت':'قفل'}</button></article>`; }).join('');
  const body = `<div class="season-summary"><span>🌸</span><div><b>گذر فصل شهرک</b><small>روز ${formatFa(progress.day)} از ۲۸ · ${formatFa(progress.xp)} تجربه فصلی · مرحله ${formatFa(progress.tier)} از ۱۰</small><div class="achievement-progress"><i style="width:${Math.min(100, progress.xp / 1200 * 100)}%"></i></div></div></div><p class="shop-note">مسیر رایگان با بازی‌کردن و تکمیل سفارش‌ها پیش می‌رود. مسیر ویژه ${state.season.premium?'در حالت آزمایشی فعال است.':'قفل است؛ برای آزمون آن می‌توانی از تب فروشگاه فعال‌سازی آزمایشی را انجام دهی.'}</p><div class="season-grid">${free}${state.season.premium?premium:''}</div><div class="premium-track">${state.season.premium?'مسیر ویژه آزمایشی: هر مرحله ۳ الماس و در مرحله آخر یک پوسته طلایی.':'مسیر ویژه در نسخه انتشار پس از اتصال فروشگاه اندروید فعال خواهد شد.'}</div>`;
  openModal('گذر فصل', body, { action: 'season' });
}
function renderMarket() {
  const cards = Object.entries(CHAINS).filter(([chain]) => CHAINS[chain].unlockLevel <= state.level).map(([chain, info]) => {
    const price = 35 + (Object.keys(CHAINS).indexOf(chain) * 10) + Math.max(0, state.stats.totalItemsMade - 20);
    return `<article class="shop-card"><div class="shop-art">${info.icon}</div><b>${info.name}</b><small>یک آیتم سطح اول برای شروع زنجیره</small><div class="price">🪙 ${formatFa(price)}</div><button data-action="buy-base" data-chain="${chain}" ${state.coins < price || boardSpace(state) <= 0 ? 'disabled' : ''}>خرید آیتم پایه</button></article>`;
  }).join('');
  openModal('مغازه کوچک داخل تخته', `<p class="shop-note" style="margin-top:0">برای تکمیل سفارش‌ها یا شروع یک زنجیره تازه، آیتم پایه را با سکه بخر. اگر تخته پر باشد، ابتدا فضا باز کن.</p><div class="shop-grid">${cards}</div>`, { action: 'market' });
}
function renderSettings() {
  const body = `<div class="settings-list">
    <div class="setting-row theme-setting"><span><b>پوسته و ظاهر بازی</b><small>انتخاب رنگ‌بندی روشن یا تاریک متناسب با نور محیط</small></span><div class="theme-switch"><button data-action="set-theme" data-theme="light" class="${state.settings.theme === 'light' ? 'active' : ''}">روشن</button><button data-action="set-theme" data-theme="dark" class="${state.settings.theme === 'dark' ? 'active' : ''}">تاریک</button></div></div>
    <label class="setting-row"><span>موسیقی پس‌زمینه<br><small>ملودی آرام و ساخته‌شده برای فضای هر منطقه</small></span><input type="range" min="0" max="100" value="${state.settings.music}" data-setting="music"></label>
    <label class="setting-row"><span>جلوه‌های صوتی</span><input type="range" min="0" max="100" value="${state.settings.sfx}" data-setting="sfx"></label>
    <label class="setting-row"><span>بی‌صدا کردن بازی</span><input type="checkbox" data-setting="silent" ${state.settings.silent ? 'checked' : ''}></label>
    <label class="setting-row"><span>اعلان‌های اختیاری<br><small>تنظیم رضایت کاربر؛ ارسال اعلان به زیرساخت اندروید نیاز دارد</small></span><input type="checkbox" data-setting="notifications" ${state.settings.notifications ? 'checked' : ''}></label>
    <button class="secondary-btn full-btn" data-action="tutorial-restart">🎓 اجرای دوباره آموزش بازی</button>
    <button class="secondary-btn full-btn" data-action="preview-audio">آزمایش افکت‌های صوتی</button>
    <button class="secondary-btn full-btn" data-action="restore">بازیابی خریدها</button>
    <button class="secondary-btn full-btn" data-action="privacy">قوانین و حریم خصوصی</button>
    <button class="secondary-btn full-btn" data-action="support">پشتیبانی و تماس با ما</button>
    <button class="secondary-btn full-btn" data-action="rate">امتیاز دادن به بازی</button>
    <button class="secondary-btn full-btn" data-action="reset">شروع دوباره از ابتدا</button>
    <div class="empty-state">بیلد آزمایشی آفلاین ۰.۹.۰<br>ذخیره‌سازی محلی و بدون نیاز به اینترنت</div>
  </div>`;
  openModal('تنظیمات', body, { action: 'settings' });
}
function renderHelp() {
  const body = `<div class="help-list"><p class="help-intro">سلام! برای ساختن شهرک، آیتم‌ها را ترکیب کن، سفارش مشتری‌ها را انجام بده و با جایزه‌ها منطقه‌ها را بازسازی کن. از دکمه زیر می‌توانی آموزش نرگس را هر زمان ادامه بدهی.</p><button class="primary-btn full-btn" data-action="tutorial-restart">🎓 شروع آموزش قدم‌به‌قدم</button>
    <details open><summary>۱) چطور آیتم‌ها را ترکیب کنم؟</summary><p>دو آیتم کاملاً یکسان را روی هم بکش. اگر کشیدن سخت بود، یک آیتم را لمس کن و بعد همتای آن را بزن. یک آیتم با سطح بالاتر می‌سازی. برای ادغام، انرژی لازم نیست.</p></details>
    <details><summary>۲) کارگاه‌ها چطور کار می‌کنند؟</summary><p>کارگاه‌ها به‌مرور و خودکار محصول می‌سازند. وقتی عبارت «آیتم آماده» را دیدی، دکمه دریافت را بزن تا محصول وارد تخته شود. هر کارگاه تا چهار محصول نگه می‌دارد.</p></details>
    <details><summary>۳) سفارش‌ها را از کجا انجام بدهم؟</summary><p>از نوار پایین، سفارش‌ها را باز کن. آیتم‌های خواسته‌شده را با کارگاه و ادغام بساز؛ سپس تحویل بده تا سکه و تجربه بگیری.</p></details>
    <details><summary>۴) اگر تخته پر شد چه کنم؟</summary><p>آیتم‌های اضافه را به انبار بفرست، آیتم‌های همسان را ادغام کن یا سفارش‌ها را تحویل بده. در صورت نیاز می‌توانی از دکمه گسترش تخته، خانه‌های بیشتری بخری.</p></details>
    <details><summary>کلیدها چه فرقی دارند؟</summary><p>کلید برنزی برای صندوقچه چوبی، نقره‌ای برای صندوقچه سطح میانی و شیشه‌ای برای صندوقچه لوکس با آیتم سطح بالا استفاده می‌شود.</p></details>
    <details><summary>۵) توان کمکی چیست؟</summary><p>توان فقط برای کارهای کمکی مثل مرتب‌سازی یا جمع‌آوری یک‌جای محصولات است. تمام شدن آن جلوی ادغام دستی یا دریافت تکی محصول را نمی‌گیرد.</p></details>
    <details><summary>۶) بازی و پیشرفت من کجا ذخیره می‌شود؟</summary><p>در این بیلد، پیشرفت روی همین دستگاه ذخیره می‌شود. پاک کردن داده‌های برنامه ممکن است ذخیره را حذف کند. حساب کاربری و ذخیره ابری هنوز متصل نیست.</p></details>
  </div>`;
  openModal('راهنمای بازی', body, { action: 'help' });
}
function renderProfile() {
  const region = currentRegion();
  const body = `<div class="profile-summary"><span class="profile-avatar"><img src="assets/npcs/narges-happy.webp" alt="راهنمای شهرک"></span><div><b>سازنده شهرک</b><small>سطح ${formatFa(state.level)} · ${formatFa(state.xp)} / ${formatFa(xpToNext(state.level))} تجربه</small><small>${region.name}</small></div></div>
    <div class="stat-grid"><div class="stat-card"><small>ادغام موفق</small><b>${formatFa(state.merges)}</b></div><div class="stat-card"><small>سفارش تکمیل‌شده</small><b>${formatFa(state.ordersDone)}</b></div><div class="stat-card"><small>صندوقچه بازشده</small><b>${formatFa(state.chestsOpened)}</b></div><div class="stat-card"><small>مناطق بازسازی‌شده</small><b>${formatFa(state.regionsCompleted)}</b></div><div class="stat-card"><small>سکه کسب‌شده</small><b>${formatFa(state.stats.totalCoinsEarned)}</b></div><div class="stat-card"><small>آیتم ساخته‌شده</small><b>${formatFa(state.stats.totalItemsMade)}</b></div></div>`;
  openModal('پروفایل بازیکن', body, { action: 'profile' });
}
function showLevelUps(levelUps) {
  if (!levelUps?.length) return;
  playTone('levelup');
  const rewards = levelUps.map((x) => `سطح ${formatFa(x.level)}: ${formatFa(x.coins)} سکه و ${formatFa(x.gems)} الماس`).join('<br>');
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
    case 'chests': renderChests(); break;
    case 'daily': renderDaily(); break;
    case 'achievements': renderAchievements(); break;
    case 'season': renderSeason(); break;
    case 'settings': renderSettings(); break;
    case 'market': renderMarket(); break;
    default: break;
  }
}
function runAction(action, target) {
  switch (action) {
    case 'close': if (currentModal === 'tutorial') { clearTutorialHighlight(); saveState(); closeModal(); const resume = $('#tutorial-resume'); if (resume) resume.hidden = false; } else closeModal(); break;
    case 'home': closeModal(); activeNav('home'); break;
    case 'orders': renderOrders(); break;
    case 'mission': renderMission(); break;
    case 'regions': renderRegions(); break;
    case 'shop': renderShop(target.dataset.tab || shopTab); break;
    case 'shop-tab': renderShop(target.dataset.tab); break;
    case 'warehouse': renderWarehouse(); break;
    case 'warehouse-sort': warehouseSort = target.dataset.sort; renderWarehouse(); break;
    case 'settings': renderSettings(); break;
    case 'help': renderHelp(); break;
    case 'stamina-help': openModal('توان کمکی چیست؟', `<div class="help-list"><p>توان کمکی برای دو کار مصرف می‌شود: <b>مرتب‌سازی تخته</b> و <b>جمع‌آوری یک‌جای محصولات آماده کارگاه‌ها</b>.</p><div class="mission-requirement"><span>ظرفیت ذخیره</span><b>۵ واحد</b></div><div class="mission-requirement"><span>بازیابی خودکار</span><b>۱ واحد در هر ۵ دقیقه</b></div><p>ادغام دستی و دریافت محصول از هر کارگاه به‌صورت جداگانه رایگان است. پس از مصرف، لازم نیست کاری انجام بدهی؛ زمان‌سنج به‌طور خودکار توان را برمی‌گرداند.</p></div>`, { action: 'stamina-help' }); break;
    case 'tutorial-next': clearTutorialHighlight(); state.tutorial.paused = false; state.tutorial.step += 1; saveState(); renderTutorialStep(); break;
    case 'tutorial-pause': clearTutorialHighlight(); state.tutorial.paused = true; saveState(); closeModal(); const pausedResume = $('#tutorial-resume'); if (pausedResume) pausedResume.hidden = false; toast('آموزش مکث شد؛ هر زمان خواستی از نوار پایین ادامه بده.'); break;
    case 'tutorial-resume': { state.tutorial.paused = false; saveState(); const resume = $('#tutorial-resume'); if (resume) resume.hidden = true; renderTutorialStep(); break; }
    case 'tutorial-skip': clearTutorialHighlight(); state.tutorial.completed = true; state.tutorial.paused = false; state.tutorial.step = 0; saveState(); const resume = $('#tutorial-resume'); if (resume) resume.hidden = true; closeModal(); toast('هر زمان خواستی از تنظیمات، آموزش را دوباره اجرا کن.'); break;
    case 'tutorial-restart': closeModal(); state.tutorial.completed = false; state.tutorial.paused = false; const resumeTutorial = $('#tutorial-resume'); if (resumeTutorial) resumeTutorial.hidden = true; startTutorial(true); break;
    case 'set-theme': state.settings.theme = target.dataset.theme === 'dark' ? 'dark' : 'light'; applyTheme(); saveState(); renderSettings(); break;
    case 'profile': renderProfile(); break;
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
      if (!result.ok) toast(result.reason === 'funds' ? `موجودی کافی نیست؛ ${formatFa(result.cost)} ${result.currency === 'gems' ? 'الماس' : 'سکه'} نیاز داری.` : 'تولیدکننده آماده است.');
      else { playTone('reward'); toast(`زمان تولید با ${formatFa(result.cost)} ${result.currency === 'gems' ? 'الماس' : 'سکه'} کامل شد.`, 'gold'); }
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
        toast(`سفارش انجام شد؛ ${formatFa(result.reward.coins)} سکه دریافت کردی.`, 'gold');
        if (result.levelUps.length) showLevelUps(result.levelUps);
        if (result.completedRegion) toast(result.completedGame ? 'تبریک! هر شش منطقه شهرک آباد شد! 🏰' : 'یک منطقه تازه برای آبادانی باز شد!');
      }
      break;
    }
    case 'sort-board': {
      const result = sortBoard(state);
      if (!result.ok) toast(result.reason === 'stamina' ? 'برای مرتب‌سازی به توان کمکی نیاز داری.' : 'آیتم کافی برای مرتب‌سازی وجود ندارد.');
      else { selectedBoardIndex = null; toast(`${formatFa(result.count)} آیتم مرتب شد.`); playTone('tap'); }
      render(); break;
    }
    case 'upgrade-board': {
      const currency = target.dataset.currency || 'coins';
      const result = upgradeBoard(state, currency);
      if (!result.ok) toast(result.reason === 'funds' ? `برای گسترش به ${formatFa(result.cost)} ${result.currency === 'gems' ? 'الماس' : 'سکه'} نیاز داری.` : 'تخته به بیشترین اندازه رسیده است.');
      else { toast(`۷ خانه تازه با ${formatFa(result.cost)} ${result.currency === 'gems' ? 'الماس' : 'سکه'} باز شد.`, 'gold'); playTone('reward'); }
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
      else { playTone('chest'); render(); const reward = itemInfo(result.item); openModal('صندوقچه باز شد!', `<div class="chest-reveal ${target.dataset.type}"><div class="reveal-chest">${target.dataset.type === 'glass' ? '💠' : target.dataset.type === 'silver' ? '🪙' : '🧰'}</div><div class="reveal-sparkles">✦ ✧ ✦ ✧ ✦</div><b>${reward.emoji} ${reward.name}</b><small>آیتم سطح ${formatFa(reward.level)} به تخته اضافه شد.</small></div>`, { action: 'chests', footer: '<button class="primary-btn full-btn" data-action="chests">ادامه</button>' }); }
      break;
    }
    case 'shop-test-grant': {
      const result = grantDemoShopPack(target.dataset.pack);
      if (!result.ok) toast(result.reason === 'claimed' ? 'این پیشنهاد قبلاً دریافت شده یا دیگر در دسترس نیست.' : 'بسته آزمایشی معتبر نیست.');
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
      if (!result.ok) toast(result.reason === 'full' ? 'تخته پر است.' : result.reason === 'funds' ? `به ${formatFa(result.cost)} سکه نیاز داری.` : 'این زنجیره هنوز باز نشده است.');
      else { playTone('reward'); render(); renderMarket(); toast('آیتم پایه به تخته اضافه شد.'); }
      break;
    }
    case 'buy-cosmetic': {
      const result = purchaseCosmetic(state, target.dataset.cosmetic);
      if (!result.ok) toast(result.reason === 'funds' ? `به ${formatFa(result.cost)} الماس نیاز داری.` : 'این زینت‌آلات قبلاً دریافت شده است.');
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
    case 'restore': toast('پرداخت واقعی هنوز به کافه‌بازار یا مایکت متصل نشده؛ خرید آزمایشی محلی قابل بازیابی فروشگاهی نیست.'); break;
    case 'privacy': openModal('حریم خصوصی', '<div class="empty-state">این بیلد کاملاً آفلاین است و حساب کاربری، پرداخت یا ارسال اطلاعات به سرور ندارد. ذخیره بازی فقط روی همین دستگاه باقی می‌ماند.</div>'); break;
    case 'support': openModal('پشتیبانی', '<div class="empty-state">در نسخه انتشار، اطلاعات تماس و سامانه پشتیبانی رسمی در این بخش قرار می‌گیرد. این بیلد آزمایشی هنوز به پشتیبانی آنلاین متصل نیست.</div>'); break;
    case 'rate': toast('لینک امتیازدهی پس از انتشار در فروشگاه فعال می‌شود.'); break;
    case 'reset': {
      if (confirm('همه پیشرفت ذخیره‌شده پاک شود و بازی از ابتدا شروع شود؟')) {
        state = createInitialState(); selectedBoardIndex = null; closeModal(); activeNav('home'); render(); toast('شهرک تازه‌ای برای ساختن آماده است.');
      }
      break;
    }
    default: break;
  }
}

// One delegated router keeps dynamically rendered screens light and consistent.
document.addEventListener('click', (event) => {
  const actionTarget = event.target.closest('[data-action]');
  if (actionTarget) { event.preventDefault(); ensureAudio(); if (!state.settings.silent) startMusic(); runAction(actionTarget.dataset.action, actionTarget); return; }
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
  ensureAudio();
  if (!state.settings.silent && state.settings.music > 0) startMusic();
  const viewport = event.target.closest('.board-viewport');
  if (!viewport) return;
  activeBoardPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const cell = event.target.closest('.board-cell');
  if (activeBoardPointers.size === 1) {
    pointerGesture = cell ? { from: Number(cell.dataset.index), x: event.clientX, y: event.clientY, moved: false } : null;
    if (cell) { try { cell.setPointerCapture(event.pointerId); } catch { /* Optional WebView feature. */ } }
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
  if (Math.hypot(event.clientX - pointerGesture.x, event.clientY - pointerGesture.y) > 9) pointerGesture.moved = true;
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
  if (gesture.moved && targetCell) handleBoardDrop(gesture.from, Number(targetCell.dataset.index));
  else handleBoardTap(gesture.from);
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
  if (setting === 'silent') { state.settings.silentModeSet = true; if (state.settings.silent) { stopMusic(); } else { startMusic(); } }
  if (setting === 'music') { if (state.settings.music <= 0) stopMusic(); else startMusic(); }
  saveState();
});

function tick() {
  const now = Date.now();
  const staminaGain = syncStamina(state, now);
  const generated = syncGeneratorProduction(state, now);
  renderHud();
  renderGenerators();
  if (!state.settings.silent && (musicRegionIndex !== state.regionIndex || Date.now() >= musicNextSwitch)) startMusic();
  if (staminaGain || generated.some((x) => x.count > 0)) saveState();
}
function handleBack() {
  if (currentModal) closeModal();
  else if (selectedBoardIndex !== null) { selectedBoardIndex = null; renderBoard(); }
}
window.addEventListener('keydown', (event) => { if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); handleBack(); } });
window.addEventListener('gameback', handleBack);
window.__dreamtownCanHandleBack = () => Boolean(currentModal) || selectedBoardIndex !== null;
window.addEventListener('beforeunload', saveState);
window.addEventListener('pageshow', () => { if (!state.settings.silent) startMusic(); });
window.addEventListener('focus', () => { if (!state.settings.silent) startMusic(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) saveState(); else { syncGeneratorProduction(state); syncStamina(state); render(); if (!state.settings.silent) startMusic(); } });
window.addEventListener('offline', () => toast('اتصال اینترنت قطع شد؛ بازی آفلاین همچنان قابل اجراست.'));
window.addEventListener('online', () => toast('اتصال اینترنت برقرار شد.'));

applyTheme();
render();
activeNav('home');
const splashScreen = $('#splash-screen');
if (splashScreen) setTimeout(() => { splashScreen.classList.add('hide'); setTimeout(() => splashScreen.remove(), 420); }, 520);
if (!state.tutorial.completed && !state.tutorial.paused) setTimeout(() => startTutorial(false), 1050); else if ($('#tutorial-resume')) $('#tutorial-resume').hidden = !state.tutorial.paused;
startMusic();
timerHandle = setInterval(tick, 1000);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Offline cache unavailable:', error)));
}
