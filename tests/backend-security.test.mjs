import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const migrationPath = join(root, 'supabase/migrations/202612120005_harden_progress_sync.sql');
const sql = readFileSync(migrationPath, 'utf8');
const api = readFileSync(join(root, 'supabase/functions/ghazamaza-api/index.ts'), 'utf8');

test('progress synchronization serializes each player before locking the progress snapshot', () => {
  const profileUpdate = sql.match(/update public\.player_profiles[\s\S]*?where user_id = p_user_id;/i);
  const snapshotLock = sql.match(/select \* into v_previous[\s\S]*?from public\.player_progress_snapshots[\s\S]*?for update;/i);
  assert.ok(profileUpdate, 'the registered player profile must be updated/row-locked');
  assert.ok(snapshotLock, 'the progress snapshot must be selected FOR UPDATE');
  assert.ok(profileUpdate.index < snapshotLock.index, 'profile lock must happen before snapshot access');
});

test('atomic progress RPC is service-role only and the legacy score-only RPC is dropped', () => {
  assert.match(sql, /revoke all on function public\.sync_player_progress_atomic\([\s\S]*?from public, anon, authenticated/i);
  assert.match(sql, /grant execute on function public\.sync_player_progress_atomic\([\s\S]*?to service_role/i);
  assert.match(sql, /drop function if exists public\.apply_leaderboard_delta\(/i);
});

test('Edge Function uses the authenticated user ID and calls the atomic progress RPC', () => {
  assert.match(api, /const userId = authData\.user\.id/);
  assert.match(api, /admin\.rpc\('sync_player_progress_atomic'/);
  assert.doesNotMatch(api, /admin\.rpc\('apply_leaderboard_delta'/);
});

test('activity limits are evaluated before any leaderboard points are awarded', () => {
  const limitCheck = sql.indexOf("'code', 'activity-limit'");
  const leaderboardWrite = sql.indexOf('insert into public.leaderboard_scores');
  assert.ok(limitCheck > 0, 'the activity-limit branch must exist');
  assert.ok(leaderboardWrite > limitCheck, 'leaderboard writes must occur only after the activity-limit branch');
});

test('suspicious progress is rebased without awarding leaderboard points', () => {
  const start = sql.indexOf("'code', 'activity-limit'");
  const blockStart = sql.lastIndexOf('if v_delta_orders', start);
  const blockEnd = sql.indexOf('end if;', start);
  assert.ok(start > 0 && blockStart >= 0 && blockEnd > start, 'activity-limit branch must be complete');
  const block = sql.slice(blockStart, blockEnd + 'end if;'.length);
  assert.match(block, /update public\.player_progress_snapshots/i);
  assert.match(block, /orders_done = greatest\(v_orders, v_previous\.orders_done\)/i);
  assert.match(block, /total_coins_earned = greatest\(v_coins, v_previous\.total_coins_earned\)/i);
  assert.match(block, /'pointsAdded', 0/);
  assert.match(block, /'rebased', true/);
  assert.doesNotMatch(block, /insert into public\.leaderboard_scores/i);
});
