import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS, START_ROWS, MAX_BOARD, CHAINS, REGIONS, createInitialState, normalizeState,
  addXp, mergeAt, spawnFromGenerator, speedUpGenerator, syncGeneratorProduction, syncStamina,
  fulfillOrder, canFulfillOrder, moveToWarehouse, returnFromWarehouse, openChest,
  claimDailyReward, boardSpace, upgradeBoard, buyWithCurrency, collectAllGenerators,
  sortBoard, createOrder, purchaseBaseItem, purchaseCosmetic, getSeasonProgress, claimSeasonReward,
  getSeasonalEvent, claimEventReward, claimAchievement, syncSeason, itemMarketValue, menuPriceToman, baseItemPrice, getAutoDeliveryQuote, autoFulfillOrders,
  generatorUpgradeCost, upgradeGenerator, createCourierOrder, findMergePairs,
} from '../game.mjs';

const now = 1_800_000_000_000;

function emptyState() {
  const state = createInitialState(now);
  state.board = Array(COLS * START_ROWS).fill(null);
  state.inventory = [];
  return state;
}

test('new save has a 7 by 6 board, starter items, resources and starter orders', () => {
  const state = createInitialState(now);
  assert.equal(state.board.length, COLS * START_ROWS);
  assert.equal(state.board.filter(Boolean).length, 12);
  assert.equal(state.orders.length, 2);
  assert.equal(state.coins, 320_000);
  assert.equal(state.gems, 12);
  assert.equal(state.settings.silent, false, 'background music starts by default on a fresh install');
});

test('new games start dark and an explicit light-mode choice survives save normalization', () => {
  const fresh = createInitialState(now);
  assert.equal(fresh.settings.theme, 'dark');
  assert.equal(fresh.settings.themePreferenceSet, false);

  const legacyLight = createInitialState(now);
  legacyLight.settings.theme = 'light';
  legacyLight.settings.themePreferenceSet = false;
  assert.equal(normalizeState(legacyLight).settings.theme, 'dark');

  const chosenLight = createInitialState(now);
  chosenLight.settings.theme = 'light';
  chosenLight.settings.themePreferenceSet = true;
  const restored = normalizeState(chosenLight);
  assert.equal(restored.settings.theme, 'light');
  assert.equal(restored.settings.themePreferenceSet, true);
});

test('merge assistant finds exact matching board pairs without changing inventory or state', () => {
  const state = emptyState();
  state.board[1] = { id: 'coffee-a', chain: 'wood', level: 2 };
  state.board[4] = { id: 'coffee-b', chain: 'wood', level: 2 };
  state.board[7] = { id: 'coffee-c', chain: 'wood', level: 2 };
  state.board[10] = { id: 'bean', chain: 'wood', level: 1 };
  state.board[12] = { id: 'herb', chain: 'farm', level: 2 };
  state.inventory.push({ id: 'stored-coffee', chain: 'wood', level: 2 });
  const before = JSON.stringify(state);
  assert.deepEqual(findMergePairs(state, 'wood', 2), [[1, 4]]);
  assert.deepEqual(findMergePairs(state, 'farm', 2), []);
  assert.deepEqual(findMergePairs(state, 'wood', 6), []);
  assert.deepEqual(findMergePairs(state, 'unknown', 2), []);
  assert.equal(JSON.stringify(state), before, 'finding pairs must not consume products or mutate the save');
});

test('all merge chains contain six levels and the six themed regions exist', () => {
  assert.equal(Object.keys(CHAINS).length, 6);
  for (const chain of Object.values(CHAINS)) assert.equal(chain.items.length, 6);
  assert.equal(REGIONS.length, 6);
  assert.deepEqual(REGIONS.map((x) => x.id), ['bazaar','garden','mountain','desert','coast','palace']);
});

test('merge combines only identical chain and level items', () => {
  const state = emptyState();
  state.board[0] = { id: 'a', chain: 'wood', level: 1 };
  state.board[1] = { id: 'b', chain: 'wood', level: 1 };
  const result = mergeAt(state, 0, 1);
  assert.equal(result.ok, true);
  assert.equal(state.board[0], null);
  assert.equal(state.board[1].level, 2);
  assert.equal(state.merges, 1);
  assert.equal(mergeAt(state, 0, 1).ok, false);
});

test('merge rejects different items, same cell, invalid cells and max-level items', () => {
  const state = emptyState();
  state.board[0] = { id: 'a', chain: 'wood', level: 1 };
  state.board[1] = { id: 'b', chain: 'farm', level: 1 };
  assert.equal(mergeAt(state, 0, 1).reason, 'different');
  assert.equal(mergeAt(state, 0, 0).reason, 'invalid');
  assert.equal(mergeAt(state, -1, 0).reason, 'invalid');
  state.board[1] = { id: 'c', chain: 'wood', level: 6 };
  state.board[0] = { id: 'd', chain: 'wood', level: 6 };
  assert.equal(mergeAt(state, 0, 1).reason, 'max');
});

test('merge collection is permanently unlocked at the sixth level', () => {
  const state = emptyState();
  state.board[0] = { id: 'a', chain: 'nature', level: 5 };
  state.board[1] = { id: 'b', chain: 'nature', level: 5 };
  const result = mergeAt(state, 0, 1);
  assert.equal(result.ok, true);
  assert.equal(result.collectionUnlocked, true);
  assert.equal(state.collections.nature, true);
});

test('generators accumulate idle output after elapsed time and cap stored items', () => {
  const state = createInitialState(now);
  const gen = state.generators.wood;
  assert.equal(gen.stored, 0);
  const produced = syncGeneratorProduction(state, now + gen.cooldown * 7);
  assert.ok(produced.some((x) => x.chain === 'wood' && x.count === 4));
  assert.equal(gen.stored, 4);
  syncGeneratorProduction(state, now + gen.cooldown * 10);
  assert.equal(gen.stored, 4);
});

test('generator output can be collected once and then respects its cooldown', () => {
  const state = createInitialState(now);
  const first = spawnFromGenerator(state, 'wood', now);
  assert.equal(first.ok, true);
  assert.equal(spawnFromGenerator(state, 'wood', now + 100).reason, 'cooldown');
  assert.equal(spawnFromGenerator(state, 'unknown', now).reason, 'missing');
  state.board = Array(42).fill({ chain: 'wood', level: 1 });
  state.generators.wood.stored = 1;
  assert.equal(spawnFromGenerator(state, 'wood', now).reason, 'full');
});

test('generator speed-up spends the selected currency and makes an item ready', () => {
  const state = emptyState();
  const gen = state.generators.wood;
  gen.readyAt = now + 60_000;
  const result = speedUpGenerator(state, 'wood', now, 'coins');
  assert.equal(result.ok, true);
  assert.equal(gen.stored, 1);
  assert.equal(spawnFromGenerator(state, 'wood', now).ok, true);
  state.gems = 0;
  gen.stored = 0;
  gen.readyAt = now + 300_000;
  assert.equal(speedUpGenerator(state, 'wood', now, 'gems').reason, 'funds');
});



test('generator upgrades spend coins, improve output speed and storage, and stop at level five', () => {
  const state = createInitialState(now);
  const generator = state.generators.wood;
  const initialCooldown = generator.cooldown;
  const initialCoins = state.coins;
  assert.equal(generatorUpgradeCost(state, 'wood'), 120_000);
  const first = upgradeGenerator(state, 'wood', now);
  assert.equal(first.ok, true);
  assert.equal(first.level, 2);
  assert.equal(generator.maxStored, 5);
  assert.ok(generator.cooldown < initialCooldown);
  assert.equal(state.coins, initialCoins - 120_000);
  state.coins = 2_000_000;
  upgradeGenerator(state, 'wood', now);
  upgradeGenerator(state, 'wood', now);
  upgradeGenerator(state, 'wood', now);
  assert.equal(generator.level, 5);
  assert.equal(generator.maxStored, 8);
  assert.equal(generatorUpgradeCost(state, 'wood'), null);
  assert.equal(upgradeGenerator(state, 'wood', now).reason, 'max');
});

test('generator upgrade fails safely when funds are low and does not change the device', () => {
  const state = createInitialState(now);
  state.coins = 119_999;
  const before = { ...state.generators.wood };
  const result = upgradeGenerator(state, 'wood', now);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'funds');
  assert.deepEqual(state.generators.wood, before);
});

test('phone orders unlock at level three, award a bonus, and are separate from counter orders', () => {
  const state = emptyState();
  const normalOrders = state.orders.map((order) => order.id);
  assert.equal(createCourierOrder(state, now).reason, 'locked');
  state.level = 3;
  const created = createCourierOrder(state, now);
  assert.equal(created.ok, true);
  assert.equal(state.courierOrder.channel, 'phone');
  assert.match(state.courierOrder.npc.line, /الو، سلام/);
  assert.ok(state.courierOrder.reward.coins > 0);
  assert.ok(state.courierOrder.reward.xp >= 19);
  assert.equal(createCourierOrder(state, now).reason, 'active');
  for (const requirement of state.courierOrder.requires) {
    for (let count = 0; count < requirement.qty; count++) {
      const slot = state.board.indexOf(null);
      assert.notEqual(slot, -1);
      state.board[slot] = { id: `courier-${slot}`, chain: requirement.chain, level: requirement.level };
    }
  }
  const payout = state.courierOrder.reward.coins;
  const delivered = fulfillOrder(state, state.courierOrder.id);
  assert.equal(delivered.ok, true);
  assert.equal(delivered.channel, 'phone');
  assert.ok(delivered.courier.name);
  assert.equal(state.courierOrder, null);
  assert.equal(state.deliveryOrdersDone, 1);
  assert.equal(state.ordersDone, 1);
  assert.equal(state.coins, 320_000 + payout);
  assert.ok(normalOrders.every((id) => state.orders.some((order) => order.id === id)), 'phone delivery must not remove counter orders');
  assert.equal(state.orders.length, 3, 'the regular order queue is replenished as usual');
});

test('active phone orders survive save normalization with a safe customer line and courier details', () => {
  const state = emptyState();
  state.level = 3;
  const created = createCourierOrder(state, now);
  assert.equal(created.ok, true);
  state.courierOrder.npc.line = 'الو، سلام! لطفاً دو تا قهوه برای شرکت بفرستین.';
  state.courierOrder.courier.name = 'سارا پیک';
  state.courierOrder.courier.etaMinutes = 9;
  const restored = normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.courierOrder.id, state.courierOrder.id);
  assert.equal(restored.courierOrder.npc.line, state.courierOrder.npc.line);
  assert.equal(restored.courierOrder.courier.name, 'سارا پیک');
  assert.equal(restored.courierOrder.courier.etaMinutes, 9);
  assert.equal(restored.courierOrder.channel, 'phone');
});

test('v6 saves migrate generator levels and courier progress while preserving existing board and wallet', () => {
  const old = createInitialState(now);
  old.version = 6;
  old.level = 4;
  old.coins = 987_654;
  old.deliveryOrdersDone = undefined;
  old.courierOrder = null;
  old.generators.wood.cooldown = 180_000;
  delete old.generators.wood.level;
  delete old.generators.wood.baseCooldown;
  const migrated = normalizeState(old);
  assert.equal(migrated.version, 8);
  assert.equal(migrated.level, 4);
  assert.equal(migrated.coins, 987_654);
  assert.equal(migrated.generators.wood.level, 1);
  assert.equal(migrated.generators.wood.maxStored, 4);
  assert.ok(migrated.cafe.items.length >= 10, 'older saves receive the starter cafe without losing game progress');
  assert.equal(migrated.deliveryOrdersDone, 0);
  assert.equal(migrated.courierOrder, null);
});

test('new kitchen and craft chains unlock their generators at the intended levels', () => {
  const state = createInitialState(now);
  assert.equal(spawnFromGenerator(state, 'kitchen', now).reason, 'locked');
  assert.equal(spawnFromGenerator(state, 'craft', now).reason, 'locked');
  addXp(state, 50 + 78 + 106);
  assert.equal(state.level, 4);
  assert.ok(state.generators.kitchen.readyAt > Date.now());
  assert.equal(spawnFromGenerator(state, 'kitchen', now).ok, true);
  assert.equal(spawnFromGenerator(state, 'craft', now).reason, 'locked');
  addXp(state, 134 + 162);
  assert.equal(state.level, 6);
  assert.ok(state.generators.craft.readyAt > Date.now());
  assert.equal(spawnFromGenerator(state, 'craft', now).ok, true);
});

test('collecting all ready generators uses one helper stamina and leaves manual merge available', () => {
  const state = createInitialState(now);
  const before = state.board.filter(Boolean).length;
  const result = collectAllGenerators(state, now);
  assert.equal(result.ok, true);
  assert.equal(result.made, 4);
  assert.equal(state.board.filter(Boolean).length, before + 4);
  assert.equal(state.stamina.value, 4);
  const mergeState = emptyState();
  mergeState.stamina.value = 0;
  mergeState.board[0] = { chain: 'wood', level: 1 };
  mergeState.board[1] = { chain: 'wood', level: 1 };
  assert.equal(mergeAt(mergeState, 0, 1).ok, true);
});

test('stamina regenerates elapsed intervals and caps at its maximum', () => {
  const state = createInitialState(now);
  state.stamina.value = 1;
  state.stamina.readyAt = now + 1000;
  assert.equal(syncStamina(state, now + state.stamina.regenMs * 3 + 1000), 4);
  assert.equal(state.stamina.value, 5);
  assert.equal(syncStamina(state, now + state.stamina.regenMs * 10), 0);
  assert.equal(state.stamina.value, 5);
});

test('order delivery consumes required item and grants currency and XP', () => {
  const state = emptyState();
  state.board[0] = { id: 'needed', chain: 'wood', level: 3 };
  const order = state.orders[0];
  assert.equal(canFulfillOrder(state, order), true);
  const before = state.coins;
  const result = fulfillOrder(state, order.id);
  assert.equal(result.ok, true);
  assert.equal(state.coins, before + 190_000);
  assert.equal(state.ordersDone, 1);
  assert.equal(state.board[0], null);
  assert.equal(state.orders.length, 3);
});

test('upgraded café equipment increases order coin rewards without changing XP or ranked events', () => {
  const basic = emptyState();
  const upgraded = emptyState();
  basic.board[0] = { id: 'needed-basic', chain: 'wood', level: 3 };
  upgraded.board[0] = { id: 'needed-upgraded', chain: 'wood', level: 3 };
  upgraded.cafe.items.find((item) => item.sku === 'espresso-compact').level = 5;
  const basicResult = fulfillOrder(basic, basic.orders[0].id);
  const upgradedResult = fulfillOrder(upgraded, upgraded.orders[0].id);
  assert.equal(basicResult.ok, true);
  assert.equal(upgradedResult.ok, true);
  assert.ok(upgradedResult.reward.coins > basicResult.reward.coins);
  assert.equal(upgradedResult.reward.xp, basicResult.reward.xp);
  assert.equal(upgraded.ordersDone, basic.ordersDone);
});

test('orders can consume exact quantities from both board and warehouse', () => {
  const state = emptyState();
  state.inventory.push({ id: 'inbox', chain: 'wood', level: 2 });
  state.board[0] = { id: 'onboard', chain: 'wood', level: 2 };
  state.orders = [{ id: 'two', npc: {}, requires: [{ chain: 'wood', level: 2, qty: 2 }], reward: { coins: 10, xp: 2, gems: 0, keys: {} } }];
  assert.equal(canFulfillOrder(state, state.orders[0]), true);
  assert.equal(fulfillOrder(state, 'two').ok, true);
  assert.equal(state.inventory.length, 0);
  assert.equal(state.board[0], null);
});

test('order is not consumed when requirements are missing', () => {
  const state = createInitialState(now);
  const before = state.coins;
  assert.equal(fulfillOrder(state, 'welcome-1').reason, 'items');
  assert.equal(state.coins, before);
  assert.equal(state.ordersDone, 0);
});

test('automatic delivery quotes the largest complete batch from board and warehouse without consuming items', () => {
  const state = emptyState();
  state.coins = 200_000;
  state.board[0] = { id: 'coffee-a', chain: 'wood', level: 1 };
  state.board[1] = { id: 'coffee-b', chain: 'wood', level: 1 };
  state.inventory = [{ id: 'pastry-a', chain: 'farm', level: 2 }];
  state.orders = [
    { id: 'order-coffee', npc: { name: 'مشتری اول', line: 'قهوه' }, requires: [{ chain: 'wood', level: 1, qty: 2 }], reward: { coins: 120_000, xp: 20, gems: 0, keys: {} }, delivered: false },
    { id: 'order-pastry', npc: { name: 'مشتری دوم', line: 'خامه' }, requires: [{ chain: 'farm', level: 2, qty: 1 }], reward: { coins: 80_000, xp: 15, gems: 0, keys: {} }, delivered: false },
    { id: 'order-missing', npc: { name: 'مشتری سوم', line: 'غذا' }, requires: [{ chain: 'kitchen', level: 5, qty: 1 }], reward: { coins: 500_000, xp: 40, gems: 0, keys: {} }, delivered: false },
  ];
  const before = JSON.stringify({ board: state.board, inventory: state.inventory, coins: state.coins, orders: state.orders });
  const quote = getAutoDeliveryQuote(state);
  assert.equal(quote.ok, true);
  assert.equal(quote.orderCount, 2);
  assert.deepEqual(quote.orderIds, ['order-coffee', 'order-pastry']);
  assert.ok(quote.feeCoins > 0);
  assert.ok(quote.netCoins > 0);
  assert.equal(JSON.stringify({ board: state.board, inventory: state.inventory, coins: state.coins, orders: state.orders }), before, 'a quote must not mutate the live save');
});

test('automatic delivery charges once and atomically consumes exact requested items', () => {
  const state = emptyState();
  state.coins = 200_000;
  state.board[0] = { id: 'coffee-a', chain: 'wood', level: 1 };
  state.board[1] = { id: 'coffee-b', chain: 'wood', level: 1 };
  state.inventory = [{ id: 'pastry-a', chain: 'farm', level: 2 }];
  state.orders = [
    { id: 'order-coffee', npc: { name: 'مشتری اول', line: 'قهوه' }, requires: [{ chain: 'wood', level: 1, qty: 2 }], reward: { coins: 120_000, xp: 20, gems: 0, keys: {} }, delivered: false },
    { id: 'order-pastry', npc: { name: 'مشتری دوم', line: 'خامه' }, requires: [{ chain: 'farm', level: 2, qty: 1 }], reward: { coins: 80_000, xp: 15, gems: 0, keys: {} }, delivered: false },
    { id: 'order-missing', npc: { name: 'مشتری سوم', line: 'غذا' }, requires: [{ chain: 'kitchen', level: 5, qty: 1 }], reward: { coins: 500_000, xp: 40, gems: 0, keys: {} }, delivered: false },
  ];
  const quote = getAutoDeliveryQuote(state);
  const beforeCoins = state.coins;
  const result = autoFulfillOrders(state, quote.orderIds);
  assert.equal(result.ok, true);
  assert.equal(result.deliveries.length, 2);
  assert.equal(result.feePaid, quote.feeCoins);
  assert.equal(state.coins, beforeCoins + quote.grossCoins - quote.feeCoins);
  assert.equal(state.board[0], null);
  assert.equal(state.board[1], null);
  assert.equal(state.inventory.length, 0);
  assert.ok(state.orders.some((order) => order.id === 'order-missing' && !order.delivered));
});

test('automatic delivery refuses stale previews and insufficient funds without partial changes', () => {
  const state = emptyState();
  state.coins = 1;
  state.board[0] = { id: 'coffee-a', chain: 'wood', level: 1 };
  state.board[1] = { id: 'coffee-b', chain: 'wood', level: 1 };
  state.orders = [{ id: 'order-coffee', npc: { name: 'مشتری', line: 'قهوه' }, requires: [{ chain: 'wood', level: 1, qty: 2 }], reward: { coins: 120_000, xp: 20, gems: 0, keys: {} }, delivered: false }];
  const quote = getAutoDeliveryQuote(state);
  assert.equal(quote.affordable, false);
  const before = JSON.stringify(state);
  assert.equal(autoFulfillOrders(state, quote.orderIds).reason, 'funds');
  assert.equal(JSON.stringify(state), before);
  state.coins = 200_000;
  state.board[0] = null;
  const beforeStale = JSON.stringify(state);
  assert.equal(autoFulfillOrders(state, quote.orderIds).reason, 'items');
  assert.equal(JSON.stringify(state), beforeStale);
});

test('repeated order deliveries complete all six regions in sequence', () => {
  const state = emptyState();
  let serial = 1;
  for (let regionIndex = 0; regionIndex < REGIONS.length; regionIndex += 1) {
    const goal = REGIONS[regionIndex].goal;
    for (let step = 0; step < goal; step += 1) {
      const id = `region-order-${serial}`;
      state.board[0] = { id: `item-${serial}`, chain: 'wood', level: 1 };
      state.orders = [{ id, npc: { name: 'آزمایش' }, requires: [{ chain: 'wood', level: 1, qty: 1 }], reward: { coins: 1, xp: 1, gems: 0, keys: {} } }];
      const result = fulfillOrder(state, id);
      assert.equal(result.ok, true);
      assert.equal(result.completedRegion, step === goal - 1);
      serial += 1;
    }
    if (regionIndex < REGIONS.length - 1) assert.equal(state.regionIndex, regionIndex + 1);
  }
  assert.equal(state.allRegionsCompleted, true);
  assert.equal(state.regionsCompleted, REGIONS.length);
});

test('warehouse round trip preserves an item and respects capacity', () => {
  const state = emptyState();
  state.board[0] = { id: 'a', chain: 'wood', level: 1 };
  const item = { ...state.board[0] };
  assert.equal(moveToWarehouse(state, 0).ok, true);
  assert.deepEqual(returnFromWarehouse(state, 0), { ok: true, slot: 0 });
  assert.deepEqual(state.board[0], item);
  state.inventory = Array(state.inventoryCapacity).fill({ chain: 'wood', level: 1 });
  assert.equal(moveToWarehouse(state, 0).reason, 'full');
});

test('bronze, silver and glass chests guarantee items from the correct level ranges', () => {
  for (const [type, low, high] of [['bronze',1,2],['silver',3,4],['glass',5,6]]) {
    const state = emptyState();
    state.keys[type] = 1;
    const result = openChest(state, type);
    assert.equal(result.ok, true);
    assert.ok(result.item.level >= low && result.item.level <= high);
    assert.equal(state.keys[type], 0);
  }
});

test('chests require matching keys and free board space', () => {
  const state = emptyState();
  assert.equal(openChest(state, 'silver').reason, 'key');
  state.keys.bronze = 1;
  state.board = Array(42).fill({ chain: 'wood', level: 1 });
  assert.equal(openChest(state, 'bronze').reason, 'full');
});

test('daily reward cannot be claimed twice on a single local date and missed days do not reset cycle', () => {
  const state = createInitialState(now);
  assert.equal(claimDailyReward(state, now).ok, true);
  assert.equal(claimDailyReward(state, now + 1000).reason, 'claimed');
  assert.equal(state.daily.nextDay, 2);
  assert.equal(claimDailyReward(state, now + 3 * 86_400_000).ok, true);
  assert.equal(state.daily.nextDay, 3);
});

test('Nowruz and Yalda events are date-bounded and have one-time rewards', () => {
  const nowruz = new Date(2027, 2, 21).getTime();
  const yalda = new Date(2026, 11, 21).getTime();
  assert.equal(getSeasonalEvent(nowruz).id, 'nowruz');
  assert.equal(getSeasonalEvent(yalda).id, 'yalda');
  assert.equal(getSeasonalEvent(new Date(2027, 5, 1).getTime()), null);
  const state = createInitialState(now);
  assert.equal(claimEventReward(state, nowruz).ok, true);
  assert.equal(claimEventReward(state, nowruz).reason, 'claimed');
  assert.equal(claimEventReward(state, new Date(2028, 2, 21).getTime()).ok, true);
});

test('season XP progresses and free rewards can be claimed only once at each threshold', () => {
  const state = createInitialState(now);
  const season = getSeasonProgress(state, now);
  assert.equal(season.tier, 0);
  state.season.xp = 120;
  assert.equal(claimSeasonReward(state, 1, false).ok, true);
  assert.equal(claimSeasonReward(state, 1, false).reason, 'claimed');
  assert.equal(claimSeasonReward(state, 1, true).reason, 'locked');
});

test('board upgrade costs currency, adds one row and cannot exceed ten rows', () => {
  const state = createInitialState(now);
  state.coins = 500_000;
  assert.equal(upgradeBoard(state).ok, true);
  assert.equal(state.board.length, 49);
  const gemState = createInitialState(now);
  gemState.gems = 20;
  assert.equal(upgradeBoard(gemState, 'gems').ok, true);
  gemState.board = Array(MAX_BOARD).fill(null);
  assert.equal(upgradeBoard(gemState).reason, 'max');
});

test('in-game key purchases use the matching wallet and reject unknown cash bundles', () => {
  const state = createInitialState(now);
  const beforeCoins = state.coins;
  assert.equal(buyWithCurrency(state, 'bronze_key').ok, true);
  assert.equal(state.coins, beforeCoins - 120_000);
  assert.equal(state.keys.bronze, 3);
  assert.equal(buyWithCurrency(state, 'coins_big').reason, 'invalid');
  assert.equal(buyWithCurrency(state, 'silver_key').ok, true);
  assert.equal(state.keys.silver, 1);
  state.gems = 4;
  assert.equal(buyWithCurrency(state, 'glass_key').reason, 'funds');
});

test('market sells only unlocked base items and checks space and balance', () => {
  const state = emptyState();
  assert.equal(purchaseBaseItem(state, 'wood').ok, true);
  assert.equal(purchaseBaseItem(state, 'nature').reason, 'locked');
  state.level = 3;
  state.coins = 0;
  assert.equal(purchaseBaseItem(state, 'nature').reason, 'funds');
  state.coins = 1000;
  state.board = Array(42).fill({ chain: 'wood', level: 1 });
  assert.equal(purchaseBaseItem(state, 'nature').reason, 'full');
});

test('jewelry unlocks distinct gameplay perks through active order rewards', () => {
  for (const [cosmetic, field] of [['lantern','coins'],['turquoise','xp'],['seasonal','coins']]) {
    const state = createInitialState(now);
    state.gems = 100;
    state.level = { lantern:3, turquoise:6, seasonal:10 }[cosmetic];
    assert.equal(purchaseCosmetic(state, cosmetic).ok, true);
    const order = state.orders[0];
    const original = { ...order.reward };
    state.board = Array(42).fill(null);
    let slot = 0;
    for (const req of order.requires) for (let i=0;i<req.qty;i++) state.board[slot++] = { chain:req.chain, level:req.level };
    const result = fulfillOrder(state, order.id);
    assert.equal(result.ok, true);
    assert.ok(result.reward[field] > original[field], `${cosmetic} should improve ${field}`);
  }
});

test('achievements grant staged gem rewards and a glass key at the last chest milestone', () => {
  const state = createInitialState(now);
  state.chestsOpened = 60;
  for (let i = 0; i < 4; i++) assert.equal(claimAchievement(state, 'chests').ok, true);
  assert.equal(state.keys.glass, 1);
  assert.equal(claimAchievement(state, 'unknown').ok, false);
});

test('old version-one saves migrate and malformed saves reset safely', () => {
  const old = createInitialState(now);
  old.version = 1;
  old.coins = 420;
  delete old.generators.nature;
  delete old.collections.nature;
  const migrated = normalizeState(old);
  assert.equal(migrated.version, 8);
  assert.ok(migrated.generators.nature);
  assert.equal(migrated.board.length, 42);
  const bad = normalizeState({ version: 999, board: [] });
  assert.equal(bad.version, 8);
  assert.equal(bad.board.length, 42);
});

test('leaderboard reward receipt IDs survive saves and reject malformed IDs', () => {
  const state = createInitialState();
  state.claimedLeaderboardRewardIds = ['123e4567-e89b-12d3-a456-426614174000', 'not-an-id'];
  const restored = normalizeState(state);
  assert.deepEqual(restored.claimedLeaderboardRewardIds, ['123e4567-e89b-12d3-a456-426614174000']);
});

test('board capacity helper and helper sorting are consistent and never double-charge unchanged boards', () => {
  const state = createInitialState(now);
  assert.equal(boardSpace(state), 30);
  state.stamina.readyAt = now + 60_000;
  // Put a farm item ahead of a wood item to force a real sort.
  const woodIndex = state.board.findIndex((item) => item?.chain === 'wood');
  const farmIndex = state.board.findIndex((item) => item?.chain === 'farm');
  [state.board[woodIndex], state.board[farmIndex]] = [state.board[farmIndex], state.board[woodIndex]];
  const first = sortBoard(state);
  assert.equal(first.ok, true);
  assert.equal(first.consumed, true);
  assert.equal(state.stamina.value, 4);
  const second = sortBoard(state);
  assert.equal(second.ok, true);
  assert.equal(second.alreadySorted, true);
  assert.equal(second.consumed, false);
  assert.equal(state.stamina.value, 4);
  // A board change allows the next sort to spend one more unit.
  const emptyIndex = state.board.indexOf(null);
  state.board[emptyIndex] = { id: 'later', chain: 'wood', level: 1 };
  const third = sortBoard(state);
  assert.equal(third.ok, true);
  assert.equal(state.stamina.value, 3);
});


test('legacy village saves keep progress but receive the cafe tutorial and fresh menu orders', () => {
  const old = createInitialState(now);
  old.level = 8;
  old.coins = 777_000;
  old.ordersDone = 19;
  old.regionIndex = 2;
  old.board[0] = { id: 'legacy-board-item', chain: 'wood', level: 4 };
  old.tutorial = { completed: true, step: 9, paused: false };
  old.orders = [{ id: 'legacy-order', npc: { name: 'ساکن قدیمی' }, requires: [{ chain: 'farm', level: 2, qty: 1 }], reward: { coins: 5_000, xp: 1, gems: 0, keys: {} }, delivered: false }];
  delete old.conceptVersion;
  const migrated = normalizeState(old);
  assert.equal(migrated.level, 8);
  assert.equal(migrated.coins, 777_000);
  assert.equal(migrated.ordersDone, 19);
  assert.equal(migrated.regionIndex, 2);
  assert.equal(migrated.board[0].id, 'legacy-board-item');
  assert.equal(migrated.conceptVersion, 2);
  assert.deepEqual(migrated.tutorial, { completed: false, step: 0, paused: false });
  assert.equal(migrated.orders.length, 2);
  assert.ok(migrated.orders.every((order) => order.npc.name !== 'ساکن قدیمی'));
  const minLevel = { wood: 3, farm: 3, decor: 3, nature: 3, kitchen: 5, craft: 4 };
  assert.ok(migrated.orders.every((order) => order.requires.every((req) => req.level >= minLevel[req.chain])));
});

test('damaged version-two saves are normalized into a safe playable state', () => {
  const repaired = normalizeState({
    version: 2,
    level: -80,
    coins: 'lots',
    gems: -12,
    ordersDone: null,
    keys: { bronze: 'bad', silver: -5 },
    generators: { wood: { readyAt: 'soon', cooldown: -1 }, injected: { readyAt: 1, cooldown: 1 } },
    settings: { music: 900, silent: 'false' },
    board: [{ id: 'x', chain: 'unknown', level: 99 }],
    inventory: 'not-an-array',
    orders: [{ id: '<bad>', requires: [{ chain: 'unknown', level: 1, qty: 1 }] }],
  });
  assert.equal(repaired.level, 1);
  assert.equal(repaired.coins, 320_000);
  assert.equal(repaired.gems, 0);
  assert.equal(repaired.keys.bronze, 2);
  assert.deepEqual(Object.keys(repaired.generators).sort(), ['craft', 'decor', 'farm', 'kitchen', 'nature', 'wood']);
  assert.equal(repaired.settings.music, 100);
  assert.equal(repaired.settings.silent, false);
  assert.equal(repaired.board.length, 42);
  assert.equal(repaired.orders.length, 2);
  assert.equal(repaired.inventory.length, 0);
});


test('v2 save migration preserves progress while adding player identity and sort marker', () => {
  const old = createInitialState(now);
  old.version = 2;
  old.playerName = 'مریم\u0000';
  old.coins = 987;
  old.settings.silent = true;
  old.settings.silentModeSet = true;
  const migrated = normalizeState(old);
  assert.equal(migrated.version, 8);
  assert.equal(migrated.playerName, 'مریم');
  assert.equal(migrated.coins, 987_000);
  assert.equal(migrated.settings.silent, true);
  assert.equal(migrated.lastSortSignature, null);
});

test('generated orders match the new cafe menu and do not ask customers for raw ingredients', () => {
  const state = createInitialState(now);
  state.level = 20;
  state.orders = [];
  state.ordersDone = 2;
  // Exercise several deterministic seeds and assert the customer and menu chain stay compatible.
  const generated = Array.from({ length: 60 }, (_, i) => {
    const copy = { ...state, orders: [], serial: i + 1, ordersDone: i };
    return createOrder(copy, `test-${i}`);
  });
  const mahtabOrders = generated.filter((order) => order.npc.name === 'خانم مهتاب');
  for (const order of mahtabOrders) {
    assert.equal(order.requires[0].chain, 'farm');
    assert.ok(order.requires[0].level >= 4);
    assert.doesNotMatch(order.npc.line, /جوانه|بذر/);
    assert.match(order.npc.line, /کیک|مافین|چیزکیک|کروسان|شیرینی|عصرونه/);
  }
  for (const order of generated) {
    const req = order.requires[0];
    const valid = req.chain === 'wood'
      ? ['نرگس خانم', 'رها', 'استاد بهرام']
      : req.chain === 'farm'
        ? ['نرگس خانم', 'رها', 'خانم مهتاب']
        : req.chain === 'decor'
          ? ['آرمان', 'خانم مهتاب', 'استاد بهرام']
          : req.chain === 'nature'
            ? ['نرگس خانم', 'عمو رحیم', 'رها']
            : req.chain === 'kitchen'
              ? ['آرمان', 'خانم مهتاب']
              : ['نرگس خانم', 'رها', 'استاد بهرام'];
    assert.ok(valid.includes(order.npc.name));
  }
});

test('kitchen and craft product lines unlock progressively and stay out of early orders and chests', () => {
  const state = createInitialState(now);
  const earlyOrders = Array.from({ length: 60 }, (_, i) => createOrder({ ...state, orders: [], serial: i + 1, ordersDone: 0 }, `early-${i}`));
  assert.ok(earlyOrders.every((order) => order.requires.every((req) => !['kitchen', 'craft'].includes(req.chain))));
  state.keys.glass = 1;
  const earlyChest = openChest(state, 'glass');
  assert.ok(earlyChest.ok);
  assert.ok(!['kitchen', 'craft'].includes(earlyChest.item.chain));

  state.level = 8;
  const laterOrders = Array.from({ length: 120 }, (_, i) => createOrder({ ...state, orders: [], serial: i + 1, ordersDone: 0 }, `later-${i}`));
  const chains = new Set(laterOrders.flatMap((order) => order.requires.map((req) => req.chain)));
  assert.ok(chains.has('kitchen'));
  assert.ok(chains.has('craft'));
});

test('merges and generators record discovered products for the item encyclopedia', () => {
  const state = emptyState();
  state.board[0] = { id: 'a', chain: 'wood', level: 1 };
  state.board[1] = { id: 'b', chain: 'wood', level: 1 };
  assert.equal(mergeAt(state, 0, 1).ok, true);
  assert.ok(state.discoveredItems.includes('wood_2'));
  state.generators.farm.stored = 1;
  assert.equal(spawnFromGenerator(state, 'farm', now).ok, true);
  assert.ok(state.discoveredItems.includes('farm_1'));
});

test('legacy v3 save migration preserves progress and seeds encyclopedia discoveries', () => {
  const old = createInitialState(now);
  old.version = 3;
  old.coins = 1234;
  old.board[0] = { id: 'saved-wood-3', chain: 'wood', level: 3 };
  old.collections.wood = true;
  delete old.discoveredItems;
  delete old.renovationCycle;
  const migrated = normalizeState(old);
  assert.equal(migrated.version, 8);
  assert.equal(migrated.coins, 1_234_000);
  assert.equal(migrated.renovationCycle, 0);
  assert.ok(migrated.discoveredItems.includes('wood_3'));
  assert.ok(migrated.discoveredItems.includes('wood_6'));
});

test('some midgame orders request two distinct product lines and include both in dialogue', () => {
  const state = createInitialState(now);
  state.level = 8;
  const generated = Array.from({ length: 60 }, (_, i) => createOrder({ ...state, orders: [], serial: i + 1, ordersDone: i }, `multi-${i}`));
  const multi = generated.find((order) => order.requires.length === 2);
  assert.ok(multi, 'at least one generated order should have two ingredients');
  assert.notEqual(multi.requires[0].chain, multi.requires[1].chain);
  assert.ok(multi.npc.line.includes('در کنارش'));
  const restored = normalizeState({ ...state, orders: [multi] });
  assert.equal(restored.orders[0].requires.length, 2);
  assert.ok(restored.orders[0].npc.line.includes('در کنارش'));
});

test('palace renovations continue after the six-region story and reward repeat cycles', () => {
  const state = emptyState();
  state.regionIndex = REGIONS.length - 1;
  state.regionsCompleted = REGIONS.length;
  state.allRegionsCompleted = true;
  state.regionProgress = REGIONS.at(-1).goal - 1;
  const before = state.coins;
  state.board[0] = { id: 'last-need', chain: 'wood', level: 1 };
  state.orders = [{ id: 'cycle-finish', npc: {}, requires: [{ chain: 'wood', level: 1, qty: 1 }], reward: { coins: 10, xp: 1, gems: 0, keys: {} } }];
  const result = fulfillOrder(state, 'cycle-finish');
  assert.equal(result.ok, true);
  assert.equal(result.completedRegion, true);
  assert.equal(result.completedCycle, true);
  assert.equal(result.completedGame, false);
  assert.equal(state.renovationCycle, 1);
  assert.equal(state.regionProgress, 0);
  assert.ok(state.coins > before + 10);
});

test('season pass renews after each four-week period and resets the free track', () => {
  const state = createInitialState(now);
  state.season.xp = 840;
  state.season.claimedFree = [1, 2, 3];
  state.season.premium = true;
  const next = getSeasonProgress(state, now + 28 * 86_400_000 + 5_000);
  assert.equal(next.season, 1);
  assert.equal(next.day, 1);
  assert.equal(next.xp, 0);
  assert.deepEqual(state.season.claimedFree, []);
  assert.equal(state.season.premium, false);
  assert.equal(syncSeason(state, now + 28 * 86_400_000 + 5_000), 1);
});


test('toman economy values products by chain and merge level and keeps the early hourly target in range', () => {
  const state = createInitialState(now);
  assert.equal(state.coins, 320_000);
  assert.ok(itemMarketValue('craft', 3, 1) > itemMarketValue('wood', 3, 1));
  assert.equal(menuPriceToman('wood', 3), 180_000);
  assert.equal(menuPriceToman('decor', 6), 590_000);
  assert.ok(itemMarketValue('wood', 4, 1) > itemMarketValue('wood', 3, 1));
  assert.ok(itemMarketValue('wood', 2, 10) > itemMarketValue('wood', 2, 1));
  assert.ok(baseItemPrice(state, 'craft') > baseItemPrice(state, 'wood'));
  assert.ok(baseItemPrice(state, 'wood') * 2 > state.orders[0].reward.coins, 'buying two base items from the convenience market must not create an order-arbitrage profit');
  const generated = Array.from({length: 30}, (_, i) => createOrder({...state, orders: [], serial: i + 1, ordersDone: i}, `economy-${i}`));
  const average = generated.reduce((sum, order) => sum + order.reward.coins, 0) / generated.length;
  assert.ok(average >= 145_000 && average <= 220_000, `expected early cafe orders to average near 180k toman, got ${average}`);
});


test('automatic delivery setting defaults on for old saves and preserves an explicit opt-out', () => {
  const state = createInitialState(now);
  const oldSave = normalizeState({ ...state, version: 5, settings: { ...state.settings, autoDelivery: undefined } });
  assert.equal(oldSave.settings.autoDelivery, true);
  const optedOut = normalizeState({ ...state, version: 6, settings: { ...state.settings, autoDelivery: false } });
  assert.equal(optedOut.settings.autoDelivery, false);
});

test('profile defaults are added to existing v5 saves without resetting progress', () => {
  const prior = createInitialState(now);
  prior.version = 5;
  prior.level = 8;
  prior.coins = 765_432;
  delete prior.profile;
  const normalized = normalizeState(prior);
  assert.equal(normalized.level, 8);
  assert.equal(normalized.coins, 765_432);
  assert.deepEqual(normalized.profile, { avatarId: 'boy-child', photoData: '', handle: '', handleVerified: false });
});

test('online handle metadata migrates safely and survives profile normalization', () => {
  const prior = createInitialState(now);
  prior.profile.handle = 'CafeOwner_7';
  prior.profile.handleVerified = true;
  const normalized = normalizeState(prior);
  assert.equal(normalized.profile.handle, 'cafeowner_7');
  assert.equal(normalized.profile.handleVerified, true);
  const old = { ...prior, version: 5, profile: { avatarId: 'girl-child', photoData: '' } };
  const migrated = normalizeState(old);
  assert.equal(migrated.profile.handle, '');
  assert.equal(migrated.profile.handleVerified, false);
});

test('profile avatar and compressed local photo survive save normalization', () => {
  const prior = createInitialState(now);
  prior.profile = { avatarId: 'elder-woman', photoData: `data:image/jpeg;base64,${'A'.repeat(160)}` };
  const normalized = normalizeState(prior);
  assert.equal(normalized.profile.avatarId, 'elder-woman');
  assert.equal(normalized.profile.photoData, prior.profile.photoData);
  const unsafe = normalizeState({ ...prior, profile: { avatarId: '../invalid', photoData: 'https://example.com/image.jpg' } });
  assert.deepEqual(unsafe.profile, { avatarId: 'boy-child', photoData: '', handle: '', handleVerified: false });
});

test('v4 saves migrate legacy coin balances and pending orders without losing progress', () => {
  const old = createInitialState(now);
  old.version = 4;
  old.coins = 250;
  old.stats.totalCoinsEarned = 120;
  old.orders[0].reward.coins = 70;
  const migrated = normalizeState(old);
  assert.equal(migrated.version, 8);
  assert.equal(migrated.coins, 250_000);
  assert.equal(migrated.stats.totalCoinsEarned, 120_000);
  assert.equal(migrated.orders[0].reward.coins, 70_000);
  assert.equal(migrated.level, old.level);
  assert.equal(migrated.gems, old.gems);
});


test('customer orders become more varied at higher levels and VIP orders pay a clear bonus', () => {
  const early = createInitialState(now);
  const easyOrders = Array.from({ length: 30 }, (_, i) => createOrder({ ...early, orders: [], serial: i + 1, ordersDone: i }, `easy-${i}`));
  assert.ok(easyOrders.every((order) => order.kind === 'standard'));
  assert.ok(easyOrders.every((order) => order.requires.length === 1));

  const advanced = createInitialState(now);
  advanced.level = 10;
  const orders = Array.from({ length: 70 }, (_, i) => createOrder({ ...advanced, orders: [], serial: i + 1, ordersDone: i }, `advanced-${i}`));
  const vip = orders.filter((order) => order.kind === 'vip');
  assert.ok(vip.length > 0);
  assert.ok(vip.every((order) => order.requires.length === 2));
  assert.ok(vip.every((order) => order.reward.xp >= 10));
  assert.ok(vip.every((order) => order.npc.line.length <= 110));
});


test('special cafe decorations unlock by level before they can be obtained with gems', () => {
  const state = createInitialState(now);
  state.gems = 100;
  assert.equal(purchaseCosmetic(state, 'lantern').reason, 'locked');
  assert.equal(purchaseCosmetic(state, 'turquoise').reason, 'locked');
  assert.equal(purchaseCosmetic(state, 'seasonal').reason, 'locked');
  state.level = 3;
  assert.equal(purchaseCosmetic(state, 'lantern').ok, true);
  assert.equal(purchaseCosmetic(state, 'turquoise').reason, 'locked');
});
