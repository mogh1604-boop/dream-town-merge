import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS, START_ROWS, SAVE_VERSION, COURIER_BASE_SLOTS, COURIER_MAX_SLOTS, COURIER_QUEUE_SIZE,
  createInitialState, normalizeState, dispatchCourier, syncCourierJobs, speedUpCourierJob,
  purchaseCourierSlot, createPhoneOrder, canFulfillOrder,
} from '../game.mjs';

const now = 1_800_000_000_000;

function emptyState() {
  const state = createInitialState(now);
  state.board = Array(COLS * START_ROWS).fill(null);
  state.inventory = [];
  while (state.phoneOrders.length < COURIER_QUEUE_SIZE) state.phoneOrders.push(createPhoneOrder(state));
  return state;
}

function stockOrder(state, order) {
  for (const req of order.requires) {
    for (let i = 0; i < req.qty; i++) {
      const idx = state.board.indexOf(null);
      state.board[idx] = { id: `stock-${state.serial++}`, chain: req.chain, level: req.level };
    }
  }
}

test('a fresh save starts with a full phone-order queue and one courier slot', () => {
  const state = createInitialState(now);
  assert.equal(state.phoneOrders.length, COURIER_QUEUE_SIZE);
  assert.equal(state.courierSlots, COURIER_BASE_SLOTS);
  assert.equal(state.courierJobs.length, 0);
  for (const order of state.phoneOrders) {
    assert.equal(order.kind, 'phone');
    assert.ok(order.npc?.line?.length > 0);
    assert.ok(order.requires.length >= 1);
  }
});

test('dispatching a courier consumes the exact items, refills the queue, and blocks a second trip without a free slot', () => {
  const state = emptyState();
  const order = state.phoneOrders[0];
  stockOrder(state, order);
  const result = dispatchCourier(state, order.id, now);
  assert.equal(result.ok, true);
  assert.equal(state.courierJobs.length, 1);
  assert.equal(state.phoneOrders.length, COURIER_QUEUE_SIZE);
  assert.ok(!state.phoneOrders.some((o) => o.id === order.id));
  assert.equal(state.board.some((cell) => cell && cell.chain === order.requires[0].chain && cell.level === order.requires[0].level), false);

  const order2 = state.phoneOrders[0];
  stockOrder(state, order2);
  const blocked = dispatchCourier(state, order2.id, now);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'busy');
});

test('dispatch refuses an order whose items are not ready yet', () => {
  const state = emptyState();
  const order = state.phoneOrders[0];
  const result = dispatchCourier(state, order.id, now);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'items');
  assert.equal(state.courierJobs.length, 0);
});

test('a courier only pays out once its delivery timer has elapsed, and credits coins, xp and gems', () => {
  const state = emptyState();
  const order = state.phoneOrders[0];
  stockOrder(state, order);
  const { job } = dispatchCourier(state, order.id, now);
  const tooEarly = syncCourierJobs(state, job.readyAt - 1000);
  assert.equal(tooEarly.length, 0);
  assert.equal(state.courierJobs.length, 1);

  const coinsBefore = state.coins;
  const xpBefore = state.xp;
  const completed = syncCourierJobs(state, job.readyAt);
  assert.equal(completed.length, 1);
  assert.equal(state.courierJobs.length, 0);
  assert.equal(state.coins, coinsBefore + job.reward.coins);
  assert.ok(state.xp >= xpBefore);
});

test('speeding up a courier charges the wallet and completes the trip immediately once synced', () => {
  const state = emptyState();
  const order = state.phoneOrders[0];
  stockOrder(state, order);
  const { job } = dispatchCourier(state, order.id, now);
  state.gems = 50;
  const refusal = speedUpCourierJob(state, job.id, now, 'gems');
  assert.equal(refusal.ok, true);
  assert.ok(state.gems < 50);
  const completed = syncCourierJobs(state, now);
  assert.equal(completed.length, 1);

  const alreadyDone = speedUpCourierJob(state, job.id, now, 'gems');
  assert.equal(alreadyDone.ok, false);
  assert.equal(alreadyDone.reason, 'missing');
});

test('speed-up is refused for insufficient funds without charging anything', () => {
  const state = emptyState();
  const order = state.phoneOrders[0];
  stockOrder(state, order);
  const { job } = dispatchCourier(state, order.id, now);
  state.gems = 0;
  const result = speedUpCourierJob(state, job.id, now, 'gems');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'funds');
  assert.equal(state.gems, 0);
});

test('buying a courier slot is gated by level, costs gems, and is capped at the maximum', () => {
  const state = emptyState();
  state.level = 1;
  state.gems = 999;
  const tooLow = purchaseCourierSlot(state);
  assert.equal(tooLow.ok, false);
  assert.equal(tooLow.reason, 'locked');
  assert.equal(state.courierSlots, COURIER_BASE_SLOTS);

  state.level = 5;
  state.gems = 0;
  const noFunds = purchaseCourierSlot(state);
  assert.equal(noFunds.ok, false);
  assert.equal(noFunds.reason, 'funds');

  state.gems = 999;
  const bought = purchaseCourierSlot(state);
  assert.equal(bought.ok, true);
  assert.equal(state.courierSlots, 2);

  state.level = 20;
  const boughtAgain = purchaseCourierSlot(state);
  assert.equal(boughtAgain.ok, true);
  assert.equal(state.courierSlots, COURIER_MAX_SLOTS);

  const atCap = purchaseCourierSlot(state);
  assert.equal(atCap.ok, false);
  assert.equal(atCap.reason, 'max');
});

test('an extra courier slot lets two deliveries run at the same time', () => {
  const state = emptyState();
  state.level = 5;
  state.gems = 100;
  assert.equal(purchaseCourierSlot(state).ok, true);
  assert.equal(state.courierSlots, 2);

  const orderA = state.phoneOrders[0];
  stockOrder(state, orderA);
  assert.equal(dispatchCourier(state, orderA.id, now).ok, true);

  const orderB = state.phoneOrders[0];
  stockOrder(state, orderB);
  assert.equal(dispatchCourier(state, orderB.id, now).ok, true);
  assert.equal(state.courierJobs.length, 2);
});

test('a save from before this feature (version 6) migrates cleanly to a full phone-order queue', () => {
  const legacy = createInitialState(now);
  legacy.version = 6;
  delete legacy.courierSlots;
  delete legacy.courierJobs;
  delete legacy.phoneOrders;
  const migrated = normalizeState(legacy);
  assert.equal(migrated.version, SAVE_VERSION);
  assert.equal(migrated.courierSlots, COURIER_BASE_SLOTS);
  assert.deepEqual(migrated.courierJobs, []);
  assert.equal(migrated.phoneOrders.length, COURIER_QUEUE_SIZE);
});

test('a corrupted or tampered phone-order / courier save is sanitized instead of crashing', () => {
  const state = createInitialState(now);
  const tampered = {
    ...state,
    courierSlots: 999,
    courierJobs: [{ id: 'x' }, { id: 'y', requires: [{ chain: 'not-a-chain', level: 99 }], reward: {} }, null],
    phoneOrders: [{ id: 'z', requires: [{ chain: 'wood', level: 999, qty: 1 }] }, 'garbage'],
  };
  const migrated = normalizeState(tampered);
  assert.ok(migrated.courierSlots <= COURIER_MAX_SLOTS);
  assert.equal(migrated.courierJobs.length, 0);
  assert.equal(migrated.phoneOrders.length, COURIER_QUEUE_SIZE);
  for (const order of migrated.phoneOrders) {
    assert.ok(order.requires.every((r) => r.level >= 1 && r.level <= 6));
  }
});

test('every phone order can actually be fulfilled once its exact items are on the board', () => {
  const state = emptyState();
  for (const order of state.phoneOrders) {
    const probe = emptyState();
    probe.phoneOrders = [order];
    stockOrder(probe, order);
    assert.equal(canFulfillOrder(probe, order), true);
  }
});
