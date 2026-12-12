import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const migrationPath = 'supabase/migrations/202612120003_atomic_progress_sync.sql';
const edgePath = 'supabase/functions/ghazamaza-api/index.ts';

test('atomic progress migration exists and has transaction boundaries', () => {
  assert.equal(existsSync(migrationPath), true);
  const sql = readFileSync(migrationPath, 'utf8');

  assert.match(sql, /\bbegin\s*;/i);
  assert.match(sql, /\bcommit\s*;/i);
  assert.match(sql, /create or replace function public\.sync_player_progress/i);
});

test('progress synchronization serializes each player with a row lock', () => {
  const sql = readFileSync(migrationPath, 'utf8');

  assert.match(
    sql,
    /from public\.player_profiles[\s\S]{0,180}where user_id = p_user_id[\s\S]{0,80}for update/i
  );
  assert.match(sql, /from public\.player_progress_snapshots[\s\S]{0,120}for update/i);
});

test('snapshot and all three leaderboard periods are written by one database function', () => {
  const sql = readFileSync(migrationPath, 'utf8');

  assert.match(sql, /update public\.player_progress_snapshots/i);
  assert.match(sql, /update public\.player_profiles/i);
  assert.match(sql, /array\s*\[\s*'daily'\s*,\s*'weekly'\s*,\s*'monthly'\s*\]/i);
  assert.match(sql, /insert into public\.leaderboard_scores/i);
  assert.match(sql, /on conflict\s*\(user_id,\s*period_type,\s*period_key\)\s*do update/i);
});

test('RPC is restricted to service role and old score-only RPC is removed', () => {
  const sql = readFileSync(migrationPath, 'utf8');

  assert.match(sql, /revoke all on function public\.sync_player_progress/i);
  assert.match(sql, /to service_role/i);
  assert.match(sql, /drop function if exists public\.apply_leaderboard_delta/i);
});

test('Edge Function uses authenticated user ID and the atomic RPC', () => {
  const edge = readFileSync(edgePath, 'utf8');

  assert.match(edge, /authClient\.auth\.getUser\(\)/);
  assert.match(edge, /admin\.rpc\('sync_player_progress'/);
  assert.match(edge, /p_user_id:\s*userId/);
  assert.doesNotMatch(edge, /admin\.rpc\('apply_leaderboard_delta'/);
});

test('activity limits are checked before snapshot and leaderboard writes', () => {
  const sql = readFileSync(migrationPath, 'utf8');
  const limitCheck = sql.indexOf("v_delta_orders > v_max_orders");
  const snapshotWrite = sql.indexOf("update public.player_progress_snapshots");
  const leaderboardWrite = sql.indexOf("insert into public.leaderboard_scores");

  assert.ok(limitCheck > 0);
  assert.ok(snapshotWrite > limitCheck);
  assert.ok(leaderboardWrite > limitCheck);
});


test('activity-limit rebases suspicious progress without awarding leaderboard points', () => {
  const sql = readFileSync(migrationPath, 'utf8');
  const limitStart = sql.indexOf('if v_delta_orders > v_max_orders');
  const limitEnd = sql.indexOf('end if;', limitStart);
  const limitBlock = sql.slice(limitStart, limitEnd);

  assert.match(limitBlock, /update public\.player_progress_snapshots/i);
  assert.match(limitBlock, /updated_at = clock_timestamp\(\)/i);
  assert.match(limitBlock, /baselineReset', true/i);
  assert.doesNotMatch(limitBlock, /insert into public\.leaderboard_scores/i);
});
