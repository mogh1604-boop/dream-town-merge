export const COLS = 7;
export const START_ROWS = 6;
export const MAX_BOARD = 70;
export const START_COINS = 420;
export const START_GEMS = 12;
export const GENERATOR_COOLDOWN_MS = 180_000;
export const SAVE_VERSION = 3;

export const CHAINS = {
  wood: {
    name: 'مصالح چوبی', icon: '🪵', color: 'wood', unlockLevel: 1,
    items: [
      ['wood_1', 'چوب خام', '🪵'], ['wood_2', 'تخته ساده', '🪚'],
      ['wood_3', 'تخته صیقلی', '🪵'], ['wood_4', 'قاب پنجره', '🪟'],
      ['wood_5', 'درِ چوبی', '🚪'], ['wood_6', 'اثر هنری چوبی', '🪑'],
    ],
  },
  farm: {
    name: 'محصولات باغ', icon: '🌾', color: 'farm', unlockLevel: 1,
    items: [
      ['farm_1', 'کیسه دانه گندم', '🌾'], ['farm_2', 'جوانه گندم', '🌱'],
      ['farm_3', 'خوشه گندم', '🌾'], ['farm_4', 'آرد تازه', '🥣'],
      ['farm_5', 'خمیر نان', '🥖'], ['farm_6', 'سبد نان محلی', '🧺'],
    ],
  },
  decor: {
    name: 'زیورهای باغ', icon: '🌷', color: 'decor', unlockLevel: 2,
    items: [
      ['decor_1', 'دانه گل', '🌱'], ['decor_2', 'غنچه', '🌷'],
      ['decor_3', 'دسته گل', '💐'], ['decor_4', 'گلدان سفالی', '🏺'],
      ['decor_5', 'چراغ باغ', '🏮'], ['decor_6', 'آبنمای فیروزه‌ای', '⛲'],
    ],
  },
  nature: {
    name: 'عناصر طبیعی', icon: '💧', color: 'nature', unlockLevel: 3,
    items: [
      ['nature_1', 'سنگ رودخانه', '🪨'], ['nature_2', 'سنگ تراش‌خورده', '🧱'],
      ['nature_3', 'قطره زلال', '💧'], ['nature_4', 'کوزه آب', '🏺'],
      ['nature_5', 'چشمه کوچک', '⛲'], ['nature_6', 'نگین فیروزه', '🔷'],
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
  return [0];
}

function orderNpc(chain, level, seed = 0) {
  const choices = compatibleOrderNpcIndices(chain, level);
  return NPCS[choices[Math.abs(seed) % choices.length]];
}

function orderNpcLine(npc, chain, level) {
  if (chain === 'farm' && npc.name === 'خانم مهتاب') {
    if (level === 4) return 'امشب مهمون دارم؛ برای نون خونگی به یه بسته آرد تازه نیاز دارم.';
    if (level === 5) return 'می‌خوام برای مهمونام نون خونگی بپزم؛ یه خمیر نون خوب لازم دارم.';
    return 'مهمون‌های عزیزم قراره بیان؛ یه سبد نون محلی تازه می‌خوام تا با دست‌پخت خودمون ازشون پذیرایی کنیم.';
  }
  if (chain === 'farm') return 'برای باغچه‌ی شهرک چندتا بذر و محصول تازه لازم دارم.';
  if (chain === 'wood' && npc.name === 'نرگس خانم') return 'برای ویترین مغازه‌ام یه وسیله چوبی خوش‌ساخت می‌خوام.';
  if (chain === 'wood' && npc.name === 'عمو رحیم') return 'نیمکت‌های بازار لق شدن؛ چند تکه چوب محکم برای تعمیرشون لازم دارم.';
  if (chain === 'wood') return 'برای تعمیر کارگاه چند قطعه چوبی محکم و سالم لازم دارم.';
  if (chain === 'decor' && npc.name === 'رها') return 'برای جشن کوچیکمون چندتا گل و وسیله رنگارنگ می‌خوام.';
  if (chain === 'decor') return 'می‌خوام ویترین مغازه رو با چندتا وسیله قشنگ تازه کنم.';
  if (chain === 'nature' && npc.name === 'عمو رحیم') return 'جوی آب کنار بازار به رسیدگی نیاز داره؛ چندتا سنگ تراش‌خورده لازم دارم.';
  return 'می‌خوام باغچه و حوض شهرک رو مرتب کنم؛ چندتا وسیله طبیعی لازم دارم.';
}

const clone = (value) => JSON.parse(JSON.stringify(value));
const emptyBoard = (size = COLS * START_ROWS) => Array(size).fill(null);
const makeItem = (chain, level, serial) => ({ id: `${chain}-${level}-${serial}`, chain, level });
export const itemInfo = (item) => {
  if (!item || !CHAINS[item.chain] || !Number.isInteger(item.level)) return null;
  const row = CHAINS[item.chain].items[item.level - 1];
  return row ? { id: row[0], name: row[1], emoji: row[2], chain: item.chain, level: item.level } : null;
};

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
      wood: makeGenerator('کارگاه چوب', '🪚', GENERATOR_COOLDOWN_MS, now, 0),
      farm: makeGenerator('باغچه', '🌱', GENERATOR_COOLDOWN_MS * 1.15, now, 0),
      decor: makeGenerator('گلخانه', '🌷', GENERATOR_COOLDOWN_MS * 1.3, now, 0),
      nature: makeGenerator('چشمه سنگی', '💧', GENERATOR_COOLDOWN_MS * 1.45, now, 0),
    },
    stamina: { value: 5, max: 5, regenMs: 5 * 60_000, readyAt: now + 5 * 60_000 },
    orders: [],
    regionIndex: 0,
    regionProgress: 0,
    collections: { wood: false, farm: false, decor: false, nature: false },
    regionsCompleted: 0,
    allRegionsCompleted: false,
    daily: { nextDay: 1, lastClaim: null, eventClaims: [] },
    achievementsClaimed: [],
    cosmetics: { unlocked: ['default'], active: 'default' },
    season: { anchorAt: now, startedAt: now, index: 0, xp: 0, claimedFree: [], claimedPremium: [], premium: false },
    settings: { music: 32, sfx: 65, silent: false, silentModeSet: false, notifications: false, theme: 'light' },
    testShop: { starter: false, purchases: [] },
    stats: { totalCoinsEarned: 0, totalItemsMade: 0, totalGemsEarned: 0, totalPlayMs: 0, lastActiveAt: now },
    tutorial: { completed: false, step: 0, paused: false },
    createdAt: now,
  };
  state.orders = [
    { id: 'welcome-1', npc: clone(NPCS[0]), requires: [{ chain: 'wood', level: 2, qty: 1 }], reward: { coins: 70, xp: 20, gems: 0, keys: {} }, delivered: false },
    { id: 'welcome-2', npc: clone(NPCS[1]), requires: [{ chain: 'farm', level: 2, qty: 1 }], reward: { coins: 60, xp: 18, gems: 0, keys: {} }, delivered: false },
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
    const coins = 60 + state.level * 15;
    state.coins += coins;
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

export function mergeAt(state, from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to || from < 0 || to < 0 || from >= state.board.length || to >= state.board.length) return { ok: false, reason: 'invalid' };
  const a = state.board[from], b = state.board[to];
  if (!a || !b) return { ok: false, reason: 'empty' };
  if (a.chain !== b.chain || a.level !== b.level) return { ok: false, reason: 'different' };
  const maxLevel = CHAINS[a.chain]?.items.length ?? 0;
  if (a.level >= maxLevel) return { ok: false, reason: 'max' };
  state.board[from] = null;
  state.board[to] = makeItem(a.chain, a.level + 1, state.serial++);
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
  syncGeneratorProduction(state, now);
  if ((generator.stored || 0) <= 0) return { ok: false, reason: 'cooldown', remaining: Math.max(0, generator.readyAt - now) };
  const index = state.board.indexOf(null);
  if (index < 0) return { ok: false, reason: 'full' };
  state.board[index] = makeItem(chain, 1, state.serial++);
  generator.stored -= 1;
  generator.count += 1;
  state.stats.totalItemsMade += 1;
  return { ok: true, index, remainingStored: generator.stored };
}

export function speedUpGenerator(state, chain, now = Date.now(), currency = 'coins') {
  const generator = state.generators[chain];
  if (!generator) return { ok: false, reason: 'missing' };
  syncGeneratorProduction(state, now);
  if ((generator.stored || 0) > 0) return { ok: false, reason: 'ready' };
  const remaining = Math.max(0, generator.readyAt - now);
  if (remaining <= 0) return { ok: false, reason: 'ready' };
  const cost = currency === 'gems' ? Math.max(1, Math.ceil(remaining / 120_000)) : Math.max(5, Math.ceil(remaining / 60_000) * 5);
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
  const ready = Object.entries(state.generators).filter(([, g]) => (g.stored || 0) > 0);
  if (!ready.length) return { ok: false, reason: 'none' };
  const capacity = boardSpace(state);
  if (capacity <= 0) return { ok: false, reason: 'full' };
  let made = 0;
  for (const [chain, g] of ready) {
    while (g.stored > 0 && made < capacity) {
      const index = state.board.indexOf(null);
      if (index < 0) break;
      state.board[index] = makeItem(chain, 1, state.serial++);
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
  const maxLevel = Math.min(5, 2 + Math.floor(Math.max(0, state.level - 1) / 5));
  let level = 2 + (seed % Math.max(1, maxLevel - 1));
  if (chain === 'farm' && level < 4 && state.level >= 4 && seed % 2 === 0) level = 4;
  const qty = level >= 4 ? 1 : (seed % 4 === 0 ? 2 : 1);
  const npc = orderNpc(chain, level, state.ordersDone + state.orders.length + seed);
  const npcData = { ...clone(npc), line: orderNpcLine(npc, chain, level) };
  const coins = 55 + level * 28 + (qty - 1) * 22 + Math.floor(state.ordersDone * 1.5);
  const reward = { coins, xp: 16 + level * 7, gems: state.ordersDone % 6 === 5 ? 1 : 0, keys: {} };
  if (state.ordersDone > 0 && state.ordersDone % 5 === 4) reward.keys.bronze = 1;
  return { id, npc: npcData, requires: [{ chain, level, qty }], reward, delivered: false };
}

export function fulfillOrder(state, orderId) {
  const order = state.orders.find((x) => x.id === orderId);
  if (!order) return { ok: false, reason: 'missing' };
  if (!canFulfillOrder(state, order)) return { ok: false, reason: 'items' };
  for (const req of order.requires) for (let i = 0; i < req.qty; i++) removeRequiredItem(state, req.chain, req.level);
  state.coins += order.reward.coins;
  state.stats.totalCoinsEarned += order.reward.coins;
  state.gems += order.reward.gems || 0;
  state.stats.totalGemsEarned += order.reward.gems || 0;
  for (const [key, count] of Object.entries(order.reward.keys || {})) state.keys[key] = (state.keys[key] || 0) + count;
  const levelUps = addXp(state, order.reward.xp);
  state.ordersDone += 1;
  state.orders = state.orders.filter((x) => x.id !== orderId);
  const activeGoal = REGIONS[state.regionIndex].goal;
  const reachedRegionGoal = state.regionProgress < activeGoal && state.regionProgress + 1 >= activeGoal;
  state.regionProgress = Math.min(activeGoal, state.regionProgress + 1);
  if (reachedRegionGoal) {
    state.regionsCompleted += 1;
    state.gems += 5;
    state.stats.totalGemsEarned += 5;
    state.keys.silver += 1;
    if (state.regionIndex < REGIONS.length - 1) {
      state.regionIndex += 1;
      state.regionProgress = 0;
    } else {
      state.allRegionsCompleted = true;
    }
  }
  while (state.orders.length < 3) state.orders.push(createOrder(state));
  if (state.ordersDone % 3 === 0) state.keys.bronze += 1;
  if (state.ordersDone % 7 === 0) state.keys.silver += 1;
  return { ok: true, reward: clone(order.reward), levelUps, completedRegion: reachedRegionGoal, completedGame: state.allRegionsCompleted };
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
  silver: [['wood', 3], ['farm', 3], ['decor', 3], ['nature', 3], ['wood', 4], ['farm', 4], ['decor', 4]],
  glass: [['wood', 5], ['farm', 5], ['decor', 5], ['nature', 5], ['wood', 6], ['farm', 6], ['decor', 6], ['nature', 6]],
};
export function openChest(state, type) {
  const boardSlot = state.board.indexOf(null);
  if (boardSlot < 0) return { ok: false, reason: 'full' };
  if (!Object.hasOwn(CHEST_REWARDS, type)) return { ok: false, reason: 'invalid' };
  if ((state.keys[type] || 0) <= 0) return { ok: false, reason: 'key' };
  state.keys[type] -= 1;
  const options = CHEST_REWARDS[type];
  const [chain, level] = options[(state.chestsOpened * 3 + state.ordersDone) % options.length];
  const rewardItem = makeItem(chain, level, state.serial++);
  state.board[boardSlot] = rewardItem;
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
    { coins: 50 }, { coins: 70 }, { bronze: 1 }, { gems: 2 },
    { coins: 120, bronze: 1 }, { silver: 1 }, { gems: 5, bronze: 1 },
  ];
  const reward = rewards[day - 1];
  state.coins += reward.coins || 0;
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
  const reward = premium ? { gems: 3, cosmetic: tier === 10 ? 'seasonal-gold' : null } : { coins: 60 + tier * 15 };
  state.coins += reward.coins || 0;
  state.gems += reward.gems || 0;
  if (reward.gems) state.stats.totalGemsEarned += reward.gems;
  if (reward.cosmetic && !state.cosmetics.unlocked.includes(reward.cosmetic)) state.cosmetics.unlocked.push(reward.cosmetic);
  return { ok: true, reward };
}

export function getSeasonalEvent(now = Date.now()) {
  const d = new Date(now);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  if ((month === 3 && day >= 20) || (month === 4 && day <= 2)) return { id: 'nowruz', key: `nowruz-${d.getFullYear()}`, name: 'بهار و نوروز', emoji: '🌱', description: 'جشن شکوفه‌ها و هفت‌سین', reward: { coins: 180, gems: 2 } };
  if (month === 12 && day >= 20 && day <= 22) return { id: 'yalda', key: `yalda-${d.getFullYear()}`, name: 'شب یلدا', emoji: '🍉', description: 'شب بلند قصه‌ها و انارها', reward: { coins: 220, bronze: 1 } };
  return null;
}

export function claimEventReward(state, now = Date.now()) {
  const event = getSeasonalEvent(now);
  if (!event) return { ok: false, reason: 'closed' };
  const eventKey = event.key || event.id;
  if (state.daily.eventClaims.includes(eventKey)) return { ok: false, reason: 'claimed' };
  state.daily.eventClaims.push(eventKey);
  state.coins += event.reward.coins || 0;
  state.gems += event.reward.gems || 0;
  state.keys.bronze += event.reward.bronze || 0;
  if (event.reward.gems) state.stats.totalGemsEarned += event.reward.gems;
  return { ok: true, event, reward: clone(event.reward) };
}

export function buyWithCurrency(state, sku) {
  const packs = {
bronze_key: { cost: 80, currency: 'coins', kind: 'key', amount: 1, target: 'bronze', label: 'کلید برنزی' },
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
  const price = 35 + (Object.keys(CHAINS).indexOf(chain) * 10) + Math.max(0, state.stats.totalItemsMade - 20);
  if (state.coins < price) return { ok: false, reason: 'funds', cost: price };
  state.coins -= price;
  state.board[slot] = makeItem(chain, 1, state.serial++);
  state.stats.totalItemsMade += 1;
  return { ok: true, index: slot, cost: price };
}

export function upgradeBoard(state, currency = 'coins') {
  if (state.board.length >= MAX_BOARD) return { ok: false, reason: 'max' };
  const costCoins = 220 + (state.board.length - COLS * START_ROWS) * 18;
  const cost = currency === 'gems' ? Math.max(3, Math.ceil(costCoins / 160)) : costCoins;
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
    migrated.version = SAVE_VERSION;
    migrated.playerName = typeof migrated.playerName === 'string' ? migrated.playerName : '';
    migrated.lastSortSignature = typeof migrated.lastSortSignature === 'string' ? migrated.lastSortSignature : null;
  }
  if (migrated.version !== SAVE_VERSION) return base;

  const merged = { ...base, ...migrated };
  merged.playerName = typeof migrated.playerName === 'string'
    ? migrated.playerName.replace(/[<>\u0000-\u001F]/g, '').trim().slice(0, 18)
    : '';
  merged.lastSortSignature = typeof migrated.lastSortSignature === 'string' ? migrated.lastSortSignature : null;
  merged.board = Array.isArray(migrated.board) && migrated.board.length >= COLS * START_ROWS && migrated.board.length <= MAX_BOARD && migrated.board.length % COLS === 0
    ? migrated.board.map((item, index) => item && itemInfo(item) ? { id: String(item.id || `restored-${index}`), chain: item.chain, level: item.level } : null)
    : base.board;
  merged.boardRows = merged.board.length / COLS;
  merged.inventoryCapacity = safeNumber(migrated.inventoryCapacity, 30, 1, 100);
  merged.inventory = Array.isArray(migrated.inventory) ? migrated.inventory.filter((item) => itemInfo(item)).slice(0, merged.inventoryCapacity).map((item, index) => ({ id: String(item.id || `stored-${index}`), chain: item.chain, level: item.level })) : [];
  merged.level = safeNumber(migrated.level, 1, 1, 999);
  merged.xp = safeNumber(migrated.xp, 0, 0, 1_000_000);
  merged.coins = safeNumber(migrated.coins, START_COINS, 0, 2_000_000_000);
  merged.gems = safeNumber(migrated.gems, START_GEMS, 0, 2_000_000_000);
  merged.merges = safeNumber(migrated.merges, 0, 0, 2_000_000_000);
  merged.ordersDone = safeNumber(migrated.ordersDone, 0, 0, 2_000_000_000);
  merged.chestsOpened = safeNumber(migrated.chestsOpened, 0, 0, 2_000_000_000);
  merged.serial = safeNumber(migrated.serial, 1, 1, 2_000_000_000);
  merged.regionIndex = safeNumber(migrated.regionIndex, 0, 0, REGIONS.length - 1);
  merged.regionProgress = safeNumber(migrated.regionProgress, 0, 0, REGIONS[merged.regionIndex].goal);
  merged.regionsCompleted = safeNumber(migrated.regionsCompleted, 0, 0, REGIONS.length);
  merged.allRegionsCompleted = safeBoolean(migrated.allRegionsCompleted);

  merged.keys = { bronze: safeNumber(migrated.keys?.bronze, base.keys.bronze, 0, 99_999), silver: safeNumber(migrated.keys?.silver, 0, 0, 99_999), glass: safeNumber(migrated.keys?.glass, 0, 0, 99_999) };
  merged.settings = {
    music: safeNumber(migrated.settings?.music, base.settings.music, 0, 100),
    sfx: safeNumber(migrated.settings?.sfx, base.settings.sfx, 0, 100),
    silent: safeBoolean(migrated.settings?.silent, false),
    silentModeSet: safeBoolean(migrated.settings?.silentModeSet),
    notifications: safeBoolean(migrated.settings?.notifications),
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
      npc: { ...clone(chosen), line: orderNpcLine(chosen, req.chain, req.level) },
      requires: order.requires.map((r) => ({ chain: r.chain, level: r.level, qty: r.qty })),
      reward: {
        coins: safeNumber(order.reward?.coins, 50, 0, 1_000_000),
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
