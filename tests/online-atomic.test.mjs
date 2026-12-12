import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
test('online progress sync is serialized in the database and called by the Edge Function', () => {
  const migration = join(root, 'supabase/migrations/202612120003_atomic_progress_sync.sql');
  const api = readFileSync(join(root, 'supabase/functions/ghazamaza-api/index.ts'), 'utf8');
  assert.ok(existsSync(migration));
  const sql = readFileSync(migration, 'utf8');
  assert.match(sql, /for update/i);
  assert.match(sql, /create or replace function public\.sync_player_progress\(/i);
  assert.match(sql, /grant execute[\s\S]*to service_role/i);
  assert.match(api, /rpc\('sync_player_progress'/);
  assert.doesNotMatch(api, /apply_leaderboard_delta/);
});
test('the daily Tehran countdown remains visible on the home screen and period timers use periodEndsAt', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(html, /id="home-leaderboard-countdown"/);
  assert.match(app, /function updateHomeDailyCountdown\(/);
  assert.match(app, /startLeaderboardCountdown\(result\.periodEndsAt\)/);
  assert.doesNotMatch(app, /startLeaderboardCountdown\(result\.dailyEndsAt \|\| result\.periodEndsAt\)/);
});

test('leaderboard API returns the current player score and the live points gap to fifth place', () => {
  const api = readFileSync(join(root, 'supabase/functions/ghazamaza-api/index.ts'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(api, /targetPoints/);
  assert.match(api, /pointsNeeded/);
  assert.match(app, /leaderboard-personal-progress/);
  assert.match(app, /امتیاز دیگر لازم داری/);
});

test('leaderboard reward cycles finalize once and can be acknowledged by the owning player only', () => {
  const migration = readFileSync(join(root, 'supabase/migrations/202612120004_leaderboard_rewards.sql'), 'utf8');
  const api = readFileSync(join(root, 'supabase/functions/ghazamaza-api/index.ts'), 'utf8');
  const client = readFileSync(join(root, 'online.mjs'), 'utf8');
  const app = readFileSync(join(root, 'app.mjs'), 'utf8');
  assert.match(migration, /unique \(user_id, period_type, period_key\)/i);
  assert.match(migration, /finalize_expired_leaderboard_rewards/);
  assert.match(migration, /claimed_at is null/);
  assert.match(api, /ack-leaderboard-rewards/);
  assert.match(api, /rewardClaims:/);
  assert.match(client, /acknowledgeLeaderboardRewards/);
  assert.match(app, /applyLeaderboardRewardClaims/);
  assert.match(app, /claimedLeaderboardRewardIds/);
});
