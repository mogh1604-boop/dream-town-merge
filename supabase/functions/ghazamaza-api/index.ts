import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
});
const cleanHandle = (value: unknown) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16);
const validHandle = (value: string) => /^[a-z0-9_]{3,16}$/.test(value);
const parseHandle = (value: unknown) => { const raw = String(value || '').trim().toLowerCase(); return validHandle(raw) ? raw : null; };
const safeInt = (value: unknown, min = 0, max = 2_000_000_000) => Math.max(min, Math.min(max, Math.floor(Number(value) || 0)));


async function availableSuggestions(admin: any, input: string) {
  const base = cleanHandle(input).slice(0, 12) || 'ghaza';
  const candidates = [...new Set([
    `${base}_2`, `${base}_3`, `${base}_7`, `${base}_23`, `${base}_99`,
    `${base.slice(0, 10)}_cafe`, `${base.slice(0, 9)}_game`, `${base.slice(0, 11)}_fa`,
    ...Array.from({ length: 20 }, (_, i) => `${base.slice(0, 14)}${i + 2}`),
  ].map(cleanHandle).filter(validHandle))];
  const { data: used, error } = await admin.from('player_profiles').select('handle').in('handle', candidates);
  if (error) throw error;
  const taken = new Set((used || []).map((row: {handle:string}) => row.handle));
  return candidates.filter((candidate) => !taken.has(candidate)).slice(0, 3);
}

const LEADERBOARD_TIME_ZONE = 'Asia/Tehran';
const DAY_MS = 24 * 60 * 60 * 1000;
function tehranParts(date: Date) {
  const values = new Intl.DateTimeFormat('en-CA', {
    timeZone: LEADERBOARD_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const out: Record<string, number> = {};
  for (const part of values) if (part.type !== 'literal') out[part.type] = Number(part.value);
  return { year: out.year, month: out.month, day: out.day, hour: out.hour, minute: out.minute, second: out.second };
}
function tehranLocalMidnightUtc(year: number, month: number, day: number) {
  const targetLocalAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  let guess = targetLocalAsUtc;
  for (let i = 0; i < 3; i++) {
    const local = tehranParts(new Date(guess));
    const representedLocalAsUtc = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
    guess += targetLocalAsUtc - representedLocalAsUtc;
  }
  return guess;
}
function keyDate(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}-${String(date.getUTCDate()).padStart(2,'0')}`;
}
function tehranPersianParts(date: Date) {
  const values = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
    timeZone: LEADERBOARD_TIME_ZONE, calendar: 'persian', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const out: Record<string, number> = {};
  for (const part of values) if (part.type !== 'literal' && part.type !== 'era') out[part.type] = Number(part.value);
  return { year: out.year, month: out.month, day: out.day };
}
function periodKeys(date = new Date()) {
  const local = tehranParts(date);
  const persian = tehranPersianParts(date);
  const localDayOrdinal = Date.UTC(local.year, local.month - 1, local.day);
  const localDate = new Date(localDayOrdinal);
  // Iranian calendar weeks start on Saturday (UTC weekday Saturday = 6).
  const daysSinceSaturday = (localDate.getUTCDay() + 1) % 7;
  const weekStart = new Date(localDayOrdinal - daysSinceSaturday * DAY_MS);
  const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);
  const nextDay = new Date(localDayOrdinal + DAY_MS);
  let persianMonthEndsAt = 0;
  for (let offset = 1; offset <= 33; offset++) {
    const candidate = new Date(localDayOrdinal + offset * DAY_MS);
    const candidateUtc = tehranLocalMidnightUtc(candidate.getUTCFullYear(), candidate.getUTCMonth()+1, candidate.getUTCDate());
    const candidatePersian = tehranPersianParts(new Date(candidateUtc + 1_000));
    if (candidatePersian.year !== persian.year || candidatePersian.month !== persian.month) {
      persianMonthEndsAt = candidateUtc;
      break;
    }
  }
  if (!persianMonthEndsAt) throw new Error('Unable to calculate the next Persian calendar month boundary.');
  return {
    day: keyDate(localDate),
    previousDay: keyDate(new Date(localDayOrdinal - DAY_MS)),
    week: keyDate(weekStart),
    previousWeek: keyDate(new Date(weekStart.getTime() - 7 * DAY_MS)),
    month: `${persian.year}-${String(persian.month).padStart(2,'0')}`,
    previousMonth: `${persian.month === 1 ? persian.year - 1 : persian.year}-${String(persian.month === 1 ? 12 : persian.month - 1).padStart(2,'0')}`,
    dayEndsAt: new Date(tehranLocalMidnightUtc(nextDay.getUTCFullYear(), nextDay.getUTCMonth()+1, nextDay.getUTCDate())).toISOString(),
    weekEndsAt: new Date(tehranLocalMidnightUtc(weekEnd.getUTCFullYear(), weekEnd.getUTCMonth()+1, weekEnd.getUTCDate())).toISOString(),
    monthEndsAt: new Date(persianMonthEndsAt).toISOString(),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'روش درخواست پشتیبانی نمی‌شود.' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;
    const secretKey = Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !anonKey || !secretKey) return json({ error: 'تنظیمات سرور کامل نیست.' }, 503);

    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) return json({ error: 'نشست بازیکن معتبر نیست.' }, 401);
    const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return json({ error: 'نشست بازیکن منقضی شده است؛ دوباره تلاش کن.' }, 401);
    const userId = authData.user.id;
    const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'check-handle') {
      const handle = parseHandle(body.handle);
      if (!handle) return json({ available: false, code: 'invalid-handle', suggestions: [] });
      const { data: occupied, error } = await admin.from('player_profiles').select('handle,user_id').eq('handle', handle).maybeSingle();
      if (error) throw error;
      if (!occupied || occupied.user_id === userId) return json({ available: true, handle });
      return json({ available: false, handle, suggestions: await availableSuggestions(admin, handle) });
    }

    if (action === 'claim-handle' || action === 'change-handle') {
      const handle = parseHandle(body.handle);
      if (!handle) return json({ error: 'شناسه باید ۳ تا ۱۶ حرف انگلیسی کوچک، عدد یا زیرخط داشته باشد.', code: 'invalid-handle' }, 400);
      const { data: existing, error: findError } = await admin.from('player_profiles').select('user_id,handle').eq('user_id', userId).maybeSingle();
      if (findError) throw findError;
      if (action === 'claim-handle' && existing && existing.handle !== handle) return json({ error: 'برای این بازیکن قبلاً شناسه ثبت شده است.', code: 'already-claimed', handle: existing.handle }, 409);
      if (action === 'change-handle' && !existing) return json({ error: 'ابتدا شناسه بازیکن را ثبت کن.', code: 'not-registered' }, 409);
      const { data: profile, error: saveError } = await admin.from('player_profiles').upsert({
        user_id: userId, handle, display_name: String(body.displayName || 'بازیکن غذامذا').trim().slice(0, 18) || 'بازیکن غذامذا',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' }).select('handle,display_name,level').single();
      if (saveError) {
        if (saveError.code === '23505') {
          return json({ error: 'این شناسه قبلاً توسط بازیکن دیگری انتخاب شده است.', code: 'handle-taken', suggestions: await availableSuggestions(admin, handle) }, 409);
        }
        throw saveError;
      }
      if (action === 'claim-handle' && !existing) {
        const baseline = body.baseline || {};
        await admin.from('player_progress_snapshots').upsert({
          user_id: userId, level: safeInt(baseline.level, 1, 999), orders_done: safeInt(baseline.ordersDone),
          merges: safeInt(baseline.merges), total_coins_earned: safeInt(baseline.totalCoinsEarned, 0, 2_000_000_000_000), updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' });
      }
      return json({ ok: true, profile });
    }

    if (action === 'sync-progress') {
      const displayName = String(body.displayName || 'بازیکن غذامذا').trim().slice(0, 18) || 'بازیکن غذامذا';
      const stats = body.stats || {};
      const current = {
        level: safeInt(stats.level, 1, 999), ordersDone: safeInt(stats.ordersDone), merges: safeInt(stats.merges),
        totalCoinsEarned: safeInt(stats.totalCoinsEarned, 0, 2_000_000_000_000),
      };
      const keys = periodKeys();
      const { data: result, error: syncError } = await admin.rpc('sync_player_progress_atomic', {
        p_user_id: userId,
        p_level: current.level,
        p_orders: current.ordersDone,
        p_merges: current.merges,
        p_coins: current.totalCoinsEarned,
        p_display_name: displayName,
        p_day_key: keys.day,
        p_week_key: keys.week,
        p_month_key: keys.month,
      });
      if (syncError) throw syncError;
      if (!result?.ok) {
        if (result?.code === 'not-registered') return json({ error: 'ابتدا شناسه بازیکن را ثبت کن.', code: 'not-registered' }, 409);
        if (result?.code === 'activity-limit') return json({ error: 'افزایش آمار در این بازه غیرعادی است؛ بازی را همگام کن و دوباره تلاش کن.', code: 'activity-limit' }, 429);
        return json({ error: 'همگام‌سازی پیشرفت انجام نشد.', code: 'progress-sync-failed' }, 409);
      }
      return json(result);
    }

    if (action === 'ack-leaderboard-rewards') {
      const rewardIds = Array.isArray(body.rewardIds)
        ? [...new Set(body.rewardIds.filter((value: unknown) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value))))].slice(0, 20)
        : [];
      if (!rewardIds.length) return json({ ok: true, acknowledged: 0 });
      const { data: acknowledged, error: ackError } = await admin.rpc('ack_leaderboard_rewards', {
        p_user_id: userId, p_reward_ids: rewardIds,
      });
      if (ackError) throw ackError;
      return json({ ok: true, acknowledged: Number(acknowledged || 0) });
    }

    if (action === 'delete-account') {
      const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
      if (deleteError) throw deleteError;
      return json({ ok: true, deleted: true });
    }

    if (action === 'leaderboard') {
      const period = ['daily','weekly','monthly'].includes(body.period) ? body.period : 'daily';
      const keys = periodKeys();
      // Finalize all completed periods since rewards were enabled. The database
      // records each period once, so repeated leaderboard requests do not duplicate prizes.
      const currentKeys: Record<'daily' | 'weekly' | 'monthly', string> = { daily: keys.day, weekly: keys.week, monthly: keys.month };
      for (const closedPeriod of ['daily','weekly','monthly'] as const) {
        const { error: finalizeError } = await admin.rpc('finalize_expired_leaderboard_rewards', {
          p_period_type: closedPeriod, p_current_period_key: currentKeys[closedPeriod],
        });
        if (finalizeError) throw finalizeError;
      }
      const periodKey = period === 'daily' ? keys.day : period === 'weekly' ? keys.week : keys.month;
      const periodEndsAt = period === 'daily' ? keys.dayEndsAt : period === 'weekly' ? keys.weekEndsAt : keys.monthEndsAt;
      const { data: pendingRewards, error: pendingRewardsError } = await admin.from('leaderboard_reward_claims')
        .select('reward_id,period_type,period_key,rank,prize_coins,prize_gems,prize_key,prize_key_count')
        .eq('user_id', userId).is('claimed_at', null).order('created_at', { ascending: true }).limit(20);
      if (pendingRewardsError) throw pendingRewardsError;
      const { data, error } = await admin.from('leaderboard_scores')
        .select('points,total_coins_earned,orders_done,merges,user_id,player_profiles!inner(handle,display_name,level)')
        .eq('period_type', period).eq('period_key', periodKey)
        .order('points', { ascending: false }).order('orders_done', { ascending: false }).order('total_coins_earned', { ascending: false }).order('user_id', { ascending: true }).limit(period === 'daily' ? 5 : 50);
      if (error) throw error;
      const rankedRows = data || [];
      const topFive = rankedRows.slice(0, 5);
      const { data: ownScore, error: ownScoreError } = await admin.from('leaderboard_scores')
        .select('points,orders_done,total_coins_earned')
        .eq('period_type', period).eq('period_key', periodKey).eq('user_id', userId).maybeSingle();
      if (ownScoreError) throw ownScoreError;
      const ownPoints = Number(ownScore?.points || 0);
      const targetPoints = topFive.length === 5 ? Number(topFive[4].points || 0) : null;
      const inTopFive = topFive.some((row: any) => row.user_id === userId);
      const pointsNeeded = targetPoints === null || inTopFive ? 0 : Math.max(0, targetPoints - ownPoints + 1);
      return json({ period, periodKey, serverNow: new Date().toISOString(), periodEndsAt, dailyEndsAt: keys.dayEndsAt, timeZone: LEADERBOARD_TIME_ZONE, weekStartsOn: 'saturday', calendar: period === 'monthly' ? 'persian' : 'gregorian',
        personal: { points: ownPoints, inTopFive, targetPoints, pointsNeeded },
        rewardClaims: (pendingRewards || []).map((reward: any) => ({ id: reward.reward_id, period: reward.period_type, periodKey: reward.period_key, rank: reward.rank, coins: reward.prize_coins, gems: reward.prize_gems, key: reward.prize_key, keyCount: reward.prize_key_count })),
        rows: rankedRows.map((row: any, index: number) => ({
          rank: index + 1, handle: row.player_profiles.handle, displayName: row.player_profiles.display_name,
          level: row.player_profiles.level, points: row.points, coins: row.total_coins_earned, orders: row.orders_done,
        })) });
    }

    return json({ error: 'درخواست ناشناخته است.' }, 400);
  } catch (error) {
    console.error('Ghazamaza online API error:', error);
    return json({ error: 'ارتباط با سرویس آنلاین کامل نشد. کمی بعد دوباره تلاش کن.' }, 500);
  }
});
