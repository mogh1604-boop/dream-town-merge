import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CHAINS, createInitialState, findMergePairs, mergeAllPairsAtLevel, sortBoard } from '../game.mjs';

const item = (id, chain, level, extra = {}) => ({ id, chain, level, ...extra });

function emptyBoard(state, size = 42) {
  state.board = Array(size).fill(null);
  return state;
}

test('batch merge consumes each exact pair once and leaves other chains untouched', () => {
  const state = emptyBoard(createInitialState());
  state.board[0] = item('wood-a', 'wood', 1);
  state.board[1] = item('wood-b', 'wood', 1);
  state.board[2] = item('wood-c', 'wood', 1);
  state.board[3] = item('wood-d', 'wood', 1);
  state.board[4] = item('wood-locked', 'wood', 1, { reserved: true });
  state.board[5] = item('farm-a', 'farm', 1);
  state.board[6] = item('farm-b', 'farm', 1);

  const pairs = findMergePairs(state, 'wood', 1);
  assert.deepEqual(pairs, [[0, 1], [2, 3]]);
  const result = mergeAllPairsAtLevel(state, 'wood', 1);
  assert.equal(result.ok, true);
  assert.equal(result.count, 2);
  assert.equal(state.board[0], null);
  assert.equal(state.board[1].chain, 'wood');
  assert.equal(state.board[1].level, 2);
  assert.equal(state.board[2], null);
  assert.equal(state.board[3].chain, 'wood');
  assert.equal(state.board[3].level, 2);
  assert.equal(state.board[4].reserved, true);
  assert.equal(state.board[5].chain, 'farm');
  assert.equal(state.board[6].chain, 'farm');
  assert.equal(state.merges, 2);
});

test('batch merge with no exact pair leaves board and economy unchanged', () => {
  const state = emptyBoard(createInitialState());
  state.board[0] = item('wood-a', 'wood', 1);
  state.board[1] = item('wood-b', 'wood', 2);
  const before = structuredClone(state);
  const result = mergeAllPairsAtLevel(state, 'wood', 1);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'noPairs');
  assert.deepEqual(state.board, before.board);
  assert.equal(state.coins, before.coins);
  assert.equal(state.gems, before.gems);
  assert.equal(state.merges, before.merges);
});

test('sort keeps locked and reserved items in their original slots and preserves all items', () => {
  const state = emptyBoard(createInitialState());
  state.board[0] = item('wood-high', 'wood', 4);
  state.board[1] = item('pinned-decor', 'decor', 2, { locked: true });
  state.board[2] = item('wood-low', 'wood', 1);
  state.board[3] = item('farm-low', 'farm', 1);
  state.board[4] = item('reserved-nature', 'nature', 3, { reservedBy: 'order-1' });
  state.board[5] = item('decor-low', 'decor', 1);
  state.stamina.value = 3;
  const beforeIds = state.board.filter(Boolean).map((x) => x.id).sort();
  const result = sortBoard(state);

  assert.equal(result.ok, true);
  assert.equal(result.consumed, true);
  assert.equal(state.stamina.value, 2);
  assert.equal(state.board[1].id, 'pinned-decor');
  assert.equal(state.board[4].id, 'reserved-nature');
  assert.deepEqual(state.board.filter(Boolean).map((x) => x.id).sort(), beforeIds);
  const movable = [state.board[0], state.board[2], state.board[3], state.board[5]].filter(Boolean);
  assert.deepEqual(movable.map((x) => [x.chain, x.level]), [
    ['wood', 1], ['wood', 4], ['farm', 1], ['decor', 1],
  ]);
});

test('sorting an already ordered board costs no stamina', () => {
  const state = emptyBoard(createInitialState());
  state.board[0] = item('wood-low', 'wood', 1);
  state.board[1] = item('wood-high', 'wood', 3);
  state.board[2] = item('farm-low', 'farm', 1);
  state.stamina.value = 2;
  const result = sortBoard(state);
  assert.equal(result.ok, true);
  assert.equal(result.alreadySorted, true);
  assert.equal(result.consumed, false);
  assert.equal(state.stamina.value, 2);
});


test('all 36 product ids have a readable WebP source asset', () => {
  const ids = Object.values(CHAINS).flatMap((chain) => chain.items.map(([id]) => id));
  assert.equal(ids.length, 36);
  for (const id of ids) {
    const path = resolve('assets/items', `${id}.webp`);
    assert.equal(existsSync(path), true, `missing product image: ${id}`);
    const bytes = readFileSync(path);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', `${id} has no RIFF header`);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `${id} is not WebP`);
  }
});
