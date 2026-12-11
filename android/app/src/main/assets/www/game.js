export const COLS = 7;
export const START_ROWS = 6;
export const MAX_BOARD = 70;
export const START_COINS = 150_000;
export const START_GEMS = 12;
export const GENERATOR_COOLDOWN_MS = 180_000;
export const SAVE_VERSION = 5;

export const CHAINS = {
  wood: {
    name: 'چوب‌کاری', icon: '🪵', color: 'wood', unlockLevel: 1,
    items: [
      ['wood_1', 'چوب خام', '🪵'], ['wood_2', 'تخته ساده', '🪵'],
      ['wood_3', 'تخته صیقلی', '🪵'], ['wood_4', 'قاب پنجره', '🪟'],
      ['wood_5', 'درِ چوبی', '🚪'], ['wood_6', 'کمدچه چوبی', '🗄️'],
    ],
  },
  farm: {
    name: 'گندم و نان', icon: '🌾', color: 'farm', unlockLevel: 1,
    items: [
      ['farm_1', 'کیسه دانه گندم', '🛍️'], ['farm_2', 'جوانه گندم', '🌱'],
      ['farm_3', 'خوشه گندم', '🌾'], ['farm_4', 'کیسه آرد', '🛍️'],
      ['farm_5', 'خمیر نان', '🥣'], ['farm_6', 'سبد نان محلی', '🧺'],
    ],
  },
  decor: {
    name: 'گل و تزئینات', icon: '🌷', color: 'decor', unlockLevel: 2,
    items: [
      ['decor_1', 'جوانه گل', '🌱'], ['decor_2', 'گل تازه', '🌸'],
      ['decor_3', 'دسته‌گل رنگارنگ', '💐'], ['decor_4', 'گلدان گل', '🪴'],
      ['decor_5', 'فانوس طلایی', '🏮'], ['decor_6', 'آبنمای کوچک', '⛲'],
    ],
  },
  nature: {
    name: 'سنگ و آب', icon: '🪨', color: 'nature', unlockLevel: 3,
    items: [
      ['nature_1', 'سنگ رودخانه', '🪨'], ['nature_2', 'سنگ تراش‌خورده', '🧱'],
      ['nature_3', 'قطره زلال', '💧'], ['nature_4', 'کوزه آب', '🏺'],
      ['nature_5', 'چشمه کوچک', '⛲'], ['nature_6', 'نگین فیروزه', '🔷'],
    ],
  },
  kitchen: {
    name: 'خوراکی‌های محلی', icon: '🍲', color: 'kitchen', unlockLevel: 4, generatorUnlockLevel: 4,
    items: [
      ['kitchen_1', 'سبزی خشک معطر', '🌿'], ['kitchen_2', 'ادویه محلی', '🫙'],
      ['kitchen_3', 'چاشنی خانگی', '🥣'], ['kitchen_4', 'ترشی خانگی', '🥒'],
      ['kitchen_5', 'سبد خوراکی', '🧺'], ['kitchen_6', 'سینی غذای محلی', '🍽️'],
    ],
  },
  craft: {
    name: 'هنرهای دستی', icon: '🧵', color: 'craft', unlockLevel: 6, generatorUnlockLevel: 6,
    items: [
      ['craft_1', 'کاموای رنگی', '🧶'], ['craft_2', 'پارچه نقش‌دار', '🧵'],
      ['craft_3', 'گلدوزی سنتی', '🪡'], ['craft_4', 'کیف دست‌دوز', '👜'],
      ['craft_5', 'جعبه خاتم‌کاری', '🎁'], ['craft_6', 'صندوقچه خاتم‌کاری', '🎁'],
    ],
  },
};

export const REGIONS = [
  { id: 'bazaar', name: 'بازار قدیمی', subtitle: 'کوچه‌های گرم و آجری', emoji: '🏘️', level: 1, goal: 3, palette: 'sand', story: 'با کمک هم بازار قدیمی را دوباره زنده می‌کنیم.', builds: ['بازسازی دکان نرگس‌خانم', 'سنگ‌فرش گذر بازار', 'نصب فانوس‌های مسی'] },
  { id: 'garden', name: 'باغ ایرانی', subtitle: 'حوض فیروزه‌ای و سروها', emoji: '🌳', level: 3, goal: 5, palette: 'mint', story: 'وقت آن رسیده باغی پر از عطر بهارنارنج بسازیم.', builds: ['ساخت حوض مرکزی', 'کاشت سروهای بلند', 'آلاچیق چهارفصل', 'باغ گل‌های رنگارنگ', 'پل کوچک روی جوی آب'] },
  { id: 'mountain', name: 'دهکده کوهستانی شمال', subtitle: 'خانه‌های چوبی و مه صبحگاهی', emoji: '🏡', level: 5, goal: 6, palette: 'pine', story: 'خانه‌های چوبی چشم‌انتظار دست‌های هنرمند تو هستند.', builds: ['خانه چوبی', 'پل روی رودخانه', 'آسیاب قدیمی', 'مسیر جنگلی', 'کلبه نگهبان', 'آبشار دهکده'] },
  { id: 'desert', name: 'واحه کویری', subtitle: 'نخل‌ها و قنات زلال', emoji: '🌴', level: 7, goal: 7, palette: 'gold', story: 'در دل کویر، واحه‌ای پر از زندگی می‌سازیم.', builds: ['دهانه قنات', 'سایه‌بان نخلستان', 'کاروانسرای کوچک', 'آب‌انبار', 'بازارچه ادویه', 'باغ خرما', 'میدانچه کویر'] },
  { id: 'coast', name: 'روستای ساحلی خزر', subtitle: 'قایق‌های چوبی و موج‌های آرام', emoji: '⛵', level: 9, goal: 8, palette: 'blue', story: 'صدای موج‌ها، موسیقی تازه شهرک ماست.', builds: ['اسکله چوبی', 'قایق ماهیگیری', 'خانه ساحلی', 'فانوس دریایی', 'بازار ماهی', 'باغ نارنج', 'مسیر ساحل', 'میدان موج‌ها'] },
  { id: 'palace', name: 'قصر رویایی', subtitle: 'معماری خیال‌انگیز ایرانی', emoji: '🏰', level: 12, goal: 10, palette: 'violet', story: 'آخرین فصل شهرک؛ جایی که رویاها شکل می‌گیرند.', builds: ['دروازه فیروزه‌ای', 'باغ آینه', 'تالار آفتاب', 'حوض پرنیان', 'ایوان بلند', 'برج ساعت', 'باغ پرندگان', 'پل زرین', 'تالار موسیقی', 'قصر رویایی'] },
];

export const NPCS = [
  { name: 'نرگس خانم', face: '👵🏻', happy: '😊', surprised: '😮', line: 'برای ویترین مغازه‌ام یه وسیله چوبی قشنگ می‌خوام؛ کمکم می‌کنی؟' },
  { name: 'آرمان', face: '🧑🏻‍🌾', happy: '😄', surprised: '🤩', line: 'می‌خوام باغچه رو برای بهار آماده کنم؛ چندتا محصول تازه لازم دارم.' },
  { name: 'عمو رحیم', face: '👨🏻‍🦳', happy: '😁', surprised: '😲', line: 'نیمکت‌های بازار تعمیر می‌خوان؛ چند تکه چوب محکم لازم دارم.' },
  { name: 'رها', face: '👧🏻', happy: '🥰', surprised: '😯', line: 'برای جشن کوچیکمون چندتا گل خوش‌رنگ می‌خوام.' },
  { name: 'خانم مهتاب', face: '👩🏻', happy: '😊', surprised: '✨', line: 'مهمون دارم؛ می‌خوام یه سبد نون تازه و خوش‌عطر براشون آماده کنم.' },
  { name: 'استاد بهرام', face: '👨🏻‍🔧', happy: '🙂', surprised: '😮', line: 'برای تعمیر کارگاه به چند قطعه چوبی خوش‌ساخت نیاز دارم.' },
];

function compatibleOrderNpcIndices(chain, level) {
  if (chain === 'wood') return [0, 2, 5];
  if (chain === 'farm') return level >= 4 ? [4] : [1];
  if (chain === 'decor') return [0, 3];
  if (chain === 'nature') return [1, 2];
  if (chain === 'kitchen') return [1, 4];
  if (chain === 'craft') return [0, 3, 5];
  return [0];
}

function orderNpc(chain, level, seed = 0) {
  const choices = compatibleOrderNpcIndices(chain, level);
  return NPCS[choices[Math.abs(seed) % choices.length]];
}

function orderNpcLine(npc, chain, level, seed = 0, extra = null) {
  if (chain === 'farm' && npc.name === 'خانم مهتاب') {
    if (level === 4) return 'امشب مهمون دارم؛ برای نون خونگی به یه بسته آرد تازه نیاز دارم.';
    if (level === 5) return 'می‌خوام برای مهمونام نون خونگی بپزم؛ یه خمیر نون خوب لازم دارم.';
    return 'مهمون‌های عزیزم قراره بیان؛ یه سبد نون محلی تازه می‌خوام تا با دست‌پخت خودمون ازشون پذیرایی کنیم.';
  }
  const lines = {
    farm: [
      'برای باغچه‌ی شهرک چندتا محصول تازه لازم دارم؛ می‌خوام سفره‌مون رنگین باشه.',
      'دارم برای بازارچه خوراکی آماده می‌کنم؛ محصولات باغچه‌ات به کارم میاد.',
      'محصولات تازه‌ات همیشه عطر خوبی دارن؛ این بار هم روی کمکت حساب کردم.',
    ],
    wood: npc.name === 'نرگس خانم'
      ? ['ویترین مغازه‌ام خالی شده؛ یه وسیله چوبی خوش‌ساخت می‌خوام.', 'برای دکور تازه مغازه دنبال کار چوبی قشنگم؛ کمکم می‌کنی؟', 'یه سفارش خاص برای ویترین دارم؛ چوب‌کاری تمیز و خوش‌طرح لازممه.']
      : npc.name === 'عمو رحیم'
        ? ['نیمکت‌های بازار لق شدن؛ چند قطعه چوب محکم برای تعمیرشون لازم دارم.', 'کارگاه قدیمی رو مرتب می‌کنم؛ این بار چوب مرغوب لازم دارم.', 'برای گذر بازار یه کار چوبی تازه در نظر گرفتم؛ روی مهارتت حساب می‌کنم.']
        : ['برای تعمیر کارگاه چند قطعه چوبی محکم و سالم لازم دارم.', 'یه سفارش نجاری تازه دارم؛ از کارگاهت محصول خوش‌ساخت می‌خوام.', 'چوب‌کاری این منطقه باید جان تازه بگیره؛ کمکم می‌کنی؟'],
    decor: npc.name === 'رها'
      ? ['برای جشن کوچیکمون چندتا گل و وسیله رنگارنگ می‌خوام.', 'می‌خوام میدانچه رو برای جشن آماده کنم؛ چندتا تزئین قشنگ لازم دارم.', 'یه گوشه دنج برای جشن درست می‌کنیم؛ گل‌های تو خیلی به کارمون میان.']
      : ['می‌خوام ویترین مغازه رو با چندتا وسیله قشنگ تازه کنم.', 'برای باغچه دنبال تزئین تازه‌ام؛ این سفارش رو به تو می‌سپارم.', 'چندتا وسیله خوش‌رنگ برای جشن محله لازم داریم.'],
    nature: npc.name === 'عمو رحیم'
      ? ['جوی آب کنار بازار به رسیدگی نیاز داره؛ چندتا سنگ تراش‌خورده لازم دارم.', 'می‌خوام آب‌نما رو تعمیر کنم؛ مصالح طبیعی خوبی لازم دارم.', 'برای مسیر کنار رودخانه چند قطعه سنگ و وسیله طبیعی می‌خوام.']
      : ['می‌خوام باغچه و حوض شهرک رو مرتب کنم؛ چندتا وسیله طبیعی لازم دارم.', 'برای آب‌نمای محله یه سفارش تازه دارم؛ روی کمکت حساب می‌کنم.', 'چشمه شهرک باید زیباتر بشه؛ چندتا محصول طبیعی لازم دارم.'],
    kitchen: ['برای بازارچه محلی خوراکی تازه آماده می‌کنم؛ از آشپزخانه‌ات کمک می‌خوام.', 'عطر ادویه‌های شهرک پیچیده؛ چند محصول خوش‌طعم لازم دارم.', 'برای دورهمی همسایه‌ها سفره می‌چینم؛ سفارش خوراکی دارم.'],
    craft: ['برای جشن شهرک دنبال یک اثر دست‌ساز ایرانی هستم؛ به هنرت اعتماد دارم.', 'کارگاه صنایع دستی به محصول تازه نیاز داره؛ این سفارش رو می‌سپارم به تو.', 'می‌خوام ویترین هنرهای محلی رو کامل کنم؛ چند کار ظریف لازم دارم.'],
  };
  let line = (lines[chain] || lines.wood)[Math.abs(seed) % 3];
  if (extra) line += ` در کنارش ${itemInfo({ chain: extra.chain, level: extra.level })?.name || 'یک محصول دیگر'} هم لازم دارم.`;
  return line;
}

const clone = (value) => JSON.parse(JSON.stringify(value));
const emptyBoard = (size = COLS * START_ROWS) => Array(size).fill(null);
const makeItem = (chain, level, serial) => ({ id: `${chain}-${level}-${serial}`, chain, level });
export const itemInfo = (item) => {
  if (!item || !CHAINS[item.chain] || !Number.isInteger(item.level)) return null;
  const row = CHAINS[item.chain].items[item.level - 1];
  return row ? { id: row[0], name: row[1], emoji: row[2], chain: item.chain, level: item.level } : null;
};

// The cash economy is calibrated around roughly 1,000,000 toman per active hour.
// Item values rise by chain craftsmanship and merge tier, then receive a modest player-level factor.
const ITEM_BASE_VALUES = { wood: 14_000, farm: 12_000, decor: 16_000, nature: 17_000, kitchen: 19_000, craft: 23_000 };
const ITEM_LEVEL_MULTIPLIERS = [1, 1.65, 2.7, 4.4, 7.2, 11.8];
export function itemMarketValue(chain, level, playerLevel = 1) {
  if (!ITEM_BASE_VALUES[chain] || !Number.isInteger(level) || level < 1 || level > 6) return 0;
  const levelFactor = 1 + Math.min(1.2, Math.max(0, playerLevel - 1) * 0.025);
  return Math.round(ITEM_BASE_VALUES[chain] * ITEM_LEVEL_MULTIPLIERS[level - 1] * levelFactor / 100) * 100;
}
export function baseItemPrice(state, chain) {
  if (!ITEM_BASE_VALUES[chain]) return 0;
  const chainIndex = Object.keys(CHAINS).indexOf(chain);
  // Base-item market is a convenience premium, never a profitable order-arbitrage loop.
  const price = ITEM_BASE_VALUES[chain] * 4 + chainIndex * 5_000 + Math.min(30_000, state.level * 1_000);
  return Math.ceil(price / 1_000) * 1_000;
}

function put(board, item, preferred = -1) {
  const index = preferred >= 0 && preferred < board.length && !board[preferred] ? preferred : board.indexOf(null);
  if (index < 0) return false;
  board[index] = item;
  return true;
}

function makeGenerator(label, emoji, cooldown, now, stored = 0) {
  return { label, emoji, readyAt: now, cooldown, count: 0, stored, maxStored: 4 };
}

export function createInitialState(now = Date.now()) {
  const board = emptyBoard();
  let serial = 1;
  [
    ['wood', 1], ['wood', 1], ['wood', 1], ['wood', 1],
    ['farm', 1], ['farm', 1], ['farm', 1], ['farm', 1],
    ['decor', 1], ['decor', 1], ['nature', 1], ['nature', 1],
  ].forEach(([chain, level], i) => { board[[8, 9, 10, 11, 15, 16, 17, 18, 22, 23, 24, 25][i]] = makeItem(chain, level, serial++); });
  const state = {
    version: SAVE_VERSION,
    board,
    boardRows: START_ROWS,
    inventory: [],
    inventoryCapacity: 30,
    coins: START_COINS,
    gems: START_GEMS,
    keys: { bronze: 2, silver: 0, glass: 0 },
    level: 1,
    xp: 0,
    merges: 0,
    ordersDone: 0,
    chestsOpened: 0,
    serial,
    selected: null,
    generators: {
      wood: makeGenerator('کارگاه نجاری', '🪚', GENERATOR_COOLDOWN_MS, now, 0),
      farm: makeGenerator('مزرعه گندم', '🌾', GENERATOR_COOLDOWN_MS * 1.15, now, 0),
      decor: makeGenerator('گلخانه', '🌷', GENERATOR_COOLDOWN_MS * 1.3, now, 0),
      nature: makeGenerator('کارگاه سنگ‌تراشی', '🪨', GENERATOR_COOLDOWN_MS * 1.45, now, 0),
      kitchen: makeGenerator('آشپزخانه محلی', '🍲', GENERATOR_COOLDOWN_MS * 1.55, now, 0),
      craft: makeGenerator('کارگاه هنردستی', '🧵', GENERATOR_COOLDOWN_MS * 1.7, now, 0),
    },
    stamina: { value: 5, max: 5, regenMs: 5 * 60_000, readyAt: now + 5 * 60_000 },
    orders: [],
    regionIndex: 0,
    regionProgress: 0,
    renovationCycle: 0,
    discoveredItems: ['wood_1', 'farm_1', 'decor_1', 'nature_1'],
    collections: { wood: false, farm: false, decor: false, nature: false, kitchen: false, craft: false },
    regionsCompleted: 0,
    allRegionsCompleted: false,
    daily: { nextDay: 1, lastClaim: null, eventClaims: [] },
    achievementsClaimed: [],
    cosmetics: { unlocked: ['default'], active: 'default' },
    profile: { avatarId: 'boy-child', photoData: '' },
    season: { anchorAt: now, startedAt: now, index: 0, xp: 0, claimedFree: [], claimedPremium: [], premium: false },
    settings: { music: 32, sfx: 65, silent: false, silentModeSet: false, notifications: false, notificationAsked: false, theme: 'light' },
    testShop: { starter: false, purchases: [] },
    stats: { totalCoinsEarned: 0, totalItemsMade: 0, totalGemsEarned: 0, totalPlayMs: 0, lastActiveAt: now },
    tutorial: { completed: false, step: 0, paused: false },
    createdAt: now,
  };
  state.orders = [
    { id: 'welcome-1', npc: clone(NPCS[0]), requires: [{ chain: 'wood', level: 2, qty: 1 }], reward: { coins: 90_000, xp: 20, gems: 0, keys: {} }, delivered: false },
    { id: 'welcome-2', npc: clone(NPCS[1]), requires: [{ chain: 'farm', level: 2, qty: 1 }], reward: { coins: 85_000, xp: 18, gems: 0, keys: {} }, delivered: false },
  ];
  return state;
}

export function xpToNext(level) { return 50 + Math.max(0, level - 1) * 28; }
export function boardCount(state) { return state.board.filter(Boolean).length; }
export function boardSpace(state) { return state.board.filter((x) => !x).length; }
export function countItems(state, chain, level) {
  return state.board.filter((x) => x?.chain === chain && x.level === level).length + state.inventory.filter((x) => x?.chain === chain && x.level === level).length;
}

function levelUpRewards(state) {
  const levelUps = [];
  while (state.xp >= xpToNext(state.level)) {
    state.xp -= xpToNext(state.level);
    state.level += 1;
    for (const [chain, info] of Object.entries(CHAINS)) {
      if (info.generatorUnlockLevel === state.level && state.generators?.[chain]) {
        state.generators[chain].stored = 0;
        state.generators[chain].readyAt = Date.now() + state.generators[chain].cooldown;
      }
    }
    const coins = 25_000 + state.level * 5_000;
    state.coins += coins;
    state.stats.totalCoinsEarned += coins;
    state.gems += 2;
    state.stats.totalGemsEarned += 2;
    if (state.level % 4 === 0) state.keys.silver += 1;
    levelUps.push({ level: state.level, coins, gems: 2 });
  }
  return levelUps;
}

export function addXp(state, amount, source = 'game') {
  if (!Number.isFinite(amount) || amount <= 0) return [];
  syncSeason(state, Date.now());
  state.xp += Math.floor(amount);
  if (source !== 'season') state.season.xp += Math.floor(amount);
  return levelUpRewards(state);
}

function recordDiscovered(state, item) {
  const id = itemInfo(item)?.id;
  if (!id) return;
  if (!Array.isArray(state.discoveredItems)) state.discoveredItems = [];
  if (!state.discoveredItems.includes(id)) state.discoveredItems.push(id);
}

export function mergeAt(state, from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to || from < 0 || to < 0 || from >= state.board.length || to >= state.board.length) return { ok: false, reason: 'invalid' };
  const a = state.board[from], b = state.board[to];
  if (!a || !b) return { ok: false, reason: 'empty' };
  if (a.chain !== b.chain || a.level !== b.level) return { ok: false, reason: 'different' };
  const maxLevel = CHAINS[a.chain]?.items.length ?? 0;
  if (a.level >= maxLevel) return { ok: false, reason: 'max' };
  state.board[from] = null;
  state.board[to] = makeItem(a.chain, a.level + 1, state.serial++);
  recordDiscovered(state, state.board[to]);
  const collectionUnlocked = state.board[to].level === maxLevel && !state.collections?.[a.chain];
  if (collectionUnlocked) state.collections[a.chain] = true;
  state.merges += 1;
  state.stats.totalItemsMade += 1;
  const xp = 2 + a.level * 2;
  const levelUps = addXp(state, xp);
  return { ok: true, item: state.board[to], xp, levelUps, collectionUnlocked };
}

export function syncGeneratorProduction(state, now = Date.now()) {
  const produced = [];
  for (const [chain, generator] of Object.entries(state.generators)) {
    if (!generator || !Number.isFinite(generator.readyAt)) continue;
    if ((CHAINS[chain]?.generatorUnlockLevel || 1) > state.level) continue;
    if (now < generator.readyAt) continue;
    const cycles = Math.floor((now - generator.readyAt) / generator.cooldown) + 1;
    const before = generator.stored || 0;
    generator.stored = Math.min(generator.maxStored || 4, before + cycles);
    generator.readyAt += cycles * generator.cooldown;
    produced.push({ chain, count: generator.stored - before });
  }
  return produced;
}

export function spawnFromGenerator(state, chain, now = Date.now()) {
  const generator = state.generators[chain];
  if (!generator) return { ok: false, reason: 'missing' };
  if ((CHAINS[chain]?.generatorUnlockLevel || 1) > state.level) return { ok: false, reason: 'locked' };
  syncGeneratorProduction(state, now);
  if ((generator.stored || 0) <= 0) return { ok: false, reason: 'cooldown', remaining: Math.max(0, generator.readyAt - now) };
  const index = state.board.indexOf(null);
  if (index < 0) return { ok: false, reason: 'full' };
  state.board[index] = makeItem(chain, 1, state.serial++);
  recordDiscovered(state, state.board[index]);
  generator.stored -= 1;
  generator.count += 1;
  state.stats.totalItemsMade += 1;
  return { ok: true, index, remainingStored: generator.stored };
}

export function speedUpGenerator(state, chain, now = Date.now(), currency = 'coins') {
  const generator = state.generators[chain];
  if (!generator) return { ok: false, reason: 'missing' };
  if ((CHAINS[chain]?.generatorUnlockLevel || 1) > state.level) return { ok: false, reason: 'locked' };
  syncGeneratorProduction(state, now);
  if ((generator.stored || 0) > 0) return { ok: false, reason: 'ready' };
  const remaining = Math.max(0, generator.readyAt - now);
  if (remaining <= 0) return { ok: false, reason: 'ready' };
  const cost = currency === 'gems' ? Math.max(1, Math.ceil(remaining / 120_000)) : Math.max(10_000, Math.ceil(remaining / 60_000) * 10_000);
  const wallet = currency === 'gems' ? 'gems' : 'coins';
  if (state[wallet] < cost) return { ok: false, reason: 'funds', cost, currency: wallet };
  state[wallet] -= cost;
  generator.readyAt = now + generator.cooldown;
  generator.stored = Math.min(generator.maxStored || 4, (generator.stored || 0) + 1);
  return { ok: true, cost, currency: wallet };
}

function boardSignature(board) {
  return JSON.stringify(board.map((item) => item ? [String(item.id || ''), item.chain, item.level] : null));
}

export function sortBoard(state) {
  const before = boardSignature(state.board);
  if (state.lastSortSignature === before) {
    return { ok: true, count: state.board.filter(Boolean).length, alreadySorted: true, consumed: false };
  }

  const chainOrder = Object.keys(CHAINS);
  const items = state.board.filter(Boolean);
  if (items.length < 2) return { ok: false, reason: 'fewItems' };

  items.sort((a, b) => chainOrder.indexOf(a.chain) - chainOrder.indexOf(b.chain) || a.level - b.level);
  const nextBoard = [...items, ...Array(state.board.length - items.length).fill(null)];
  const changed = boardSignature(nextBoard) !== before;
  if (!changed) {
    state.lastSortSignature = before;
    return { ok: true, count: items.length, alreadySorted: true, consumed: false };
  }
  if (state.stamina.value <= 0) return { ok: false, reason: 'stamina' };

  state.board = nextBoard;
  state.lastSortSignature = boardSignature(state.board);
  state.stamina.value -= 1;
  if (state.stamina.value < state.stamina.max && state.stamina.readyAt <= Date.now()) {
    state.stamina.readyAt = Date.now() + state.stamina.regenMs;
  }
  return { ok: true, count: items.length, alreadySorted: false, consumed: true };
}

export function collectAllGenerators(state, now = Date.now()) {
  if (state.stamina.value <= 0) return { ok: false, reason: 'stamina' };
  syncGeneratorProduction(state, now);
  const ready = Object.entries(state.generators).filter(([chain, g]) => (CHAINS[chain]?.generatorUnlockLevel || 1) <= state.level && (g.stored || 0) > 0);
  if (!ready.length) return { ok: false, reason: 'none' };
  const capacity = boardSpace(state);
  if (capacity <= 0) return { ok: false, reason: 'full' };
  let made = 0;
  for (const [chain, g] of ready) {
    while (g.stored > 0 && made < capacity) {
      const index = state.board.indexOf(null);
      if (index < 0) break;
      state.board[index] = makeItem(chain, 1, state.serial++);
      recordDiscovered(state, state.board[index]);
      g.stored -= 1;
      g.count += 1;
      state.stats.totalItemsMade += 1;
      made += 1;
    }
    if (made >= capacity) break;
  }
  if (made) {
    state.stamina.value -= 1;
    if (state.stamina.value < state.stamina.max && state.stamina.readyAt <= now) state.stamina.readyAt = now + state.stamina.regenMs;
  }
  return made ? { ok: true, made } : { ok: false, reason: 'full' };
}

export function syncStamina(state, now = Date.now()) {
  if (state.stamina.value >= state.stamina.max) { state.stamina.readyAt = now + state.stamina.regenMs; return 0; }
  if (now < state.stamina.readyAt) return 0;
  const cycles = Math.floor((now - state.stamina.readyAt) / state.stamina.regenMs) + 1;
  const gained = Math.min(cycles, state.stamina.max - state.stamina.value);
  state.stamina.value += gained;
  state.stamina.readyAt += gained * state.stamina.regenMs;
  return gained;
}

function removeRequiredItem(state, chain, level) {
  let index = state.board.findIndex((x) => x?.chain === chain && x.level === level);
  if (index >= 0) { state.board[index] = null; return true; }
  index = state.inventory.findIndex((x) => x?.chain === chain && x.level === level);
  if (index >= 0) { state.inventory.splice(index, 1); return true; }
  return false;
}

export function canFulfillOrder(state, order) {
  if (!order?.requires?.length) return false;
  const needed = new Map();
  for (const req of order.requires) {
    const key = `${req.chain}:${req.level}`;
    needed.set(key, (needed.get(key) || 0) + req.qty);
  }
  return [...needed].every(([key, qty]) => {
    const [chain, level] = key.split(':');
    return countItems(state, chain, Number(level)) >= qty;
  });
}

export function createOrder(state, id = `order-${state.serial++}`) {
  const chainKeys = Object.keys(CHAINS).filter((key) => CHAINS[key].unlockLevel <= state.level);
  const accessible = chainKeys.length ? chainKeys : ['wood', 'farm'];
  const seed = (state.ordersDone + state.orders.length + state.serial) >>> 0;
  const chain = accessible[seed % accessible.length];
  const maxLevel = Math.min(6, 2 + Math.floor(Math.max(0, state.level - 1) / 3));
  let level = 2 + (seed % Math.max(1, maxLevel - 1));
  if (chain === 'farm' && level < 4 && state.level >= 4 && seed % 2 === 0) level = 4;
  const qty = level >= 4 ? 1 : (seed % 4 === 0 ? 2 : 1);
  const requires = [{ chain, level, qty }];
  // From level 4 onward, some residents place a two-part request.
  // Both ingredients always come from already-unlocked chains.
  const secondaryEligible = accessible.filter((key) => key !== chain);
  if (state.level >= 4 && secondaryEligible.length && seed % 3 === 0 && !(chain === 'farm' && level >= 4)) {
    const secondChain = secondaryEligible[(seed + 1) % secondaryEligible.length];
    const secondLevel = Math.max(2, Math.min(maxLevel, 2 + ((seed + 2) % Math.max(1, maxLevel - 1))));
    requires.push({ chain: secondChain, level: secondLevel, qty: 1 });
  }
  const npc = orderNpc(chain, level, state.ordersDone + state.orders.length + seed);
  const npcData = { ...clone(npc), line: orderNpcLine(npc, chain, level, seed, requires[1] || null) };
  const requestedValue = requires.reduce((sum, req) => sum + itemMarketValue(req.chain, req.level, state.level) * req.qty, 0);
  const levelFactor = 1 + Math.min(1.2, Math.max(0, state.level - 1) * 0.025);
  const streakBonus = Math.min(50_000, Math.floor(state.ordersDone / 10) * 5_000);
  const coins = Math.round((82_000 + requestedValue * 0.72 + streakBonus + (requires.length > 1 ? 18_000 : 0)) * levelFactor / 1_000) * 1_000;
  const reward = { coins, xp: 16 + level * 7 + (requires.length > 1 ? 8 : 0) + (state.renovationCycle || 0) * 2, gems: state.ordersDone % 6 === 5 ? 1 : 0, keys: {} };
  if (state.ordersDone > 0 && state.ordersDone % 5 === 4) reward.keys.bronze = 1;
  return { id, npc: npcData, requires, reward, delivered: false };
}

export function fulfillOrder(state, orderId) {
  const order = state.orders.find((x) => x.id === orderId);
  if (!order) return { ok: false, reason: 'missing' };
  if (!canFulfillOrder(state, order)) return { ok: false, reason: 'items' };
  for (const req of order.requires) for (let i = 0; i < req.qty; i++) removeRequiredItem(state, req.chain, req.level);
  const paidReward = clone(order.reward);
  const activeCosmetic = state.cosmetics?.active || 'default';
  if (activeCosmetic === 'lantern') paidReward.coins = Math.round(paidReward.coins * 1.03 / 100) * 100;
  if (activeCosmetic === 'turquoise') paidReward.xp = Math.round(paidReward.xp * 1.05);
  if (activeCosmetic === 'seasonal') { paidReward.coins = Math.round(paidReward.coins * 1.02 / 100) * 100; paidReward.xp += 1; }
  state.coins += paidReward.coins;
  state.stats.totalCoinsEarned += paidReward.coins;
  state.gems += paidReward.gems || 0;
  state.stats.totalGemsEarned += paidReward.gems || 0;
  for (const [key, count] of Object.entries(order.reward.keys || {})) state.keys[key] = (state.keys[key] || 0) + count;
  const levelUps = addXp(state, paidReward.xp);
  state.ordersDone += 1;
  state.orders = state.orders.filter((x) => x.id !== orderId);
  const activeGoal = REGIONS[state.regionIndex].goal;
  const reachedRegionGoal = state.regionProgress < activeGoal && state.regionProgress + 1 >= activeGoal;
  state.regionProgress = Math.min(activeGoal, state.regionProgress + 1);
  let completedCycle = false;
  if (reachedRegionGoal) {
    state.gems += 5;
    state.stats.totalGemsEarned += 5;
    state.keys.silver += 1;
    if (state.regionIndex < REGIONS.length - 1) {
      state.regionsCompleted = Math.min(REGIONS.length, state.regionsCompleted + 1);
      state.regionIndex += 1;
      state.regionProgress = 0;
    } else if (!state.allRegionsCompleted) {
      state.regionsCompleted = REGIONS.length;
      state.allRegionsCompleted = true;
      state.regionProgress = 0;
      completedCycle = true;
    } else {
      // The palace becomes a repeatable renovation chapter after the main story.
      state.renovationCycle = (state.renovationCycle || 0) + 1;
      state.regionProgress = 0;
      const bonus = 75_000 + Math.min(200_000, state.renovationCycle * 10_000);
      state.coins += bonus;
      state.stats.totalCoinsEarned += bonus;
      if (state.renovationCycle % 2 === 0) {
        state.gems += 2;
        state.stats.totalGemsEarned += 2;
      }
      completedCycle = true;
    }
  }
  while (state.orders.length < 3) state.orders.push(createOrder(state));
  if (state.ordersDone % 3 === 0) state.keys.bronze += 1;
  if (state.ordersDone % 7 === 0) state.keys.silver += 1;
  return { ok: true, reward: paidReward, levelUps, completedRegion: reachedRegionGoal, completedGame: state.allRegionsCompleted && state.renovationCycle === 0, completedCycle };
}

export function moveToWarehouse(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= state.board.length || !state.board[index]) return { ok: false, reason: 'empty' };
  if (state.inventory.length >= state.inventoryCapacity) return { ok: false, reason: 'full' };
  state.inventory.push(state.board[index]);
  state.board[index] = null;
  return { ok: true };
}

export function returnFromWarehouse(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= state.inventory.length) return { ok: false, reason: 'missing' };
  const slot = state.board.indexOf(null);
  if (slot < 0) return { ok: false, reason: 'boardFull' };
  state.board[slot] = state.inventory.splice(index, 1)[0];
  return { ok: true, slot };
}

const CHEST_REWARDS = {
  bronze: [['wood', 1], ['farm', 1], ['decor', 1], ['nature', 1], ['wood', 2], ['farm', 2], ['decor', 2]],
  silver: [['wood', 3], ['farm', 3], ['decor', 3], ['nature', 3], ['kitchen', 3], ['craft', 3], ['wood', 4], ['farm', 4]],
  glass: [['wood', 5], ['farm', 5], ['decor', 5], ['nature', 5], ['kitchen', 5], ['craft', 5], ['wood', 6], ['farm', 6], ['decor', 6], ['nature', 6], ['kitchen', 6], ['craft', 6]],
};
export function openChest(state, type) {
  const boardSlot = state.board.indexOf(null);
  if (boardSlot < 0) return { ok: false, reason: 'full' };
  if (!Object.hasOwn(CHEST_REWARDS, type)) return { ok: false, reason: 'invalid' };
  if ((state.keys[type] || 0) <= 0) return { ok: false, reason: 'key' };
  state.keys[type] -= 1;
  const options = CHEST_REWARDS[type].filter(([chain]) => CHAINS[chain].unlockLevel <= state.level);
  const [chain, level] = options[(state.chestsOpened * 3 + state.ordersDone) % options.length];
  const rewardItem = makeItem(chain, level, state.serial++);
  state.board[boardSlot] = rewardItem;
  recordDiscovered(state, rewardItem);
  state.chestsOpened += 1;
  if (type === 'glass') {
    state.gems += 1;
    state.stats.totalGemsEarned += 1;
  }
  return { ok: true, item: rewardItem, items: [rewardItem], index: boardSlot };
}

function dateKey(now) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function claimDailyReward(state, now = Date.now()) {
  const date = dateKey(now);
  if (state.daily.lastClaim === date) return { ok: false, reason: 'claimed' };
  const day = Math.min(7, state.daily.nextDay);
  const rewards = [
    { coins: 35_000 }, { coins: 50_000 }, { bronze: 1 }, { gems: 2 },
    { coins: 75_000, bronze: 1 }, { silver: 1 }, { gems: 5, bronze: 1 },
  ];
  const reward = rewards[day - 1];
  state.coins += reward.coins || 0;
  state.stats.totalCoinsEarned += reward.coins || 0;
  state.gems += reward.gems || 0;
  state.stats.totalGemsEarned += reward.gems || 0;
  state.keys.bronze += reward.bronze || 0;
  state.keys.silver += reward.silver || 0;
  state.daily.lastClaim = date;
  state.daily.nextDay = day === 7 ? 1 : day + 1;
  return { ok: true, day, reward: clone(reward) };
}

export function syncSeason(state, now = Date.now()) {
  const period = 28 * 86_400_000;
  const anchor = Number.isFinite(state.season.anchorAt) ? state.season.anchorAt : state.season.startedAt;
  const currentIndex = Math.max(0, Math.floor((now - anchor) / period));
  if (currentIndex > (state.season.index || 0)) {
    state.season.index = currentIndex;
    state.season.startedAt = anchor + currentIndex * period;
    state.season.xp = 0;
    state.season.claimedFree = [];
    state.season.claimedPremium = [];
    state.season.premium = false;
  }
  return state.season.index || 0;
}

export function getSeasonProgress(state, now = Date.now()) {
  const season = syncSeason(state, now);
  const days = Math.max(0, Math.floor((now - state.season.startedAt) / 86_400_000));
  return { season, day: Math.min(28, days + 1), xp: state.season.xp, tier: Math.min(10, Math.floor(state.season.xp / 120)), nextTierXp: (Math.min(10, Math.floor(state.season.xp / 120)) + 1) * 120 };
}

export function claimSeasonReward(state, tier, premium = false) {
  syncSeason(state, Date.now());
  if (!Number.isInteger(tier) || tier < 1 || tier > 10) return { ok: false, reason: 'invalid' };
  const key = premium ? 'claimedPremium' : 'claimedFree';
  if (premium && !state.season.premium) return { ok: false, reason: 'locked' };
  if (state.season.xp < tier * 120) return { ok: false, reason: 'notReady' };
  if (state.season[key].includes(tier)) return { ok: false, reason: 'claimed' };
  state.season[key].push(tier);
  const reward = premium ? { gems: 3, cosmetic: tier === 10 ? 'seasonal-gold' : null } : { coins: 25_000 + tier * 5_000 };
  state.coins += reward.coins || 0;
  state.stats.totalCoinsEarned += reward.coins || 0;
  state.gems += reward.gems || 0;
  if (reward.gems) state.stats.totalGemsEarned += reward.gems;
  if (reward.cosmetic && !state.cosmetics.unlocked.includes(reward.cosmetic)) state.cosmetics.unlocked.push(reward.cosmetic);
  return { ok: true, reward };
}

export function getSeasonalEvent(now = Date.now()) {
  const d = new Date(now);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  if ((month === 3 && day >= 20) || (month === 4 && day <= 2)) return { id: 'nowruz', key: `nowruz-${d.getFullYear()}`, name: 'بهار و نوروز', emoji: '🌱', description: 'جشن شکوفه‌ها و هفت‌سین', reward: { coins: 90_000, gems: 2 } };
  if (month === 12 && day >= 20 && day <= 22) return { id: 'yalda', key: `yalda-${d.getFullYear()}`, name: 'شب یلدا', emoji: '🍉', description: 'شب بلند قصه‌ها و انارها', reward: { coins: 120_000, bronze: 1 } };
  return null;
}

export function claimEventReward(state, now = Date.now()) {
  const event = getSeasonalEvent(now);
  if (!event) return { ok: false, reason: 'closed' };
  const eventKey = event.key || event.id;
  if (state.daily.eventClaims.includes(eventKey)) return { ok: false, reason: 'claimed' };
  state.daily.eventClaims.push(eventKey);
  state.coins += event.reward.coins || 0;
  state.stats.totalCoinsEarned += event.reward.coins || 0;
  state.gems += event.reward.gems || 0;
  state.keys.bronze += event.reward.bronze || 0;
  if (event.reward.gems) state.stats.totalGemsEarned += event.reward.gems;
  return { ok: true, event, reward: clone(event.reward) };
}

export function buyWithCurrency(state, sku) {
  const packs = {
bronze_key: { cost: 120_000, currency: 'coins', kind: 'key', amount: 1, target: 'bronze', label: 'کلید برنزی' },
    silver_key: { cost: 5, currency: 'gems', kind: 'key', amount: 1, target: 'silver', label: 'کلید نقره‌ای' },
    glass_key: { cost: 18, currency: 'gems', kind: 'key', amount: 1, target: 'glass', label: 'کلید شیشه‌ای' },
  };
  const pack = packs[sku];
  if (!pack) return { ok: false, reason: 'invalid' };
  if (pack.cost > 0) {
    const balance = pack.currency === 'coins' ? state.coins : state.gems;
    if (balance < pack.cost) return { ok: false, reason: 'funds' };
    if (pack.currency === 'coins') state.coins -= pack.cost; else state.gems -= pack.cost;
  }
  if (pack.kind === 'key') state.keys[pack.target] += pack.amount;
  else if (pack.kind === 'coins') state.coins += pack.amount;
  else state.gems += pack.amount;
  return { ok: true, label: pack.label };
}

export function purchaseBaseItem(state, chain, now = Date.now()) {
  if (!CHAINS[chain] || CHAINS[chain].unlockLevel > state.level) return { ok: false, reason: 'locked' };
  const slot = state.board.indexOf(null);
  if (slot < 0) return { ok: false, reason: 'full' };
  const price = baseItemPrice(state, chain);
  if (state.coins < price) return { ok: false, reason: 'funds', cost: price };
  state.coins -= price;
  state.board[slot] = makeItem(chain, 1, state.serial++);
  state.stats.totalItemsMade += 1;
  return { ok: true, index: slot, cost: price };
}

export function upgradeBoard(state, currency = 'coins') {
  if (state.board.length >= MAX_BOARD) return { ok: false, reason: 'max' };
  const costCoins = 200_000 + (state.board.length - COLS * START_ROWS) * 50_000;
  const cost = currency === 'gems' ? Math.max(12, Math.ceil(costCoins / 12_500)) : costCoins;
  const wallet = currency === 'gems' ? 'gems' : 'coins';
  if (state[wallet] < cost) return { ok: false, reason: 'funds', cost, currency: wallet };
  state[wallet] -= cost;
  state.board.push(...Array(COLS).fill(null));
  state.boardRows += 1;
  return { ok: true, cost, currency: wallet };
}

export function purchaseCosmetic(state, cosmeticId) {
  const catalog = { lantern: { cost: 8, name: 'فانوس زرین' }, turquoise: { cost: 12, name: 'فیروزه ایرانی' }, seasonal: { cost: 16, name: 'جشن بهار' } };
  const item = catalog[cosmeticId];
  if (!item) return { ok: false, reason: 'invalid' };
  if (state.cosmetics.unlocked.includes(cosmeticId)) return { ok: false, reason: 'owned' };
  if (state.gems < item.cost) return { ok: false, reason: 'funds', cost: item.cost };
  state.gems -= item.cost;
  state.cosmetics.unlocked.push(cosmeticId);
  state.cosmetics.active = cosmeticId;
  return { ok: true, label: item.name };
}

export function claimAchievement(state, type) {
  const all = {
    merges: [{ target: 10, gems: 2 }, { target: 30, gems: 4 }, { target: 75, gems: 8 }, { target: 150, gems: 12 }],
    orders: [{ target: 5, gems: 2 }, { target: 20, gems: 5 }, { target: 50, gems: 10 }, { target: 100, gems: 15 }],
    chests: [{ target: 3, gems: 2 }, { target: 10, gems: 5 }, { target: 25, gems: 10 }, { target: 60, gems: 15 }],
  };
  const current = type === 'merges' ? state.merges : type === 'orders' ? state.ordersDone : type === 'chests' ? state.chestsOpened : NaN;
  const tier = (state.achievementsClaimed || []).filter((x) => x.startsWith(`${type}:`)).length;
  const entry = all[type]?.[tier];
  if (!entry || current < entry.target) return { ok: false, reason: 'notReady' };
  state.achievementsClaimed.push(`${type}:${tier}`);
  state.gems += entry.gems;
  state.stats.totalGemsEarned += entry.gems;
  if (type === 'chests' && tier === 3) state.keys.glass += 1;
  return { ok: true, gems: entry.gems };
}

function safeNumber(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : fallback;
}
function safeBoolean(value, fallback = false) { return typeof value === 'boolean' ? value : fallback; }

export function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const migrated = { ...raw };
  if (migrated.version === 1) {
    migrated.version = 2;
    migrated.generators = { ...(migrated.generators || {}), nature: base.generators.nature };
    migrated.collections = { ...(migrated.collections || {}), nature: false };
    migrated.stats = { ...(migrated.stats || {}), totalGemsEarned: migrated.stats?.totalGemsEarned || 0 };
    migrated.daily = { ...(migrated.daily || {}), eventClaims: migrated.daily?.eventClaims || [] };
    migrated.inventoryCapacity ||= 30;
    migrated.cosmetics = base.cosmetics;
    migrated.season = base.season;
    migrated.tutorial ||= base.tutorial;
  }
  if (migrated.version === 2) {
    migrated.version = 3;
    migrated.playerName = typeof migrated.playerName === 'string' ? migrated.playerName : '';
    migrated.lastSortSignature = typeof migrated.lastSortSignature === 'string' ? migrated.lastSortSignature : null;
  }
  if (migrated.version === 3) {
    migrated.version = 4;
    migrated.renovationCycle = safeNumber(migrated.renovationCycle, 0, 0, 1_000_000);
    const present = [...(Array.isArray(migrated.board) ? migrated.board : []), ...(Array.isArray(migrated.inventory) ? migrated.inventory : [])];
    migrated.discoveredItems = [...new Set([
      ...(Array.isArray(migrated.discoveredItems) ? migrated.discoveredItems : []),
      ...present.map((item) => itemInfo(item)?.id).filter(Boolean),
      ...Object.entries(migrated.collections || {}).filter(([, unlocked]) => unlocked).flatMap(([chain]) => (CHAINS[chain]?.items || []).map((row) => row[0])),
    ])];
  }
  if (migrated.version === 4) {
    migrated.version = 5;
    migrated.coins = Number.isFinite(Number(migrated.coins)) ? Math.min(2_000_000_000_000, Math.max(0, Math.floor(Number(migrated.coins) * 1_000))) : undefined;
    migrated.stats = { ...(migrated.stats || {}), totalCoinsEarned: Number.isFinite(Number(migrated.stats?.totalCoinsEarned)) ? Math.min(2_000_000_000_000, Math.max(0, Math.floor(Number(migrated.stats.totalCoinsEarned) * 1_000))) : 0 };
    migrated.orders = Array.isArray(migrated.orders) ? migrated.orders.map((order) => ({ ...order, reward: { ...(order.reward || {}), coins: Math.max(0, Math.floor((Number(order.reward?.coins) || 0) * 1_000)) } })) : migrated.orders;
  }
  if (migrated.version !== SAVE_VERSION) return base;

  const merged = { ...base, ...migrated };
  merged.playerName = typeof migrated.playerName === 'string'
    ? migrated.playerName.replace(/[<>\u0000-\u001F]/g, '').trim().slice(0, 18)
    : '';
  const allowedAvatars = ['boy-child','girl-child','boy-teen','girl-teen','young-man','young-woman','middle-man','middle-woman','elder-man','elder-woman'];
  const savedProfile = migrated.profile && typeof migrated.profile === 'object' ? migrated.profile : {};
  const safePhoto = typeof savedProfile.photoData === 'string'
    && savedProfile.photoData.length <= 300_000
    && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(savedProfile.photoData)
      ? savedProfile.photoData
      : '';
  merged.profile = {
    avatarId: allowedAvatars.includes(savedProfile.avatarId) ? savedProfile.avatarId : 'boy-child',
    photoData: safePhoto,
  };
  merged.lastSortSignature = typeof migrated.lastSortSignature === 'string' ? migrated.lastSortSignature : null;
  merged.board = Array.isArray(migrated.board) && migrated.board.length >= COLS * START_ROWS && migrated.board.length <= MAX_BOARD && migrated.board.length % COLS === 0
    ? migrated.board.map((item, index) => item && itemInfo(item) ? { id: String(item.id || `restored-${index}`), chain: item.chain, level: item.level } : null)
    : base.board;
  merged.boardRows = merged.board.length / COLS;
  merged.inventoryCapacity = safeNumber(migrated.inventoryCapacity, 30, 1, 100);
  merged.inventory = Array.isArray(migrated.inventory) ? migrated.inventory.filter((item) => itemInfo(item)).slice(0, merged.inventoryCapacity).map((item, index) => ({ id: String(item.id || `stored-${index}`), chain: item.chain, level: item.level })) : [];
  merged.level = safeNumber(migrated.level, 1, 1, 999);
  merged.xp = safeNumber(migrated.xp, 0, 0, 1_000_000);
  merged.coins = safeNumber(migrated.coins, START_COINS, 0, 2_000_000_000_000);
  merged.gems = safeNumber(migrated.gems, START_GEMS, 0, 2_000_000_000);
  merged.merges = safeNumber(migrated.merges, 0, 0, 2_000_000_000);
  merged.ordersDone = safeNumber(migrated.ordersDone, 0, 0, 2_000_000_000);
  merged.chestsOpened = safeNumber(migrated.chestsOpened, 0, 0, 2_000_000_000);
  merged.serial = safeNumber(migrated.serial, 1, 1, 2_000_000_000);
  merged.regionIndex = safeNumber(migrated.regionIndex, 0, 0, REGIONS.length - 1);
  merged.regionProgress = safeNumber(migrated.regionProgress, 0, 0, REGIONS[merged.regionIndex].goal);
  merged.renovationCycle = safeNumber(migrated.renovationCycle, 0, 0, 1_000_000);
  merged.discoveredItems = Array.isArray(migrated.discoveredItems) ? [...new Set(migrated.discoveredItems.filter((id) => typeof id === 'string' && Object.values(CHAINS).some((chain) => chain.items.some((row) => row[0] === id))))] : [];
  for (const item of [...merged.board, ...merged.inventory]) { const id = itemInfo(item)?.id; if (id && !merged.discoveredItems.includes(id)) merged.discoveredItems.push(id); }
  merged.regionsCompleted = safeNumber(migrated.regionsCompleted, 0, 0, REGIONS.length);
  merged.allRegionsCompleted = safeBoolean(migrated.allRegionsCompleted);

  merged.keys = { bronze: safeNumber(migrated.keys?.bronze, base.keys.bronze, 0, 99_999), silver: safeNumber(migrated.keys?.silver, 0, 0, 99_999), glass: safeNumber(migrated.keys?.glass, 0, 0, 99_999) };
  merged.settings = {
    music: safeNumber(migrated.settings?.music, base.settings.music, 0, 100),
    sfx: safeNumber(migrated.settings?.sfx, base.settings.sfx, 0, 100),
    silent: safeBoolean(migrated.settings?.silent, false),
    silentModeSet: safeBoolean(migrated.settings?.silentModeSet),
    notifications: safeBoolean(migrated.settings?.notifications),
    notificationAsked: safeBoolean(migrated.settings?.notificationAsked),
    theme: migrated.settings?.theme === 'dark' ? 'dark' : 'light',
  };
  if (!merged.settings.silentModeSet) merged.settings.silent = false;
  merged.collections = Object.fromEntries(Object.keys(CHAINS).map((chain) => [chain, safeBoolean(migrated.collections?.[chain])]));
  merged.stats = Object.fromEntries(Object.keys(base.stats).map((key) => [key, safeNumber(migrated.stats?.[key], 0, 0, 2_000_000_000)]));
  merged.daily = {
    nextDay: safeNumber(migrated.daily?.nextDay, 1, 1, 7),
    lastClaim: typeof migrated.daily?.lastClaim === 'string' ? migrated.daily.lastClaim : null,
    eventClaims: Array.isArray(migrated.daily?.eventClaims) ? migrated.daily.eventClaims.filter((x) => typeof x === 'string').slice(-50) : [],
  };
  const staminaMax = safeNumber(migrated.stamina?.max, base.stamina.max, 1, 10);
  merged.stamina = {
    max: staminaMax,
    value: safeNumber(migrated.stamina?.value, staminaMax, 0, staminaMax),
    regenMs: safeNumber(migrated.stamina?.regenMs, base.stamina.regenMs, 60_000, 86_400_000),
    readyAt: safeNumber(migrated.stamina?.readyAt, Date.now() + base.stamina.regenMs, 0, 9_999_999_999_999),
  };
  merged.generators = {};
  for (const [chain, defaultGenerator] of Object.entries(base.generators)) {
    const saved = migrated.generators?.[chain] || {};
    merged.generators[chain] = {
      ...defaultGenerator,
      readyAt: safeNumber(saved.readyAt, defaultGenerator.readyAt, 0, 9_999_999_999_999),
      cooldown: safeNumber(saved.cooldown, defaultGenerator.cooldown, 60_000, 3_600_000),
      count: safeNumber(saved.count, 0, 0, 2_000_000_000),
      stored: safeNumber(saved.stored, 0, 0, safeNumber(saved.maxStored, 4, 1, 20)),
      maxStored: safeNumber(saved.maxStored, 4, 1, 20),
    };
  }
  merged.orders = Array.isArray(migrated.orders) ? migrated.orders.filter((order) => {
    if (!order || typeof order.id !== 'string' || !Array.isArray(order.requires) || !order.requires.length) return false;
    return order.requires.every((req) => CHAINS[req?.chain] && Number.isInteger(req.level) && req.level >= 1 && req.level <= CHAINS[req.chain].items.length && Number.isInteger(req.qty) && req.qty >= 1 && req.qty <= 10);
  }).slice(0, 3).map((order, index) => {
    const req = order.requires[0];
    const compatible = compatibleOrderNpcIndices(req.chain, req.level);
    const requestedIndex = NPCS.findIndex((npc) => npc.name === order.npc?.name);
    const chosen = compatible.includes(requestedIndex) ? NPCS[requestedIndex] : orderNpc(req.chain, req.level, index + merged.ordersDone);
    return {
      id: order.id.slice(0, 80),
      npc: { ...clone(chosen), line: orderNpcLine(chosen, req.chain, req.level, index + merged.ordersDone, order.requires[1] || null) },
      requires: order.requires.map((r) => ({ chain: r.chain, level: r.level, qty: r.qty })),
      reward: {
        coins: safeNumber(order.reward?.coins, 90_000, 0, 2_000_000_000_000),
        xp: safeNumber(order.reward?.xp, 15, 0, 1_000_000),
        gems: safeNumber(order.reward?.gems, 0, 0, 10_000),
        keys: { bronze: safeNumber(order.reward?.keys?.bronze, 0, 0, 100), silver: safeNumber(order.reward?.keys?.silver, 0, 0, 100), glass: safeNumber(order.reward?.keys?.glass, 0, 0, 100) },
      },
      delivered: false,
    };
  }) : [];
  while (merged.orders.length < 2) merged.orders.push(createOrder(merged));
  merged.orders = merged.orders.slice(0, 3);
  merged.cosmetics = { unlocked: Array.isArray(migrated.cosmetics?.unlocked) ? ['default', ...migrated.cosmetics.unlocked.filter((x) => ['lantern', 'turquoise', 'seasonal', 'seasonal-gold'].includes(x))] : ['default'], active: typeof migrated.cosmetics?.active === 'string' ? migrated.cosmetics.active : 'default' };
  if (!merged.cosmetics.unlocked.includes(merged.cosmetics.active)) merged.cosmetics.active = 'default';
  merged.season = {
    anchorAt: safeNumber(migrated.season?.anchorAt, safeNumber(migrated.season?.startedAt, base.season.startedAt, 0, 9_999_999_999_999), 0, 9_999_999_999_999),
    startedAt: safeNumber(migrated.season?.startedAt, base.season.startedAt, 0, 9_999_999_999_999),
    index: safeNumber(migrated.season?.index, 0, 0, 100_000),
    xp: safeNumber(migrated.season?.xp, 0, 0, 2_000_000_000),
    claimedFree: Array.isArray(migrated.season?.claimedFree) ? migrated.season.claimedFree.filter((x) => Number.isInteger(x) && x >= 1 && x <= 10) : [],
    claimedPremium: Array.isArray(migrated.season?.claimedPremium) ? migrated.season.claimedPremium.filter((x) => Number.isInteger(x) && x >= 1 && x <= 10) : [],
    premium: safeBoolean(migrated.season?.premium),
  };
  merged.testShop = { starter: safeBoolean(migrated.testShop?.starter), purchases: Array.isArray(migrated.testShop?.purchases) ? migrated.testShop.purchases.filter((x) => typeof x === 'string').slice(-80) : [] };
  merged.achievementsClaimed = Array.isArray(migrated.achievementsClaimed) ? migrated.achievementsClaimed.filter((x) => typeof x === 'string' && /^(merges|orders|chests):[0-3]$/.test(x)) : [];
  merged.tutorial = { completed: safeBoolean(migrated.tutorial?.completed), step: safeNumber(migrated.tutorial?.step, 0, 0, 50), paused: safeBoolean(migrated.tutorial?.paused) };
  return merged;
}

export function formatFa(value) {
  return String(value).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

export function formatDuration(ms) {
  if (ms <= 0) return 'آماده';
  const seconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes ? `${formatFa(minutes)}:${formatFa(String(rest).padStart(2, '0'))}` : `${formatFa(rest)} ثانیه`;
}
