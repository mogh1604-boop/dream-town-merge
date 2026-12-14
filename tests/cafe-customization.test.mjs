import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAFE_CATEGORIES, CAFE_CATALOG, CAFE_MAX_OWNED, CAFE_MAX_PLACED,
  createInitialCafeState, normalizeCafeState, getCafeItem, getCafeDefinition,
  cafePurchaseCost, cafeUpgradeCost, purchaseCafeItem, upgradeCafeItem,
  moveCafeItem, storeCafeItem, placeCafeItem, getCafeDecorationScore,
  getCafeRating, getCafeShowcaseSnapshot, getCafeOperationalBonus,
} from '../cafe.mjs';
import { createInitialState, normalizeState, SAVE_VERSION } from '../game.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

test('catalog is a structured long-term progression set with unique IDs and eight real-world categories', () => {
  assert.equal(CAFE_CATALOG.length, 74);
  assert.equal(new Set(CAFE_CATALOG.map((item) => item.id)).size, 74);
  assert.equal(CAFE_CATEGORIES.length, 8);
  for (const item of CAFE_CATALOG) {
    assert.ok(CAFE_CATEGORIES.some((category) => category.id === item.category));
    assert.ok(item.baseCost > 0);
    assert.ok(item.unlockLevel >= 1);
    assert.equal(item.maxLevel, 5);
    assert.ok(item.description.length > 10);
  }
});

test('new café starts with a complete but modest, valid and editable room', () => {
  const cafe = createInitialCafeState();
  assert.equal(cafe.schema, 1);
  assert.equal(cafe.items.length, 10);
  assert.equal(new Set(cafe.items.map((item) => item.instanceId)).size, 10);
  assert.ok(cafe.items.every((item) => item.placed && getCafeDefinition(item.sku)));
  assert.ok(cafe.items.some((item) => item.sku === 'espresso-compact'));
  assert.ok(cafe.items.some((item) => item.sku === 'counter-basic'));
});

test('version-seven migration adds the starter café without changing coins, board, warehouse, orders or profile', () => {
  const old = createInitialState(1_800_000_000_000);
  old.version = 7;
  delete old.cafe;
  old.coins = 876_543;
  old.gems = 321;
  old.level = 9;
  old.playerName = 'بازیکن آزمایشی';
  old.inventory = [{ chain: 'wood', level: 2, id: 901 }];
  const beforeBoard = clone(old.board);
  const beforeOrders = old.orders.map((order) => ({ id: order.id, delivered: order.delivered, requires: clone(order.requires) }));
  const beforeProfile = clone(old.profile);
  const migrated = normalizeState(old);
  assert.equal(SAVE_VERSION, 8);
  assert.equal(migrated.version, 8);
  assert.equal(migrated.coins, 876_543);
  assert.equal(migrated.gems, 321);
  assert.equal(migrated.level, 9);
  assert.equal(migrated.playerName, 'بازیکن آزمایشی');
  assert.deepEqual(migrated.board, beforeBoard);
  assert.equal(migrated.inventory.length, 1);
  assert.equal(migrated.inventory[0].chain, 'wood');
  assert.equal(migrated.inventory[0].level, 2);
  assert.deepEqual(migrated.orders.map((order) => ({ id: order.id, delivered: order.delivered, requires: order.requires })), beforeOrders);
  assert.deepEqual(migrated.profile, beforeProfile);
  assert.equal(migrated.cafe.items.length, 10);
});

test('buying a café item debits coins once and adds a placed or stored instance', () => {
  const state = createInitialState();
  state.level = 3;
  const beforeCoins = state.coins;
  const beforeCount = state.cafe.items.length;
  const cost = cafePurchaseCost(state, 'stove-two');
  const result = purchaseCafeItem(state, 'stove-two');
  assert.equal(result.ok, true);
  assert.equal(result.cost, cost);
  assert.equal(state.coins, beforeCoins - cost);
  assert.equal(state.cafe.items.length, beforeCount + 1);
  assert.equal(getCafeItem(state, result.item.instanceId).sku, 'stove-two');
  assert.equal(result.stored, !result.item.placed);
});

test('insufficient funds and locked equipment leave wallet and inventory untouched', () => {
  const state = createInitialState();
  state.coins = 1;
  state.level = 3;
  const before = clone(state.cafe);
  const locked = purchaseCafeItem(state, 'espresso-pro');
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, 'level');
  assert.equal(state.coins, 1);
  const unaffordable = purchaseCafeItem(state, 'plant-tall');
  assert.equal(unaffordable.ok, false);
  assert.equal(unaffordable.reason, 'funds');
  assert.deepEqual(state.cafe, before);
});

test('catalog unlock level and per-item ownership cap are enforced', () => {
  const state = createInitialState();
  assert.equal(purchaseCafeItem(state, 'espresso-pro').reason, 'level');
  assert.equal(purchaseCafeItem(state, 'counter-basic').reason, 'owned-limit');
  assert.ok(CAFE_MAX_OWNED >= CAFE_CATALOG.length);
});

test('upgrades have a deterministic coin cost, increment one level and stop at level five', () => {
  const state = createInitialState();
  state.coins = 100_000_000;
  const item = state.cafe.items.find((entry) => entry.sku === 'counter-basic');
  const beforeCoins = state.coins;
  const firstCost = cafeUpgradeCost(state, item.instanceId);
  assert.ok(firstCost > 0);
  const first = upgradeCafeItem(state, item.instanceId);
  assert.equal(first.ok, true);
  assert.equal(first.item.level, 2);
  assert.equal(state.coins, beforeCoins - firstCost);
  assert.ok(cafeUpgradeCost(state, item.instanceId) > firstCost);
  assert.equal(upgradeCafeItem(state, item.instanceId).item.level, 3);
  assert.equal(upgradeCafeItem(state, item.instanceId).item.level, 4);
  assert.equal(upgradeCafeItem(state, item.instanceId).item.level, 5);
  assert.equal(cafeUpgradeCost(state, item.instanceId), null);
  assert.equal(upgradeCafeItem(state, item.instanceId).ok, false);
});

test('moving an item clamps it to the room, prevents overlaps and never consumes it', () => {
  const state = createInitialState();
  const item = state.cafe.items.find((entry) => entry.sku === 'counter-basic');
  const count = state.cafe.items.length;
  const blocked = moveCafeItem(state, item.instanceId, 31, 57);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'occupied');
  const moved = moveCafeItem(state, item.instanceId, -50, 0);
  assert.equal(moved.ok, true);
  assert.equal(moved.item.x, 8);
  assert.equal(moved.item.y, 30);
  assert.equal(state.cafe.items.length, count);
});

test('storing and replacing an item changes placement only and preserves instance identity', () => {
  const state = createInitialState();
  const item = state.cafe.items[0];
  const sku = item.sku;
  assert.equal(storeCafeItem(state, item.instanceId).ok, true);
  assert.equal(getCafeItem(state, item.instanceId).placed, false);
  const placed = placeCafeItem(state, item.instanceId);
  assert.equal(placed.ok, true);
  assert.equal(placed.item.instanceId, item.instanceId);
  assert.equal(placed.item.sku, sku);
  assert.equal(placed.item.placed, true);
});

test('save normalization limits room clutter without discarding owned equipment', () => {
  const slots = [];
  for (const y of [36, 53, 70, 87]) for (const x of [11, 26, 41, 56, 71, 86]) slots.push({ x, y });
  const items = slots.map((slot, index) => ({
    instanceId: `cafe-${index + 1}`,
    sku: CAFE_CATALOG[index % CAFE_CATALOG.length].id,
    level: 1,
    ...slot,
    placed: true,
  }));
  items.push({ instanceId: 'cafe-25', sku: 'wall-clock', level: 1, x: 50, y: 80, placed: true });
  const normalized = normalizeCafeState({ nextId: 26, items });
  assert.equal(normalized.items.length, 25);
  assert.equal(normalized.items.filter((item) => item.placed).length, CAFE_MAX_PLACED);
  assert.equal(normalized.items.filter((item) => !item.placed).length, 1);
  const placed = placeCafeItem({ cafe: normalized }, 'cafe-25');
  assert.equal(placed.ok, false);
  assert.equal(placed.reason, 'room-full');
});

test('purchases made after all 24 room slots are occupied go safely to inventory', () => {
  const state = createInitialState();
  state.level = 20;
  state.coins = 30_000_000;
  const slots = [];
  for (const y of [36, 53, 70, 87]) for (const x of [11, 26, 41, 56, 71, 86]) slots.push({ x, y });
  state.cafe.items = slots.map((slot, index) => ({
    instanceId: `cafe-${index + 1}`,
    sku: CAFE_CATALOG[index].id,
    level: 1,
    ...slot,
    placed: true,
  }));
  state.cafe.nextId = 25;
  const result = purchaseCafeItem(state, 'oven-counter');
  assert.equal(result.ok, true);
  assert.equal(result.stored, true);
  assert.equal(result.item.placed, false);
  assert.equal(state.cafe.items.filter((item) => item.placed).length, CAFE_MAX_PLACED);
  assert.equal(placeCafeItem(state, result.item.instanceId).reason, 'room-full');
});

test('decoration score and showcase contain only placed visual progress, never ranked points', () => {
  const state = createInitialState();
  const first = state.cafe.items[0];
  const initialScore = getCafeDecorationScore(state);
  storeCafeItem(state, first.instanceId);
  assert.equal(getCafeDecorationScore(state), initialScore - getCafeDefinition(first.sku).prestige);
  const snapshot = getCafeShowcaseSnapshot(state);
  assert.equal(snapshot.items.length, 9);
  assert.ok(snapshot.items.every((item) => Number.isInteger(item.level) && item.sku));
  assert.equal(typeof getCafeRating(initialScore).title, 'string');
  assert.ok(!('leaderboardPoints' in snapshot));
  assert.ok(!('ownerName' in snapshot) && !('handle' in snapshot), 'public identity must require a future explicit server-side consent flow');
});

test('cafe equipment rendering supports distinct level tiers and scene-first transparent objects', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../app.mjs', import.meta.url), 'utf8');
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /level-\$\{item\.level\}/);
  assert.match(app, /premiumDetails/);
  assert.match(css, /\.cafe-object\.level-2/);
  assert.match(css, /\.cafe-object\.level-3/);
  assert.match(css, /scene-first café equipment presentation/);
  assert.match(html, /assets\/cafe\/interior\.webp/);
});


test('five upgrade tiers have strictly rising costs and preserve old saved levels', () => {
  const state = createInitialState();
  state.coins = 100_000_000;
  const item = state.cafe.items.find((entry) => entry.sku === 'pendant-light');
  const costs = [];
  for (let tier = 1; tier < 5; tier += 1) {
    costs.push(cafeUpgradeCost(state, item.instanceId));
    const result = upgradeCafeItem(state, item.instanceId);
    assert.equal(result.ok, true);
    assert.equal(result.item.level, tier + 1);
  }
  assert.ok(costs.every((cost, index) => index === 0 || cost > costs[index - 1]));
  assert.equal(item.level, 5);
  assert.equal(cafeUpgradeCost(state, item.instanceId), null);
  assert.equal(upgradeCafeItem(state, item.instanceId).ok, false);
  const restored = normalizeCafeState({ items: [{ instanceId: 'old-tier-item', sku: 'pendant-light', level: 3, x: 50, y: 60, placed: true }] });
  assert.equal(restored.items[0].level, 3);
});

test('café equipment is rendered in independent readable zone grids, never over the room photograph', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../app.mjs', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(app, /cafe-zone-group/);
  assert.match(app, /cafe-equipment-card/);
  assert.match(html, /id="cafe-scene-objects" aria-label="تجهیزات فعال کافه"/);
  assert.match(css, /\.cafe-equipment-grid\s*\{/);
  assert.match(css, /\.cafe-room-objects\s*\{\s*position:static/);
});


test('active café equipment adds a small capped coin-only order bonus without affecting ranked score', () => {
  const state = createInitialState();
  const base = getCafeOperationalBonus(state);
  assert.equal(base, 0);
  for (const item of state.cafe.items) item.level = 5;
  assert.ok(getCafeOperationalBonus(state) > base && getCafeOperationalBonus(state) <= 0.08);
  const snapshot = getCafeShowcaseSnapshot(state);
  assert.ok(!('leaderboardPoints' in snapshot));
});
