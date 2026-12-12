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

function periodKeys(date = new Date()) {
  const day = date.toISOString().slice(0, 10);
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return { day, week: monday.toISOString().slice(0, 10), year: String(date.getUTCFullYear()) };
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
      const { data: profile, error: profileError } = await admin.from('player_profiles').update({ display_name: displayName, level: current.level, updated_at: new Date().toISOString() }).eq('user_id', userId).select('handle').maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return json({ error: 'ابتدا شناسه بازیکن را ثبت کن.', code: 'not-registered' }, 409);
      const { data: previous, error: snapshotError } = await admin.from('player_progress_snapshots').select('*').eq('user_id', userId).maybeSingle();
      if (snapshotError) throw snapshotError;
      if (!previous) {
        await admin.from('player_progress_snapshots').insert({ user_id: userId, level: current.level, orders_done: current.ordersDone, merges: current.merges, total_coins_earned: current.totalCoinsEarned });
        return json({ ok: true, pointsAdded: 0, baselineCreated: true });
      }
      const deltaOrders = Math.min(10_000, Math.max(0, current.ordersDone - Number(previous.orders_done || 0)));
      const deltaMerges = Math.min(50_000, Math.max(0, current.merges - Number(previous.merges || 0)));
      const deltaCoins = Math.min(100_000_000, Math.max(0, current.totalCoinsEarned - Number(previous.total_coins_earned || 0)));
      const deltaLevels = Math.min(100, Math.max(0, current.level - Number(previous.level || 1)));
      const points = deltaOrders * 100 + deltaMerges * 5 + deltaLevels * 500 + Math.floor(Math.sqrt(deltaCoins / 10_000));
      if (points > 0 || deltaCoins > 0) {
        const keys = periodKeys();
        const { error: recordError } = await admin.rpc('apply_leaderboard_delta', {
          p_user_id: userId, p_day_key: keys.day, p_week_key: keys.week, p_year_key: keys.year,
          p_points: points, p_coins: deltaCoins, p_orders: deltaOrders, p_merges: deltaMerges,
        });
        if (recordError) throw recordError;
      }
      const { error: updateError } = await admin.from('player_progress_snapshots').upsert({
        user_id: userId, level: Math.max(current.level, Number(previous.level || 1)),
        orders_done: Math.max(current.ordersDone, Number(previous.orders_done || 0)),
        merges: Math.max(current.merges, Number(previous.merges || 0)),
        total_coins_earned: Math.max(current.totalCoinsEarned, Number(previous.total_coins_earned || 0)), updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
      if (updateError) throw updateError;
      return json({ ok: true, pointsAdded: points });
    }

    if (action === 'delete-account') {
      const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
      if (deleteError) throw deleteError;
      return json({ ok: true, deleted: true });
    }

    if (action === 'leaderboard') {
      const period = ['daily','weekly','yearly'].includes(body.period) ? body.period : 'daily';
      const keys = periodKeys();
      const periodKey = period === 'daily' ? keys.day : period === 'weekly' ? keys.week : keys.year;
      const { data, error } = await admin.from('leaderboard_scores')
        .select('points,total_coins_earned,orders_done,merges,user_id,player_profiles!inner(handle,display_name,level)')
        .eq('period_type', period).eq('period_key', periodKey)
        .order('points', { ascending: false }).order('orders_done', { ascending: false }).order('total_coins_earned', { ascending: false }).limit(50);
      if (error) throw error;
      return json({ period, periodKey, rows: (data || []).map((row: any, index: number) => ({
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
