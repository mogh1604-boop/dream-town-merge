/**
 * Ghazamaza — player-owned café room and equipment economy.
 * This module is deliberately independent from the UI so purchases, placement,
 * upgrades and save migration can be tested without a browser.
 */

export const CAFE_CATEGORIES = [
  { id: 'coffee', name: 'بار قهوه', icon: '☕', description: 'اسپرسوساز، آسیاب و تجهیزات باریستا' },
  { id: 'kitchen', name: 'آشپزخانه', icon: '🍳', description: 'اجاق، گریل و تجهیزات پخت غذا' },
  { id: 'cold', name: 'بار سرد', icon: '🥤', description: 'یخچال، مخلوط‌کن و نوشیدنی‌های سرد' },
  { id: 'bakery', name: 'قنادی', icon: '🥐', description: 'فر، ویترین و تجهیزات شیرینی‌پزی' },
  { id: 'furniture', name: 'مبلمان', icon: '🪑', description: 'میز، صندلی، کاناپه و فضای پذیرایی' },
  { id: 'decor', name: 'دکور', icon: '🪴', description: 'گیاه، تابلو و جزئیات هویت کافه' },
  { id: 'lighting', name: 'نورپردازی', icon: '💡', description: 'چراغ‌های سقفی، دیواری و رومیزی' },
  { id: 'service', name: 'خدمات و ویترین', icon: '🧾', description: 'صندوق، منو، قفسه و تجهیزات سرو' },
];

// id, category, name, kind, icon, base price, unlock level, prestige, max copies, description
const rows = [
  ['espresso-compact','coffee','اسپرسوساز کامپکت','espresso','☕',110_000,1,8,1,'شروع حرفه‌ای بار قهوه با یک دستگاه جمع‌وجور.'],
  ['espresso-steel','coffee','اسپرسوساز استیل دوگروپ','espresso','☕',420_000,2,13,1,'دو گروپ مستقل برای سرویس سریع‌تر.'],
  ['espresso-classic','coffee','اسپرسوساز کلاسیک','espresso','☕',850_000,5,18,1,'طراحی کلاسیک با بدنه فلزی و جزئیات برنجی.'],
  ['espresso-pro','coffee','اسپرسوساز حرفه‌ای','espresso','☕',1_650_000,8,24,1,'دستگاه حرفه‌ای مناسب کافه‌های شلوغ.'],
  ['espresso-auto','coffee','اسپرسوساز تمام‌اتوماتیک','espresso','☕',2_900_000,12,31,1,'نسل تمام‌اتوماتیک برای منوی متنوع قهوه.'],
  ['espresso-dual-boiler','coffee','اسپرسوساز بویلر دوقلو','espresso','☕',4_900_000,17,40,1,'کنترل دقیق دما برای باریستای حرفه‌ای.'],
  ['espresso-copper','coffee','اسپرسوساز مسی امضادار','espresso','☕',8_200_000,24,52,1,'مدل خاص با پرداخت مسی و ظاهر شاخص.'],
  ['espresso-heritage','coffee','اسپرسوساز میراث غذامذا','espresso','☕',13_500_000,34,68,1,'مدل کلکسیونی ویژه شعبه‌های سطح بالا.'],
  ['grinder-basic','coffee','آسیاب قهوه رومیزی','grinder','⚙️',75_000,1,5,1,'آسیاب اولیه برای آماده‌سازی دانه قهوه.'],
  ['grinder-burr','coffee','آسیاب تیغه‌مخروطی','grinder','⚙️',260_000,3,10,1,'آسیاب یکنواخت‌تر برای عصاره‌گیری بهتر.'],
  ['grinder-digital','coffee','آسیاب دیجیتال دقیق','grinder','⚙️',720_000,7,17,1,'تنظیم دقیق درجه و مقدار آسیاب.'],
  ['grinder-double','coffee','آسیاب دوقلو','grinder','⚙️',1_550_000,12,25,1,'دو مخزن مجزا برای ترکیب‌های مختلف.'],
  ['grinder-pro','coffee','آسیاب صنعتی باریستا','grinder','⚙️',3_200_000,19,37,1,'مدل صنعتی با بدنه مقاوم و ظرفیت بالا.'],
  ['coffee-brewer','coffee','قهوه‌ساز دمی','coffee-pot','🫖',180_000,2,8,1,'برای قهوه دمی و منوی تخصصی.'],
  ['tea-station','coffee','ایستگاه چای ایرانی','tea','🫖',390_000,5,14,1,'کتری و قوری هماهنگ برای سرو چای.'],
  ['stove-two','kitchen','اجاق گاز دو شعله','stove','🔥',180_000,3,8,1,'شروع آشپزخانه گرم غذامذا.'],
  ['stove-industrial','kitchen','اجاق صنعتی چهار شعله','stove','🔥',620_000,6,15,1,'سطح پخت بزرگ‌تر برای سفارش‌های هم‌زمان.'],
  ['grill-charcoal','kitchen','کباب‌پز زغالی','grill','🍢',850_000,7,18,1,'گریل مخصوص کباب و غذاهای ایرانی.'],
  ['grill-electric','kitchen','گریل برقی رومیزی','grill','🍳',1_250_000,9,22,1,'گریل کم‌جا با کنترل حرارت.'],
  ['hood-pro','kitchen','هود صنعتی استیل','hood','🌬️',1_700_000,11,26,1,'تهویه حرفه‌ای بالای خط پخت.'],
  ['fryer-double','kitchen','سرخ‌کن دوقلو','fryer','🍟',2_450_000,15,34,1,'دو مخزن مستقل برای منوی گرم.'],
  ['prep-counter','kitchen','میز آماده‌سازی استیل','counter','🔪',3_900_000,20,43,1,'سطح کاری بهداشتی و جادار.'],
  ['kitchen-pro-line','kitchen','خط کامل آشپزخانه','kitchen-line','🍲',7_800_000,30,62,1,'مجموعه حرفه‌ای برای رستوران بزرگ.'],
  ['fridge-under','cold','یخچال زیرکانتری','fridge','🧊',210_000,2,9,1,'نگهداری شیر و مواد اولیه نزدیک بار.'],
  ['fridge-glass','cold','یخچال ویترینی شیشه‌ای','fridge-glass','🧊',680_000,5,17,1,'نمایش نوشیدنی‌های سرد و بطری‌ها.'],
  ['freezer-tall','cold','فریزر ایستاده','fridge','❄️',1_150_000,8,22,1,'فضای نگهداری مواد منجمد.'],
  ['ice-maker','cold','یخ‌ساز صنعتی','ice-maker','🧊',1_900_000,12,29,1,'یخ مکعبی برای بار نوشیدنی سرد.'],
  ['blender-pro','cold','مخلوط‌کن حرفه‌ای','blender','🥤',2_650_000,16,36,1,'مناسب شیک، اسموتی و نوشیدنی‌های ترکیبی.'],
  ['cold-display','cold','ویترین نوشیدنی سرد','display','🥤',3_900_000,21,45,1,'ویترین روشن برای منوی خنک.'],
  ['syrup-rack','cold','استند سیروپ و تاپینگ','shelf','🍯',5_700_000,27,56,1,'چیدمان مرتب طعم‌دهنده‌ها و تاپینگ‌ها.'],
  ['cold-bar','cold','کانتر کامل بار سرد','bar','🍹',9_500_000,36,72,1,'ایستگاه یکپارچه برای نوشیدنی‌های سرد.'],
  ['oven-counter','bakery','فر رومیزی قنادی','oven','🥐',240_000,3,10,1,'فر جمع‌وجور برای شروع پخت شیرینی.'],
  ['oven-convection','bakery','فر کانوکشن','oven','🔥',780_000,6,18,1,'پخت یکنواخت برای کیک و کروسان.'],
  ['mixer-stand','bakery','همزن کاسه‌دار','mixer','🥣',1_100_000,8,22,1,'همزن مناسب خامه و خمیرهای سبک.'],
  ['proofer','bakery','تخمیرکننده خمیر','proofer','🥖',1_650_000,11,28,1,'کنترل دما و رطوبت برای خمیر.'],
  ['bakery-display','bakery','ویترین شیرینی دوطبقه','display','🍰',2_400_000,14,34,1,'نمایش کیک و شیرینی در فضای فروش.'],
  ['cake-fridge','bakery','یخچال کیک و دسر','fridge-glass','🍮',3_600_000,19,43,1,'نگهداری و نمایش دسرهای تازه.'],
  ['dough-table','bakery','میز کار قنادی مرمری','counter','🍪',5_400_000,26,56,1,'سطح حرفه‌ای برای آماده‌سازی خمیر.'],
  ['bakery-suite','bakery','کارگاه کامل قنادی','kitchen-line','🧁',9_200_000,36,76,1,'مجموعه ویژه تولید شیرینی در مقیاس بالا.'],
  ['counter-basic','furniture','پیشخوان چوبی ساده','counter','🪵',95_000,1,7,1,'پیشخوان اصلی و نقطه شروع سرویس‌دهی.'],
  ['counter-marble','furniture','پیشخوان سنگ مرمر','counter','🪨',620_000,6,17,1,'پیشخوان مدرن با صفحه سنگی.'],
  ['table-round','furniture','میز گرد دونفره','table','🪑',65_000,1,4,8,'میز کوچک مناسب گفت‌وگوهای دونفره.'],
  ['table-square','furniture','میز چهارنفره چوبی','table','🪑',155_000,3,8,8,'میز خانوادگی با چهار صندلی.'],
  ['table-marble','furniture','میز مرمری لوکس','table','🪑',480_000,8,15,6,'میز سنگی با پایه فلزی.'],
  ['chair-wood','furniture','صندلی چوبی کلاسیک','chair','🪑',32_000,1,3,12,'صندلی ساده و هماهنگ با میزهای چوبی.'],
  ['chair-upholstered','furniture','صندلی پارچه‌ای راحت','chair','🪑',115_000,4,7,12,'نشیمن نرم برای اقامت طولانی‌تر.'],
  ['bar-stool','furniture','صندلی بلند بار','stool','🪑',185_000,6,9,8,'مناسب کانتر و میزهای مرتفع.'],
  ['sofa-two','furniture','کاناپه دونفره','sofa','🛋️',560_000,9,18,4,'فضای نشستن راحت برای مهمان‌ها.'],
  ['booth-seat','furniture','نیمکت دیواری رستورانی','booth','🛋️',1_250_000,14,28,4,'نشیمن ثابت برای سالن پذیرایی.'],
  ['lounge-set','furniture','ست مبلمان VIP','sofa','🛋️',4_800_000,25,55,2,'مجموعه مبلمان ویژه بخش VIP.'],
  ['plant-small','decor','گلدان سبز کوچک','plant','🪴',25_000,1,3,10,'یک نقطه سبز برای دلنشین‌تر شدن فضا.'],
  ['plant-tall','decor','گیاه آپارتمانی بلند','plant','🌿',105_000,3,7,8,'گیاه بلند برای گوشه‌های سالن.'],
  ['wall-art','decor','تابلو هنری ایرانی','painting','🖼️',145_000,4,8,6,'اثر هنری الهام‌گرفته از نقش ایرانی.'],
  ['wall-clock','decor','ساعت دیواری چوبی','clock','🕰️',210_000,5,10,4,'جزئیات کاربردی و گرم برای دیوار.'],
  ['ceramic-vase','decor','گلدان سفالی دست‌ساز','vase','🏺',380_000,8,14,6,'دکور سرامیکی با حال‌وهوای ایرانی.'],
  ['book-shelf','decor','قفسه کتاب و مجله','shelf','📚',720_000,12,21,3,'گوشه مطالعه و انتظار مشتری.'],
  ['water-feature','decor','آبنمای رومیزی','fountain','⛲',1_550_000,18,34,2,'صدای آرام آب برای فضای استراحت.'],
  ['art-installation','decor','اثر هنری شاخص غذامذا','sculpture','✨',4_200_000,28,60,1,'اثر دکوراتیو ویژه شعبه‌های ممتاز.'],
  ['pendant-light','lighting','چراغ آویز ساده','lamp','💡',42_000,1,4,8,'نور گرم بالای میزهای کافه.'],
  ['wall-sconce','lighting','چراغ دیواری برنجی','sconce','🕯️',125_000,3,8,8,'نور جانبی ملایم برای دیوارها.'],
  ['track-light','lighting','ریل نورپردازی','lamp','✨',390_000,6,13,4,'نور متمرکز برای بخش‌های کاری.'],
  ['chandelier','lighting','لوستر مدرن','chandelier','💎',850_000,10,22,2,'چراغ مرکزی برای سالن اصلی.'],
  ['neon-light','lighting','تابلو نئون گرم','neon','🌟',1_450_000,14,30,2,'نور تزئینی برای دیوار شاخص.'],
  ['floor-lamp','lighting','آباژور ایستاده','lamp','🛋️',2_250_000,18,38,4,'نور موضعی کنار فضای نشیمن.'],
  ['smart-light','lighting','سیستم نور هوشمند','lamp','💡',4_100_000,25,56,1,'سناریوهای نوری هماهنگ در سالن.'],
  ['signature-light','lighting','نورپردازی امضادار','chandelier','✨',7_900_000,34,78,1,'چیدمان نور اختصاصی شعبه ویژه.'],
  ['cash-register','service','صندوق فروش ساده','cash','🧾',85_000,1,6,1,'ثبت و مدیریت سفارش‌های حضوری.'],
  ['menu-board','service','تابلوی منوی گچی','sign','📋',45_000,1,4,1,'نمایش منوی روز روی دیوار.'],
  ['service-shelf','service','قفسه سرو و تحویل','shelf','🍽️',220_000,4,10,2,'محل مرتب تحویل سفارش‌های آماده.'],
  ['water-dispenser','service','آبسردکن و آب‌جوش','dispenser','🚰',410_000,7,15,1,'خدمات نوشیدنی پایه برای مهمان‌ها.'],
  ['dishwasher','service','ماشین ظرف‌شویی صنعتی','dishwasher','✨',1_050_000,11,25,1,'تجهیزات شست‌وشوی سریع ظروف.'],
  ['pickup-counter','service','کانتر بیرون‌بر','counter','🛍️',1_850_000,16,35,1,'بخش تحویل سفارش‌های بیرون‌بر.'],
  ['host-stand','service','میز پذیرش و رزرو','cash','📒',3_400_000,23,50,1,'پذیرش مهمان و مدیریت میزها.'],
  ['service-suite','service','ایستگاه سرو یکپارچه','bar','🏆',6_800_000,33,74,1,'مجموعه کامل خدمات برای شعبه بزرگ.'],
];

export const CAFE_CATALOG = Object.freeze(rows.map(([id, category, name, kind, icon, baseCost, unlockLevel, prestige, maxOwned, description]) => Object.freeze({
  id, category, name, kind, icon, baseCost, unlockLevel, prestige, maxOwned, description, maxLevel: 5,
  billingSku: `ghazamaza.cafe.${id}`,
})));
const CATALOG_BY_ID = new Map(CAFE_CATALOG.map((item) => [item.id, item]));
export const CAFE_MAX_PLACED = 24;
export const CAFE_MAX_OWNED = 120;

const STARTER_ITEMS = [
  ['counter-basic', 46, 73], ['espresso-compact', 31, 57], ['grinder-basic', 16, 57],
  ['table-round', 76, 74], ['chair-wood', 68, 87], ['chair-wood', 86, 87],
  ['menu-board', 78, 25], ['plant-small', 10, 83], ['pendant-light', 50, 25], ['cash-register', 57, 69],
];

export function createInitialCafeState() {
  return {
    schema: 1,
    nextId: STARTER_ITEMS.length + 1,
    items: STARTER_ITEMS.map(([sku, x, y], index) => ({
      instanceId: `cafe-${index + 1}`,
      sku,
      level: 1,
      x,
      y,
      placed: true,
      rotation: 0,
    })),
    layoutRevision: 1,
  };
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const asInt = (value, fallback, min, max) => Number.isFinite(Number(value))
  ? clamp(Math.floor(Number(value)), min, max)
  : fallback;
const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeCafeState(raw, fallback = createInitialCafeState()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clone(fallback);
  const source = Array.isArray(raw.items) ? raw.items : fallback.items;
  const seen = new Set();
  const items = source.slice(0, CAFE_MAX_OWNED).flatMap((entry, index) => {
    if (!entry || typeof entry !== 'object' || !CATALOG_BY_ID.has(entry.sku)) return [];
    const def = CATALOG_BY_ID.get(entry.sku);
    const rawId = typeof entry.instanceId === 'string' ? entry.instanceId : `cafe-restored-${index + 1}`;
    const instanceId = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || `cafe-restored-${index + 1}`;
    if (seen.has(instanceId)) return [];
    seen.add(instanceId);
    return [{
      instanceId,
      sku: def.id,
      level: asInt(entry.level, 1, 1, def.maxLevel),
      x: clamp(Number.isFinite(Number(entry.x)) ? Number(entry.x) : 50, 5, 95),
      y: clamp(Number.isFinite(Number(entry.y)) ? Number(entry.y) : 65, 20, 92),
      placed: entry.placed !== false,
      rotation: asInt(entry.rotation, 0, -12, 12),
    }];
  });
  let placed = 0;
  for (const item of items) {
    if (item.placed && placed >= CAFE_MAX_PLACED) item.placed = false;
    if (item.placed) placed += 1;
  }
  const maxId = items.reduce((max, item) => {
    const match = item.instanceId.match(/^cafe-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return {
    schema: 1,
    nextId: Math.max(asInt(raw.nextId, maxId + 1, 1, 2_000_000_000), maxId + 1),
    items,
    layoutRevision: asInt(raw.layoutRevision, 1, 1, 2_000_000_000),
  };
}

export function getCafeItem(state, instanceId) {
  return state?.cafe?.items?.find((item) => item.instanceId === instanceId) || null;
}

export function getCafeDefinition(sku) { return CATALOG_BY_ID.get(sku) || null; }
export function countCafeOwned(state, sku) { return (state?.cafe?.items || []).filter((item) => item.sku === sku).length; }

export function cafePurchaseCost(state, sku) {
  const def = CATALOG_BY_ID.get(sku);
  if (!def) return null;
  const count = countCafeOwned(state, sku);
  if (count >= def.maxOwned) return null;
  return Math.ceil(def.baseCost * (1 + Math.max(0, count - 1) * 0.12) / 1_000) * 1_000;
}

export function cafeUpgradeCost(state, instanceId) {
  const entry = getCafeItem(state, instanceId);
  const def = entry && CATALOG_BY_ID.get(entry.sku);
  if (!entry || !def || entry.level >= def.maxLevel) return null;
  return Math.ceil(def.baseCost * (0.55 * Math.pow(entry.level, 1.65)) / 1_000) * 1_000;
}

function nextFreePosition(items) {
  const slots = [];
  const xs = [11, 26, 41, 56, 71, 86];
  const ys = [36, 53, 70, 87];
  for (const y of ys) for (const x of xs) slots.push({ x, y });
  const occupied = items.filter((item) => item.placed);
  return slots.find((slot) => occupied.every((item) => Math.hypot((item.x - slot.x) * 0.82, (item.y - slot.y) * 0.9) >= 10)) || null;
}

export function purchaseCafeItem(state, sku) {
  const def = CATALOG_BY_ID.get(sku);
  if (!def) return { ok: false, reason: 'unknown' };
  if (!state.cafe || !Array.isArray(state.cafe.items)) state.cafe = createInitialCafeState();
  if (state.level < def.unlockLevel) return { ok: false, reason: 'level', requiredLevel: def.unlockLevel };
  if (state.cafe.items.length >= CAFE_MAX_OWNED) return { ok: false, reason: 'capacity' };
  const cost = cafePurchaseCost(state, sku);
  if (cost === null) return { ok: false, reason: 'owned-limit' };
  if (!Number.isFinite(state.coins) || state.coins < cost) return { ok: false, reason: 'funds', cost };
  const hasRoom = state.cafe.items.filter((entry) => entry.placed).length < CAFE_MAX_PLACED;
  const position = hasRoom ? nextFreePosition(state.cafe.items) : null;
  state.coins -= cost;
  const instanceId = `cafe-${state.cafe.nextId++}`;
  const item = { instanceId, sku, level: 1, x: position?.x ?? 50, y: position?.y ?? 82, placed: Boolean(position), rotation: 0 };
  state.cafe.items.push(item);
  state.cafe.layoutRevision += 1;
  return { ok: true, cost, item: clone(item), stored: !item.placed };
}

export function upgradeCafeItem(state, instanceId) {
  const item = getCafeItem(state, instanceId);
  const cost = cafeUpgradeCost(state, instanceId);
  if (!item || cost === null) return { ok: false, reason: 'max-or-missing' };
  if (!Number.isFinite(state.coins) || state.coins < cost) return { ok: false, reason: 'funds', cost };
  state.coins -= cost;
  item.level += 1;
  state.cafe.layoutRevision += 1;
  return { ok: true, cost, item: clone(item) };
}

export function moveCafeItem(state, instanceId, x, y) {
  const item = getCafeItem(state, instanceId);
  if (!item || !item.placed) return { ok: false, reason: 'missing' };
  if (!Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return { ok: false, reason: 'position' };
  const next = { x: Math.round(clamp(Number(x), 8, 92)), y: Math.round(clamp(Number(y), 30, 88)) };
  const blocked = state.cafe.items.some((other) => other.instanceId !== instanceId && other.placed
    && Math.abs(other.x - next.x) < 9 && Math.abs(other.y - next.y) < 11);
  if (blocked) return { ok: false, reason: 'occupied' };
  item.x = next.x;
  item.y = next.y;
  state.cafe.layoutRevision += 1;
  return { ok: true, item: clone(item) };
}

export function storeCafeItem(state, instanceId) {
  const item = getCafeItem(state, instanceId);
  if (!item) return { ok: false, reason: 'missing' };
  item.placed = false;
  state.cafe.layoutRevision += 1;
  return { ok: true, item: clone(item) };
}

export function placeCafeItem(state, instanceId) {
  const item = getCafeItem(state, instanceId);
  if (!item) return { ok: false, reason: 'missing' };
  if (item.placed) return { ok: true, item: clone(item), unchanged: true };
  const hasRoom = state.cafe.items.filter((entry) => entry.placed).length < CAFE_MAX_PLACED;
  const position = hasRoom ? nextFreePosition(state.cafe.items) : null;
  if (!position) return { ok: false, reason: 'room-full' };
  Object.assign(item, position, { placed: true });
  state.cafe.layoutRevision += 1;
  return { ok: true, item: clone(item) };
}

/** Small, capped service-quality bonus for coin rewards from completed orders. */
export function getCafeOperationalBonus(state) {
  const weights = { coffee: 1, kitchen: 1.2, cold: 1, bakery: 1.1, service: 1, furniture: 0.4, decor: 0.2, lighting: 0.3 };
  const points = (state?.cafe?.items || []).filter((item) => item.placed).reduce((sum, item) => {
    const def = CATALOG_BY_ID.get(item.sku);
    return sum + (weights[def?.category] || 0) * Math.max(0, clamp(Number(item.level) || 1, 1, 5) - 1);
  }, 0);
  return Math.min(0.08, points * 0.003);
}

export function getCafeDecorationScore(state) {
  return (state?.cafe?.items || []).filter((item) => item.placed).reduce((score, item) => {
    const def = CATALOG_BY_ID.get(item.sku);
    return score + (def?.prestige || 0) * item.level;
  }, 0);
}

export function getCafeRating(score) {
  if (score >= 1_200) return { stars: 5, title: 'شعبهٔ افسانه‌ای' };
  if (score >= 650) return { stars: 4, title: 'کافهٔ ممتاز' };
  if (score >= 300) return { stars: 3, title: 'کافهٔ محبوب' };
  if (score >= 120) return { stars: 2, title: 'کافهٔ رو‌به‌رشد' };
  return { stars: 1, title: 'کافهٔ نوپا' };
}

/** Read-only public shape reserved for the future visitor/showcase feature. */
export function getCafeShowcaseSnapshot(state) {
  const rating = getCafeRating(getCafeDecorationScore(state));
  return {
    schema: 1,
    rating,
    decorationScore: getCafeDecorationScore(state),
    items: (state?.cafe?.items || []).filter((item) => item.placed).map((item) => ({
      sku: item.sku, level: item.level, x: item.x, y: item.y,
    })),
  };
}
