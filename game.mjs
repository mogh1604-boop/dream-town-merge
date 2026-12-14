import { createInitialCafeState, normalizeCafeState, getCafeOperationalBonus } from './cafe.mjs';

export const COLS = 7;
export const START_ROWS = 6;
export const MAX_BOARD = 70;
export const START_COINS = 320_000;
export const START_GEMS = 12;
export const GENERATOR_COOLDOWN_MS = 180_000;
export const SAVE_VERSION = 8;

export const CHAINS = {
  wood: {
    name: 'قهوه و اسپرسو', icon: '☕', color: 'coffee', unlockLevel: 1,
    items: [
      ['wood_1', 'دانه قهوه برشته', '🫘'], ['wood_2', 'قهوه آسیاب‌شده', '☕'],
      ['wood_3', 'شات اسپرسو', '☕'], ['wood_4', 'کاپوچینو', '☕'],
      ['wood_5', 'موکا', '☕'], ['wood_6', 'لاته زعفرانی', '☕'],
    ],
  },
  farm: {
    name: 'قنادی و کیک', icon: '🍰', color: 'bakery', unlockLevel: 1,
    items: [
      ['farm_1', 'آرد قنادی', '🌾'], ['farm_2', 'خامه قنادی', '🥣'],
      ['farm_3', 'کروسان تازه', '🥐'], ['farm_4', 'مافین شکلاتی', '🧁'],
      ['farm_5', 'برش کیک شکلاتی', '🍫'], ['farm_6', 'چیزکیک توت‌فرنگی', '🍰'],
    ],
  },
  decor: {
    name: 'کباب و چلو', icon: '🍢', color: 'grill', unlockLevel: 2,
    items: [
      ['decor_1', 'گوشت کبابی آماده‌سازی', '🥩'], ['decor_2', 'مایه کوبیده مزه‌دار', '🥣'],
      ['decor_3', 'کباب کوبیده گریل‌شده', '🍢'], ['decor_4', 'چلو زعفرانی', '🍚'],
      ['decor_5', 'سینی کباب با دورچین', '🍢'], ['decor_6', 'چلوکباب کوبیده ویژه', '🍽️'],
    ],
  },
  nature: {
    name: 'چای و دمنوش', icon: '🫖', color: 'tea', unlockLevel: 3,
    items: [
      ['nature_1', 'چوب دارچین', '🍂'], ['nature_2', 'عسل طبیعی', '🍯'],
      ['nature_3', 'چای ایرانی تازه‌دم', '🍵'], ['nature_4', 'هل سبز معطر', '🌿'],
      ['nature_5', 'دمنوش نعناع', '🍃'], ['nature_6', 'استکان چای غلیظ', '🫖'],
    ],
  },
  kitchen: {
    name: 'آشپزخانه غذای ایرانی', icon: '🍲', color: 'kitchen', unlockLevel: 4, generatorUnlockLevel: 4,
    items: [
      ['kitchen_1', 'سبزی تازه', '🥬'], ['kitchen_2', 'سبزی پاک‌شده', '🌿'],
      ['kitchen_3', 'سبزی خردشده', '🥬'], ['kitchen_4', 'سبزی قورمه سرخ‌شده', '🍳'],
      ['kitchen_5', 'خورش قورمه‌سبزی جاافتاده', '🍲'], ['kitchen_6', 'چلوخورش قورمه‌سبزی', '🍛'],
    ],
  },
  craft: {
    name: 'بار شیک و نوشیدنی سرد', icon: '🥤', color: 'shakes', unlockLevel: 6, generatorUnlockLevel: 6,
    items: [
      ['craft_1', 'شیر خنک', '🥛'], ['craft_2', 'سس شکلات', '🍫'],
      ['craft_3', 'پایه شیک', '🥣'], ['craft_4', 'شیک شکلات', '🥤'],
      ['craft_5', 'شیک توت‌فرنگی', '🍓'], ['craft_6', 'شیک پسته‌ای ویژه', '🥤'],
    ],
  },
};

export const REGIONS = [
  { id: 'bazaar', name: 'کافه‌ی دنج', subtitle: 'شروع یک دورهمی خوشمزه', emoji: '☕', level: 1, goal: 3, palette: 'sand', story: 'کافه‌ی کوچولومون رو مرتب می‌کنیم تا اولین مشتری‌ها با لبخند وارد بشن.', builds: ['چیدمان پیشخوان و صندوق', 'نصب دستگاه اسپرسو', 'آماده‌کردن اولین میز مشتری‌ها'] },
  { id: 'garden', name: 'قنادی و ویترین شیرینی', subtitle: 'عطر کیک تازه و قهوه', emoji: '🍰', level: 3, goal: 5, palette: 'mint', story: 'وقتشه ویترین شیرینی رو پر کنیم؛ از این به بعد عطر کیک تازه توی کافه می‌پیچه.', builds: ['نصب فر قنادی', 'چیدن ویترین کیک و دسر', 'ساخت میز مخصوص عصرانه', 'راه‌اندازی قفسه شیرینی', 'نورپردازی ویترین'] },
  { id: 'mountain', name: 'رستوران غذاهای ایرانی', subtitle: 'طعم آشنای غذای خونگی', emoji: '🍢', level: 5, goal: 6, palette: 'pine', story: 'حالا نوبت غذاهای ایرانیه؛ باید آشپزخونه و گریل رو برای ناهارهای شلوغ آماده کنیم.', builds: ['راه‌اندازی گریل کباب', 'تجهیز آشپزخانه خورش', 'آماده‌سازی بخش چلو و مخلفات', 'چیدمان میز خانوادگی', 'تکمیل منوی ناهار', 'نصب هواکش حرفه‌ای'] },
  { id: 'desert', name: 'بار نوشیدنی‌های سرد', subtitle: 'شیک، آیس‌کافی و خنکی', emoji: '🥤', level: 7, goal: 7, palette: 'gold', story: 'روزهای گرم، شیک خنک می‌خوان! بار نوشیدنی رو راه می‌اندازیم و منوی تابستونی رو کامل می‌کنیم.', builds: ['نصب مخلوط‌کن صنعتی', 'خرید یخچال شیر و بستنی', 'راه‌اندازی میز تاپینگ', 'آماده‌سازی شیک شکلات', 'افزودن شیک میوه‌ای', 'طراحی منوی خنک', 'چیدمان میزهای تراس'] },
  { id: 'coast', name: 'سالن پذیرایی غذامذا', subtitle: 'برای قرارها و جمع‌های بزرگ', emoji: '🍽️', level: 9, goal: 8, palette: 'blue', story: 'مشتری‌های بیشتری میان؛ با یک سالن مرتب و سرویس حرفه‌ای می‌تونیم میزبان جمع‌های بزرگ‌تر باشیم.', builds: ['چیدمان میزهای چهارنفره', 'ساخت فضای جشن تولد', 'نورپردازی سالن', 'تجهیز صندوق سفارش‌ها', 'آماده‌سازی میز خانواده', 'راه‌اندازی رزرو میز', 'نصب تابلو منوی روز', 'تکمیل فضای انتظار'] },
  { id: 'palace', name: 'شعبه ویژه غذامذا', subtitle: 'کافه‌رستورانی که همه می‌شناسن', emoji: '🏆', level: 12, goal: 10, palette: 'violet', story: 'به آخرین مرحله رسیدیم؛ شعبه ویژه غذامذا باید به پاتوق محبوب شهر تبدیل بشه.', builds: ['طراحی ورودی ویژه', 'راه‌اندازی میز باریستا', 'تجهیز آشپزخانه دوم', 'ساخت اتاق پذیرایی', 'افزودن منوی امضادار', 'راه‌اندازی بخش بیرون‌بر', 'چیدمان میزهای VIP', 'طراحی بسته‌بندی بیرون‌بر', 'نورپردازی نمای شب', 'افتتاح شعبه ویژه'] },
];

export const NPCS = [
  { name: 'نرگس خانم', face: '👩🏻', happy: '😊', surprised: '😮', line: 'سلام، یه اسپرسو لطفاً.' },
  { name: 'آرمان', face: '🧑🏻', happy: '😄', surprised: '🤩', line: 'سلام، یه پرس چلوکباب می‌خوام.' },
  { name: 'عمو رحیم', face: '👨🏻‍🦳', happy: '😁', surprised: '😲', line: 'سلام، یه چای تازه‌دم لطفاً.' },
  { name: 'رها', face: '👧🏻', happy: '🥰', surprised: '😯', line: 'سلام، یه کروسان تازه لطفاً.' },
  { name: 'خانم مهتاب', face: '👩🏻', happy: '😊', surprised: '✨', line: 'سلام، یه برش کیک شکلاتی می‌خوام.' },
  { name: 'استاد بهرام', face: '👨🏻‍🍳', happy: '🙂', surprised: '😮', line: 'سلام، یه سفارش ویژه از منوی شما دارم.' },
];

function compatibleOrderNpcIndices(chain, level) {
  if (chain === 'wood') return [0, 3, 5];
  if (chain === 'farm') return level >= 4 ? [0, 3, 4] : [0, 3];
  if (chain === 'decor') return [1, 4, 5];
  if (chain === 'nature') return [0, 2, 3];
  if (chain === 'kitchen') return [1, 2, 4, 5];
  if (chain === 'craft') return [0, 3, 5];
  return [0];
}

function orderNpc(chain, level, seed = 0) {
  const choices = compatibleOrderNpcIndices(chain, level);
  return NPCS[choices[Math.abs(seed) % choices.length]];
}

export function orderNpcLine(npc, chain, level, seed = 0, extra = null) {
  const menuLines = {
    wood: {
      3: ['سلام، یه اسپرسو لطفاً.', 'یه شات اسپرسوی داغ می‌خوام.', 'اسپرسو دارید؟ یکی لطفاً.', 'وقتشه یه اسپرسوی درست‌وحسابی بخورم؛ یکی لطفاً.', 'یه اسپرسو کوتاه برام می‌زنید؟', 'از اون اسپرسوهای خوش‌عطرتون یکی می‌خوام.'],
      4: ['یه کاپوچینو لطفاً.', 'کاپوچینو با فوم شیر می‌خوام.', 'یه کاپوچینوی گرم، ممنون.', 'ممکنه یه کاپوچینو هم برام آماده کنید؟', 'یه کاپوچینو با فوم بیشتر می‌شه؟', 'برای این هوا یه کاپوچینو می‌چسبه!'],
      5: ['یه موکای شکلاتی لطفاً.', 'موکا دارید؟ یکی می‌خوام.', 'یه موکای گرم و کم‌شیرین لطفاً.', 'یه موکای خوش‌عطر برام درست می‌کنید؟', 'موکا با شکلات بیشتر دارین؟', 'امروز هوس موکا کردم؛ یکی لطفاً.'],
      6: ['یه لاته زعفرونی مخصوص می‌خوام.', 'لاته زعفرونی دارید؟ یکی لطفاً.', 'یه لاته زعفرونی خوش‌عطر لطفاً.', 'یه لاته زعفرونی با شیر گرم می‌خوام.', 'از لاته مخصوصتون یکی برام بزنید.', 'لاته زعفرونی‌تون رو امتحان کنم؛ لطفاً.'],
    },
    farm: {
      3: ['یه کروسان تازه لطفاً.', 'کروسان دارید؟ یکی می‌خوام.', 'یه کروسان گرم برای من بذارید.', 'سلام، یه دونه کروسان تازه می‌خواستم.', 'کروسان داغ از فر دارین؟ یکی لطفاً.', 'ممکنه یه کروسان برام کنار بذارید؟'],
      4: ['یه مافین شکلاتی لطفاً.', 'مافین شکلاتی تازه دارید؟', 'یه مافین برای عصرونه می‌خوام.', 'یه مافین شکلاتی با قهوه می‌چسبه؛ یکی لطفاً.', 'از مافین‌های تازه‌تون یکی می‌خوام.', 'مافین شکلاتی رو برای من حساب کنید.'],
      5: ['یه برش کیک شکلاتی لطفاً.', 'کیک شکلاتی دارید؟ یه برش می‌خوام.', 'یه برش کیک تازه برای من بذارید.', 'یه تکه کیک شکلاتی برای عصرونه می‌خوام.', 'ممکنه یه برش کیک تازه بدید؟', 'کیک شکلاتی‌تون خیلی وسوسه‌کننده‌ست؛ یکی لطفاً.'],
      6: ['یه چیزکیک توت‌فرنگی لطفاً.', 'چیزکیک توت‌فرنگی دارید؟', 'یه برش چیزکیک خنک می‌خوام.', 'یه تکه چیزکیک با توت‌فرنگی برام میارید؟', 'چیزکیک‌تون با قهوه عالی می‌شه؛ یکی لطفاً.', 'یه برش چیزکیک تازه می‌خواستم.'],
    },
    decor: {
      3: ['یه پرس کباب کوبیده لطفاً.', 'دو سیخ کوبیده با نون می‌خوام.', 'کباب کوبیده تازه دارید؟ یه پرس.', 'یه دست کوبیده با گوجه کبابی می‌دید؟', 'برای ناهار یه پرس کوبیده می‌خوام.', 'کوبیده‌تون رو با نون و سبزی لطفاً.'],
      4: ['یه چلو زعفرونی کنار غذا می‌خوام.', 'یه پرس برنج زعفرونی لطفاً.', 'چلو زعفرونی تازه دارید؟', 'یه پرس چلو زعفرونی خوش‌عطر می‌خوام.', 'برنج ایرانی دارین؟ یه پرس لطفاً.', 'چلو رو جداگانه برام سرو می‌کنید؟'],
      5: ['یه سینی کباب با دورچین لطفاً.', 'سینی کباب دو نفره می‌خوام.', 'کباب با گوجه گریل‌شده، ممنون.', 'یه سینی کباب با سبزی و لیمو لطفاً.', 'برای دو نفر سینی کباب آماده می‌کنید؟', 'کباب با دورچین کامل می‌خوام؛ ممنون.'],
      6: ['یه چلوکباب ویژه لطفاً.', 'یه پرس چلوکباب کامل می‌خوام.', 'چلوکباب مخصوص دارید؟ یکی لطفاً.', 'یه چلوکباب مخصوص با برنج زعفرونی می‌خوام.', 'منوی ویژه‌تون رو می‌خوام؛ چلوکباب لطفاً.', 'یه پرس چلوکباب اعلا برام بزنید.'],
    },
    nature: {
      3: ['یه استکان چای تازه‌دم لطفاً.', 'یه چای ایرانی پررنگ می‌خوام.', 'یه چای داغ بعد از غذا لطفاً.', 'یه چای لب‌سوز برام میارید؟', 'چای تازه‌دم دارین؟ یه استکان لطفاً.', 'یه چای خوش‌رنگ و پررنگ می‌خوام.'],
      4: ['یه چای هل‌دار لطفاً.', 'چای با هل تازه دارید؟', 'یه سینی چای معطر می‌خوام.', 'یه چای هل‌دار خوش‌عطر برام بریزید.', 'چای با عطر هل دارین؟ یکی لطفاً.', 'یه استکان چای هل‌دار می‌چسبه.'],
      5: ['یه دمنوش نعناع لطفاً.', 'دمنوش نعناع تازه دارید؟', 'یه دمنوش گرم برای من بیارید.', 'یه دمنوش نعناع برای بعد غذا می‌خوام.', 'دمنوش تازه و آروم‌بخش دارین؟ نعناع لطفاً.', 'یه فنجون دمنوش نعناع برام آماده کنید.'],
      6: ['یه سینی چای دو نفره لطفاً.', 'برای دو نفر چای می‌خوام.', 'یه سینی چای ایرانی آماده می‌کنید؟', 'دو تا چای تازه‌دم با سینی لطفاً.', 'برای من و دوستم یه سینی چای بیارید.', 'یه چای دونفره با استکان‌های کمر باریک می‌خوام.'],
    },
    kitchen: {
      5: ['یه کاسه قورمه‌سبزی لطفاً.', 'قورمه‌سبزی جاافتاده دارید؟ یه پرس.', 'یه خورش قورمه‌سبزی داغ می‌خوام.', 'قورمه‌سبزی خونگی دارین؟ یه کاسه لطفاً.', 'یه خورش جاافتاده برای ناهار می‌خوام.', 'امروز هوس قورمه‌سبزی کردم؛ یه پرس بدید.'],
      6: ['یه چلوخورش قورمه‌سبزی لطفاً.', 'چلوخورش کامل می‌خوام، ممنون.', 'یه پرس چلوخورش با برنج ایرانی لطفاً.', 'یه چلوخورش قورمه‌سبزی با برنج زعفرونی می‌خوام.', 'خورش رو با یه پرس چلو سرو کنید لطفاً.', 'یه دست چلو قورمه‌سبزی برام حساب کنید.'],
    },
    craft: {
      4: ['یه شیک شکلات خنک لطفاً.', 'شیک شکلات دارید؟ یکی می‌خوام.', 'یه شیک غلیظ با شیر سرد لطفاً.', 'یه شیک شکلاتی خنک برام درست می‌کنید؟', 'شیک شکلات با خامه دارین؟ یکی لطفاً.', 'یه لیوان شیک شکلاتی برای من بزنید.'],
      5: ['یه شیک توت‌فرنگی لطفاً.', 'شیک توت‌فرنگی با بستنی می‌خوام.', 'یه شیک میوه‌ای خنک لطفاً.', 'یه شیک توت‌فرنگی شیرین و خنک می‌خوام.', 'میشه یه شیک توت‌فرنگی برام آماده کنید؟', 'از شیک‌های میوه‌ای‌تون توت‌فرنگی لطفاً.'],
      6: ['یه شیک پسته‌ای ویژه لطفاً.', 'شیک پسته‌ای دارید؟ یکی می‌خوام.', 'یه شیک پسته‌ای غلیظ ممنون.', 'یه شیک پسته‌ای مخصوص با بستنی می‌خوام.', 'شیک پسته‌ای‌تون رو امتحان کنم؛ یکی لطفاً.', 'یه لیوان شیک پسته‌ای پرملات برام بزنید.'],
    },
  };
  const choices = menuLines[chain]?.[level] || ['سلام، از منوی شما یه سفارش خوشمزه می‌خوام.'];
  let line = choices[Math.abs(seed) % choices.length];
  const extras = (Array.isArray(extra) ? extra : extra ? [extra] : [])
    .map((item) => itemInfo({ chain: item.chain, level: item.level })?.name)
    .filter(Boolean);
  if (extras.length) line = `${line.replace(/[.!؟]+$/, '')}؛ در کنارش ${extras.join(' و ')} هم لطفاً.`;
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

// Ingredient values scale with chain complexity; customer order payouts use the separate menu-price anchors above.
const ITEM_BASE_VALUES = { wood: 22_000, farm: 18_000, decor: 29_000, nature: 14_000, kitchen: 26_000, craft: 23_000 };
const ITEM_LEVEL_MULTIPLIERS = [1, 1.38, 1.9, 2.65, 3.65, 5.0];
// Approximate in-game menu anchors in toman, based on a sample of current Iranian cafe/restaurant menus.
// Levels 1–2 are preparation inputs; orders use only customer-facing products at later levels.
export const MENU_PRICE_TOMAN = {
  wood: [0, 0, 180_000, 230_000, 270_000, 290_000],
  farm: [0, 0, 140_000, 180_000, 245_000, 310_000],
  decor: [0, 0, 310_000, 180_000, 490_000, 590_000],
  nature: [0, 0, 120_000, 150_000, 180_000, 250_000],
  kitchen: [0, 0, 0, 0, 380_000, 480_000],
  craft: [0, 0, 0, 300_000, 350_000, 420_000],
};
export function menuPriceToman(chain, level) {
  if (!Number.isInteger(level) || level < 1 || level > 6) return 0;
  return MENU_PRICE_TOMAN[chain]?.[level - 1] || 0;
}
export function itemMarketValue(chain, level, playerLevel = 1) {
  if (!ITEM_BASE_VALUES[chain] || !Number.isInteger(level) || level < 1 || level > 6) return 0;
  const levelFactor = 1 + Math.min(1.2, Math.max(0, playerLevel - 1) * 0.025);
  return Math.round(ITEM_BASE_VALUES[chain] * ITEM_LEVEL_MULTIPLIERS[level - 1] * levelFactor / 100) * 100;
}
export function baseItemPrice(state, chain) {
  if (!ITEM_BASE_VALUES[chain]) return 0;
  const chainIndex = Object.keys(CHAINS).indexOf(chain);
  // Base-item market is a convenience premium, never a profitable order-arbitrage loop.
  const price = ITEM_BASE_VALUES[chain] * 5.0 + chainIndex * 7_000 + Math.min(36_000, state.level * 2_500);
  return Math.ceil(price / 1_000) * 1_000;
}

function put(board, item, preferred = -1) {
  const index = preferred >= 0 && preferred < board.length && !board[preferred] ? preferred : board.indexOf(null);
  if (index < 0) return false;
  board[index] = item;
  return true;
}

function makeGenerator(label, emoji, cooldown, now, stored = 0) {
  return { label, emoji, readyAt: now, cooldown, baseCooldown: cooldown, level: 1, count: 0, stored, maxStored: 4 };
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
    cafeName: 'غذامذا',
    cafe: createInitialCafeState(),
    xp: 0,
    merges: 0,
    ordersDone: 0,
    chestsOpened: 0,
    serial,
    selected: null,
    generators: {
      wood: makeGenerator('آسیاب و دستگاه اسپرسو', '☕', GENERATOR_COOLDOWN_MS, now, 0),
      farm: makeGenerator('قنادی و فر شیرینی', '🧁', GENERATOR_COOLDOWN_MS * 1.15, now, 0),
      decor: makeGenerator('گریل و کباب‌پز', '🍢', GENERATOR_COOLDOWN_MS * 1.3, now, 0),
      nature: makeGenerator('کتری چای و دمنوش', '🫖', GENERATOR_COOLDOWN_MS * 1.45, now, 0),
      kitchen: makeGenerator('آشپزخانه غذای ایرانی', '🍲', GENERATOR_COOLDOWN_MS * 1.55, now, 0),
      craft: makeGenerator('بار شیک و نوشیدنی سرد', '🥤', GENERATOR_COOLDOWN_MS * 1.7, now, 0),
    },
    stamina: { value: 5, max: 5, regenMs: 5 * 60_000, readyAt: now + 5 * 60_000 },
    orders: [],
    courierOrder: null,
    deliveryOrdersDone: 0,
    regionIndex: 0,
    regionProgress: 0,
    renovationCycle: 0,
    discoveredItems: ['wood_1', 'farm_1', 'decor_1', 'nature_1'],
    conceptVersion: 2,
    collections: { wood: false, farm: false, decor: false, nature: false, kitchen: false, craft: false },
    regionsCompleted: 0,
    allRegionsCompleted: false,
    daily: { nextDay: 1, lastClaim: null, eventClaims: [] },
    achievementsClaimed: [],
    claimedLeaderboardRewardIds: [],
    cosmetics: { unlocked: ['default'], active: 'default' },
    profile: { avatarId: 'boy-child', photoData: '', handle: '', handleVerified: false },
    season: { anchorAt: now, startedAt: now, index: 0, xp: 0, claimedFree: [], claimedPremium: [], premium: false },
    settings: { music: 32, sfx: 65, silent: false, silentModeSet: false, notifications: false, notificationAsked: false, autoDelivery: true, theme: 'dark', themePreferenceSet: false },
    testShop: { starter: false, purchases: [] },
    stats: { totalCoinsEarned: 0, totalItemsMade: 0, totalGemsEarned: 0, totalPlayMs: 0, lastActiveAt: now },
    tutorial: { completed: false, step: 0, paused: false },
    createdAt: now,
  };
  state.orders = [
    { id: 'welcome-1', npc: { ...clone(NPCS[0]), line: 'سلام، یه اسپرسو لطفاً.' }, requires: [{ chain: 'wood', level: 3, qty: 1 }], reward: { coins: 190_000, xp: 28, gems: 0, keys: {} }, delivered: false },
    { id: 'welcome-2', npc: { ...clone(NPCS[3]), line: 'سلام، یه کروسان تازه لطفاً.' }, requires: [{ chain: 'farm', level: 3, qty: 1 }], reward: { coins: 150_000, xp: 26, gems: 0, keys: {} }, delivered: false },
  ];
  return state;
}

export function xpToNext(level) { return 50 + Math.max(0, level - 1) * 28; }
export function boardCount(state) { return state.board.filter(Boolean).length; }
export function boardSpace(state) { return state.board.filter((x) => !x).length; }
export function countItems(state, chain, level) {
  return state.board.filter((x) => x?.chain === chain && x.level === level).length + state.inventory.filter((x) => x?.chain === chain && x.level === level).length;
}

// Returns ready board pairs without changing inventory or game state. Each pair can be merged with one explicit tap.
export function findMergePairs(state, chain, level) {
  if (!state || !Array.isArray(state.board) || !CHAINS[chain] || !Number.isInteger(level) || level < 1 || level >= CHAINS[chain].items.length) return [];
  const indices = [];
  state.board.forEach((item, index) => {
    const unavailable = item?.locked === true || item?.reserved === true || Boolean(item?.reservedBy);
    if (!unavailable && item?.chain === chain && item.level === level) indices.push(index);
  });
  const pairs = [];
  for (let i = 0; i + 1 < indices.length; i += 2) pairs.push([indices[i], indices[i + 1]]);
  return pairs;
}

// Explicitly merge every exact pair from one selected chain/level. The pair list is
// captured before mutation so each source item is consumed at most once.
export function mergeAllPairsAtLevel(state, chain, level) {
  const pairs = findMergePairs(state, chain, level);
  if (!pairs.length) return { ok: false, reason: 'noPairs', count: 0 };
  const results = [];
  for (const [from, to] of pairs) {
    const result = mergeAt(state, from, to);
    if (!result.ok) {
      // A failure here indicates invalid or concurrently altered state; report it
      // rather than claiming the full batch succeeded.
      return { ok: false, reason: result.reason, count: results.length, results };
    }
    results.push(result);
  }
  return {
    ok: true,
    count: results.length,
    results,
    xp: results.reduce((sum, result) => sum + result.xp, 0),
    levelUps: results.flatMap((result) => result.levelUps || []),
    collectionUnlocked: results.some((result) => result.collectionUnlocked),
  };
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
    const coins = 75_000 + state.level * 15_000;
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
  const unavailable = (item) => item.locked === true || item.reserved === true || Boolean(item.reservedBy);
  if (unavailable(a) || unavailable(b)) return { ok: false, reason: 'locked' };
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

const GENERATOR_UPGRADE_COSTS = [0, 120_000, 260_000, 520_000, 950_000];
export function generatorUpgradeCost(state, chain) {
  const generator = state.generators?.[chain];
  if (!generator || (CHAINS[chain]?.generatorUnlockLevel || 1) > state.level) return null;
  const level = Math.max(1, Math.min(5, Number(generator.level) || 1));
  return level >= 5 ? null : GENERATOR_UPGRADE_COSTS[level];
}

export function upgradeGenerator(state, chain, now = Date.now()) {
  const generator = state.generators?.[chain];
  if (!generator) return { ok: false, reason: 'missing' };
  if ((CHAINS[chain]?.generatorUnlockLevel || 1) > state.level) return { ok: false, reason: 'locked' };
  const cost = generatorUpgradeCost(state, chain);
  if (cost === null) return { ok: false, reason: 'max' };
  if (state.coins < cost) return { ok: false, reason: 'funds', cost };
  const remaining = Math.max(0, generator.readyAt - now);
  state.coins -= cost;
  generator.level = Math.min(5, (Number(generator.level) || 1) + 1);
  const baseCooldown = Number(generator.baseCooldown) || generator.cooldown || GENERATOR_COOLDOWN_MS;
  generator.baseCooldown = baseCooldown;
  generator.cooldown = Math.max(75_000, Math.round(baseCooldown * Math.pow(0.88, generator.level - 1)));
  generator.maxStored = Math.min(8, 4 + generator.level - 1);
  if ((generator.stored || 0) < generator.maxStored && remaining > 0) {
    generator.readyAt = now + Math.min(remaining, generator.cooldown);
  }
  return { ok: true, cost, level: generator.level, cooldown: generator.cooldown, maxStored: generator.maxStored };
}

const COURIER_NAMES = ['امیر پیک', 'سارا پیک', 'علی پیک', 'مهدی پیک'];
export function createCourierOrder(state, now = Date.now()) {
  if (state.level < 3) return { ok: false, reason: 'locked', level: 3 };
  if (state.courierOrder) return { ok: false, reason: 'active' };
  const id = `phone-${state.serial++}`;
  const order = createOrder(state, id);
  const seed = (state.deliveryOrdersDone + state.ordersDone + state.serial) >>> 0;
  const requested = itemInfo(order.requires[0]);
  order.kind = 'delivery';
  order.channel = 'phone';
  order.npc.line = `الو، سلام! یه سفارش ${requested?.name || 'خوشمزه'} دارم؛ با پیک می‌فرستین؟`;
  const bonus = Math.ceil(order.reward.coins * 0.12 / 1_000) * 1_000;
  order.reward.coins += bonus;
  order.reward.xp += 4;
  order.courier = {
    name: COURIER_NAMES[seed % COURIER_NAMES.length],
    etaMinutes: 4 + (seed % 4),
    bonusCoins: bonus,
    packingNote: ['بسته‌بندی محکم و تمیز یادت نره.', 'سفارش گرم رو جدا از نوشیدنی سرد بذار.', 'یه دستمال و قاشق هم داخل بسته بگذار.'][seed % 3],
    createdAt: now,
  };
  state.courierOrder = order;
  return { ok: true, order };
}

function boardSignature(board) {
  return JSON.stringify(board.map((item) => item ? [String(item.id || ''), item.chain, item.level] : null));
}

export function sortBoard(state) {
  if (!state || !Array.isArray(state.board)) return { ok: false, reason: 'invalid' };
  const before = boardSignature(state.board);
  if (state.lastSortSignature === before) {
    return { ok: true, count: state.board.filter(Boolean).length, alreadySorted: true, consumed: false };
  }

  const chainOrder = Object.keys(CHAINS);
  const pinned = (item) => Boolean(item && (item.locked === true || item.reserved === true || item.reservedBy));
  const movableSlots = state.board.map((item, index) => (!pinned(item) ? index : -1)).filter((index) => index >= 0);
  const items = movableSlots.map((index) => state.board[index]).filter(Boolean);
  if (items.length < 2) return { ok: false, reason: 'fewItems' };

  // Stable sort preserves relative order within identical chain/level groups.
  items.sort((a, b) => {
    const chainA = chainOrder.indexOf(a.chain), chainB = chainOrder.indexOf(b.chain);
    return (chainA < 0 ? chainOrder.length : chainA) - (chainB < 0 ? chainOrder.length : chainB)
      || a.level - b.level
      || Number(a.id || 0) - Number(b.id || 0);
  });
  const nextBoard = [...state.board];
  movableSlots.forEach((slot, position) => { nextBoard[slot] = items[position] || null; });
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
  const minOrderLevel = chain === 'kitchen' ? 5 : chain === 'craft' ? 4 : 3;
  const maxLevel = Math.min(6, minOrderLevel + Math.floor(Math.max(0, state.level - 1) / 3));
  const level = minOrderLevel + (seed % Math.max(1, maxLevel - minOrderLevel + 1));
  const qty = 1;
  const requires = [{ chain, level, qty }];
  // From level 4 onward, some customers place a two-product request.
  // Each requested chain is already unlocked and uses a customer-facing menu item.
  const secondaryEligible = accessible.filter((key) => key !== chain);
  const vip = state.level >= 8 && seed % 7 === 0;
  const multiOrderDivisor = state.level >= 12 ? 2 : state.level >= 8 ? 3 : 4;
  if (state.level >= 4 && secondaryEligible.length && (vip || seed % multiOrderDivisor === 0)) {
    const secondChain = secondaryEligible[(seed + 1) % secondaryEligible.length];
    const secondMinLevel = secondChain === 'kitchen' ? 5 : secondChain === 'craft' ? 4 : 3;
    const secondMaxLevel = Math.max(secondMinLevel, Math.min(6, secondMinLevel + Math.floor(Math.max(0, state.level - 1) / 3)));
    const secondLevel = secondMinLevel + ((seed + 2) % Math.max(1, secondMaxLevel - secondMinLevel + 1));
    requires.push({ chain: secondChain, level: secondLevel, qty: 1 });
  }
  const npc = orderNpc(chain, level, state.ordersDone + state.orders.length + seed);
  const npcData = { ...clone(npc), line: orderNpcLine(npc, chain, level, seed, requires.slice(1)) };
  const requestedValue = requires.reduce((sum, req) => sum + menuPriceToman(req.chain, req.level) * req.qty, 0);
  const levelFactor = 1 + Math.min(1.2, Math.max(0, state.level - 1) * 0.025);
  const streakBonus = Math.min(80_000, Math.floor(state.ordersDone / 8) * 5_000);
  const menuTip = Math.round(requestedValue * 0.06);
  const multiDishBonus = requires.length > 1 ? 25_000 : 0;
  const vipBonus = vip ? 0.15 : 0;
  const coins = Math.ceil((requestedValue + (menuTip + streakBonus + multiDishBonus) * levelFactor) * (1 + vipBonus) / 1_000) * 1_000;
  const reward = { coins, xp: 16 + level * 7 + (requires.length > 1 ? 8 : 0) + (vip ? 10 : 0) + (state.renovationCycle || 0) * 2, gems: state.ordersDone % 6 === 5 ? 1 : 0, keys: {} };
  if (state.ordersDone > 0 && state.ordersDone % 5 === 4) reward.keys.bronze = 1;
  return { id, npc: npcData, requires, reward, delivered: false, kind: vip ? 'vip' : (requires.length > 1 ? 'combo' : 'standard') };
}

/**
 * Builds a deterministic best-effort batch using the inventory currently on the
 * board and in storage. The queue is intentionally small (three active orders),
 * so subset search gives the maximum number of complete orders without consuming
 * an item twice. A cloned state is simulated to quote exact game rewards.
 */
export function getAutoDeliveryQuote(state) {
  const pending = (state.orders || []).filter((order) => order && !order.delivered && Array.isArray(order.requires) && order.requires.length > 0 && order.requires.every((req) => CHAINS[req.chain] && Number.isInteger(req.level) && req.level >= 1 && req.level <= 6 && Number.isInteger(req.qty) && req.qty > 0)).slice(0, 12);
  if (!pending.length) return { ok: false, reason: 'orders', orderIds: [], orderCount: 0, grossCoins: 0, feeCoins: 0, netCoins: 0, itemCount: 0 };

  const available = new Map();
  for (const item of [...(state.board || []), ...(state.inventory || [])]) {
    if (!item) continue;
    const key = `${item.chain}:${item.level}`;
    available.set(key, (available.get(key) || 0) + 1);
  }

  let best = null;
  const masks = 1 << pending.length;
  for (let mask = 1; mask < masks; mask++) {
    const selected = [];
    const needed = new Map();
    let itemCount = 0;
    for (let index = 0; index < pending.length; index++) {
      if (!(mask & (1 << index))) continue;
      const order = pending[index];
      selected.push(order);
      for (const req of order.requires || []) {
        const key = `${req.chain}:${req.level}`;
        needed.set(key, (needed.get(key) || 0) + req.qty);
        itemCount += req.qty;
      }
    }
    if ([...needed].some(([key, qty]) => (available.get(key) || 0) < qty)) continue;

    const simulation = clone(state);
    let valid = true;
    const orderRewards = [];
    for (const order of selected) {
      const beforeCoins = simulation.coins;
      if (!fulfillOrder(simulation, order.id).ok) { valid = false; break; }
      orderRewards.push({ id: order.id, coins: Math.max(0, simulation.coins - beforeCoins) });
    }
    if (!valid) continue;
    const grossCoins = Math.max(0, simulation.coins - state.coins);
    const candidate = { orderIds: selected.map((order) => order.id), orderRewards, orderCount: selected.length, grossCoins, itemCount };
    if (!best || candidate.orderCount > best.orderCount ||
      (candidate.orderCount === best.orderCount && candidate.grossCoins > best.grossCoins) ||
      (candidate.orderCount === best.orderCount && candidate.grossCoins === best.grossCoins && candidate.itemCount < best.itemCount)) best = candidate;
  }

  if (!best) return { ok: false, reason: 'items', orderIds: [], orderCount: 0, grossCoins: 0, feeCoins: 0, netCoins: 0, itemCount: 0 };
  // 12% convenience fee, rounded to the nearest 1,000 toman; capped at 20%.
  const calculatedFee = Math.ceil(best.grossCoins * 0.12 / 1_000) * 1_000;
  const feeCoins = Math.min(Math.max(5_000, calculatedFee), Math.max(1_000, Math.floor(best.grossCoins * 0.20 / 1_000) * 1_000));
  return { ...best, ok: true, feeCoins, netCoins: Math.max(0, best.grossCoins - feeCoins), affordable: state.coins >= feeCoins };
}

/**
 * Confirms a previously previewed automatic-delivery batch atomically. The quote
 * is recalculated immediately before applying it, preventing stale previews or
 * partial item deductions if inventory changed between preview and confirmation.
 */
export function autoFulfillOrders(state, expectedOrderIds = null) {
  const quote = getAutoDeliveryQuote(state);
  if (!quote.ok) return { ok: false, reason: quote.reason, quote };
  if (Array.isArray(expectedOrderIds) && (expectedOrderIds.length !== quote.orderIds.length || expectedOrderIds.some((id, i) => id !== quote.orderIds[i]))) {
    return { ok: false, reason: 'stale', quote };
  }
  if (state.coins < quote.feeCoins) return { ok: false, reason: 'funds', quote };

  const simulation = clone(state);
  simulation.coins -= quote.feeCoins;
  const deliveries = [];
  for (const orderId of quote.orderIds) {
    const result = fulfillOrder(simulation, orderId);
    if (!result.ok) return { ok: false, reason: 'stale', quote };
    deliveries.push({ orderId, reward: result.reward, levelUps: result.levelUps, completedRegion: result.completedRegion, completedCycle: result.completedCycle });
  }
  Object.assign(state, simulation);
  return { ok: true, quote, deliveries, feePaid: quote.feeCoins };
}

export function fulfillOrder(state, orderId) {
  const isCourierOrder = state.courierOrder?.id === orderId;
  const order = isCourierOrder ? state.courierOrder : state.orders.find((x) => x.id === orderId);
  if (!order) return { ok: false, reason: 'missing' };
  if (!canFulfillOrder(state, order)) return { ok: false, reason: 'items' };
  for (const req of order.requires) for (let i = 0; i < req.qty; i++) removeRequiredItem(state, req.chain, req.level);
  const paidReward = clone(order.reward);
  const activeCosmetic = state.cosmetics?.active || 'default';
  if (activeCosmetic === 'lantern') paidReward.coins = Math.round(paidReward.coins * 1.03 / 100) * 100;
  if (activeCosmetic === 'turquoise') paidReward.xp = Math.round(paidReward.xp * 1.05);
  if (activeCosmetic === 'seasonal') { paidReward.coins = Math.round(paidReward.coins * 1.02 / 100) * 100; paidReward.xp += 1; }
  const cafeBonusRate = getCafeOperationalBonus(state);
  if (cafeBonusRate > 0) paidReward.coins = Math.round(paidReward.coins * (1 + cafeBonusRate) / 100) * 100;
  state.coins += paidReward.coins;
  state.stats.totalCoinsEarned += paidReward.coins;
  state.gems += paidReward.gems || 0;
  state.stats.totalGemsEarned += paidReward.gems || 0;
  for (const [key, count] of Object.entries(order.reward.keys || {})) state.keys[key] = (state.keys[key] || 0) + count;
  const levelUps = addXp(state, paidReward.xp);
  state.ordersDone += 1;
  if (isCourierOrder) {
    state.courierOrder = null;
    state.deliveryOrdersDone = (state.deliveryOrdersDone || 0) + 1;
  } else {
    state.orders = state.orders.filter((x) => x.id !== orderId);
  }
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
  return { ok: true, reward: paidReward, levelUps, channel: isCourierOrder ? 'phone' : 'counter', courier: isCourierOrder ? clone(order.courier || null) : null, completedRegion: reachedRegionGoal, completedGame: state.allRegionsCompleted && state.renovationCycle === 0, completedCycle };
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
    { coins: 55_000 }, { coins: 80_000 }, { bronze: 1 }, { gems: 2 },
    { coins: 110_000, bronze: 1 }, { silver: 1 }, { gems: 5, bronze: 1 },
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
  const reward = premium ? { gems: 3, cosmetic: tier === 10 ? 'seasonal-gold' : null } : { coins: 45_000 + tier * 8_000 };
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
  if ((month === 3 && day >= 20) || (month === 4 && day <= 2)) return { id: 'nowruz', key: `nowruz-${d.getFullYear()}`, name: 'جشن بهاری غذامذا', emoji: '🌱', description: 'منوی نوروزی با عطر سبزی تازه و شیرینی‌های بهاری', reward: { coins: 90_000, gems: 2 } };
  if (month === 12 && day >= 20 && day <= 22) return { id: 'yalda', key: `yalda-${d.getFullYear()}`, name: 'شب یلدای غذامذا', emoji: '🍉', description: 'دورهمی یلدایی با چای، انار و دسرهای مخصوص', reward: { coins: 120_000, bronze: 1 } };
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
  const catalog = { lantern: { cost: 8, unlockLevel: 3, name: 'فانوس زرین' }, turquoise: { cost: 12, unlockLevel: 6, name: 'نشان فیروزه‌ای' }, seasonal: { cost: 16, unlockLevel: 10, name: 'تاج گل بهاری' } };
  const item = catalog[cosmeticId];
  if (!item) return { ok: false, reason: 'invalid' };
  if (state.cosmetics.unlocked.includes(cosmeticId)) return { ok: false, reason: 'owned' };
  if (state.level < item.unlockLevel) return { ok: false, reason: 'locked', level: item.unlockLevel };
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
  if (migrated.version === 5) {
    migrated.version = 6;
    migrated.profile = { ...(migrated.profile || {}), handle: typeof migrated.profile?.handle === 'string' ? migrated.profile.handle : '', handleVerified: Boolean(migrated.profile?.handleVerified) };
  }
  if (migrated.version === 6) {
    migrated.version = 7;
    migrated.courierOrder ??= null;
    migrated.deliveryOrdersDone ??= 0;
  }
  if (migrated.version === 7) {
    migrated.version = 8;
    migrated.cafe ??= createInitialCafeState();
  }
  if (migrated.version !== SAVE_VERSION) return base;

  const merged = { ...base, ...migrated };
  merged.cafe = normalizeCafeState(migrated.cafe, base.cafe);
  if (migrated.conceptVersion !== 2) { merged.tutorial = { completed: false, step: 0, paused: false }; }
  merged.conceptVersion = 2;
  merged.playerName = typeof migrated.playerName === 'string'
    ? migrated.playerName.replace(/[<>\u0000-\u001F]/g, '').trim().slice(0, 18)
    : '';
  merged.cafeName = typeof migrated.cafeName === 'string'
    ? (migrated.cafeName.replace(/[<>\u0000-\u001F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'غذامذا')
    : 'غذامذا';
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
    handle: typeof savedProfile.handle === 'string' ? savedProfile.handle.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16) : '',
    handleVerified: safeBoolean(savedProfile.handleVerified),
  };
  merged.lastSortSignature = typeof migrated.lastSortSignature === 'string' ? migrated.lastSortSignature : null;
  merged.claimedLeaderboardRewardIds = Array.isArray(migrated.claimedLeaderboardRewardIds)
    ? [...new Set(migrated.claimedLeaderboardRewardIds.filter((id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)))].slice(-200)
    : [];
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
    autoDelivery: safeBoolean(migrated.settings?.autoDelivery, true),
    // Dark mode is the release default. Preserve a light theme only after the player explicitly chose it in this version.
    theme: migrated.settings?.themePreferenceSet === true && migrated.settings?.theme === 'light' ? 'light' : 'dark',
    themePreferenceSet: safeBoolean(migrated.settings?.themePreferenceSet),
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
    const level = safeNumber(saved.level, 1, 1, 5);
    const baseCooldown = safeNumber(saved.baseCooldown, safeNumber(saved.cooldown, defaultGenerator.cooldown, 60_000, 3_600_000), 60_000, 3_600_000);
    merged.generators[chain] = {
      ...defaultGenerator,
      level,
      baseCooldown,
      readyAt: safeNumber(saved.readyAt, defaultGenerator.readyAt, 0, 9_999_999_999_999),
      cooldown: Math.max(75_000, Math.round(baseCooldown * Math.pow(0.88, level - 1))),
      count: safeNumber(saved.count, 0, 0, 2_000_000_000),
      stored: safeNumber(saved.stored, 0, 0, safeNumber(saved.maxStored, 4, 1, 20)),
      maxStored: safeNumber(saved.maxStored, 4 + level - 1, 1, 8),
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
  if (migrated.conceptVersion !== 2) {
    // Replace legacy village requests with fresh menu orders without touching player progress or inventory.
    merged.orders = [];
    merged.orders.push(createOrder(merged));
    merged.orders.push(createOrder(merged));
  }
  while (merged.orders.length < 2) merged.orders.push(createOrder(merged));
  merged.orders = merged.orders.slice(0, 3);
  merged.courierOrder = null;
  const rawCourier = migrated.courierOrder;
  if (rawCourier && typeof rawCourier.id === 'string' && Array.isArray(rawCourier.requires) && rawCourier.requires.length > 0 && rawCourier.requires.every((req) => CHAINS[req?.chain] && Number.isInteger(req.level) && req.level >= 1 && req.level <= 6 && Number.isInteger(req.qty) && req.qty >= 1 && req.qty <= 10)) {
    const firstReq = rawCourier.requires[0];
    const compatible = compatibleOrderNpcIndices(firstReq.chain, firstReq.level);
    const rawNpcIndex = NPCS.findIndex((npc) => npc.name === rawCourier.npc?.name);
    const npc = compatible.includes(rawNpcIndex) ? NPCS[rawNpcIndex] : orderNpc(firstReq.chain, firstReq.level, merged.deliveryOrdersDone || 0);
    const safeCourierName = ['امیر پیک', 'سارا پیک', 'علی پیک', 'مهدی پیک'].includes(rawCourier.courier?.name) ? rawCourier.courier.name : 'امیر پیک';
    merged.courierOrder = {
      id: rawCourier.id.slice(0, 80),
      npc: { ...clone(npc), line: typeof rawCourier.npc?.line === 'string' ? rawCourier.npc.line.replace(/[<>\u0000-\u001F]/g, '').slice(0, 180) : 'الو، سلام! یه سفارش دارم؛ با پیک می‌فرستین؟' },
      requires: rawCourier.requires.map((req) => ({ chain: req.chain, level: req.level, qty: req.qty })),
      reward: {
        coins: safeNumber(rawCourier.reward?.coins, 90_000, 0, 2_000_000_000_000),
        xp: safeNumber(rawCourier.reward?.xp, 15, 0, 1_000_000),
        gems: safeNumber(rawCourier.reward?.gems, 0, 0, 10_000),
        keys: { bronze: safeNumber(rawCourier.reward?.keys?.bronze, 0, 0, 100), silver: safeNumber(rawCourier.reward?.keys?.silver, 0, 0, 100), glass: safeNumber(rawCourier.reward?.keys?.glass, 0, 0, 100) },
      },
      delivered: false,
      kind: 'delivery',
      channel: 'phone',
      courier: {
        name: safeCourierName,
        etaMinutes: safeNumber(rawCourier.courier?.etaMinutes, 5, 2, 20),
        bonusCoins: safeNumber(rawCourier.courier?.bonusCoins, 0, 0, 100_000_000),
        packingNote: typeof rawCourier.courier?.packingNote === 'string' ? rawCourier.courier.packingNote.slice(0, 120) : 'سفارش رو مرتب و محکم بسته‌بندی کن.',
        createdAt: safeNumber(rawCourier.courier?.createdAt, Date.now(), 0, 9_999_999_999_999),
      },
    };
  }
  merged.deliveryOrdersDone = safeNumber(migrated.deliveryOrdersDone, 0, 0, 2_000_000_000);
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
  merged.tutorial = migrated.conceptVersion !== 2 ? { completed: false, step: 0, paused: false } : { completed: safeBoolean(migrated.tutorial?.completed), step: safeNumber(migrated.tutorial?.step, 0, 0, 50), paused: safeBoolean(migrated.tutorial?.paused) };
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
