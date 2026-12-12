-- Make progress snapshot updates and all leaderboard deltas atomic.
-- Existing player profiles, snapshots and leaderboard rows are preserved.

begin;

create or replace function public.sync_player_progress(
  p_user_id uuid,
  p_display_name text,
  p_level integer,
  p_orders_done bigint,
  p_merges bigint,
  p_total_coins_earned bigint,
  p_day_key text,
  p_week_key text,
  p_month_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_previous public.player_progress_snapshots%rowtype;
  v_elapsed numeric;
  v_max_orders numeric;
  v_max_merges numeric;
  v_max_coins numeric;
  v_max_levels numeric;
  v_delta_orders bigint;
  v_delta_merges bigint;
  v_delta_coins bigint;
  v_delta_levels bigint;
  v_points bigint;
  v_period text;
  v_key text;
begin
  if p_user_id is null
     or p_level is null or p_level < 1 or p_level > 999
     or p_orders_done is null or p_orders_done < 0 or p_orders_done > 2000000000
     or p_merges is null or p_merges < 0 or p_merges > 2000000000
     or p_total_coins_earned is null or p_total_coins_earned < 0 or p_total_coins_earned > 2000000000000
     or p_display_name is null or length(btrim(p_display_name)) < 1 or length(btrim(p_display_name)) > 18
     or p_day_key is null or p_day_key !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or p_week_key is null or p_week_key !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or p_month_key is null or p_month_key !~ '^[0-9]{4,}-[0-9]{2}$'
  then
    return jsonb_build_object('ok', false, 'code', 'invalid-input');
  end if;

  -- Serialize all progress submissions for this player, including first-time baselines.
  perform 1
  from public.player_profiles
  where user_id = p_user_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not-registered');
  end if;

  select *
  into v_previous
  from public.player_progress_snapshots
  where user_id = p_user_id
  for update;

  -- A missing snapshot establishes a baseline and awards no historical points.
  if not found then
    insert into public.player_progress_snapshots (
      user_id, level, orders_done, merges, total_coins_earned, updated_at
    )
    values (
      p_user_id, p_level, p_orders_done, p_merges, p_total_coins_earned, clock_timestamp()
    );

    update public.player_profiles
    set display_name = btrim(p_display_name),
        level = greatest(level, p_level),
        updated_at = clock_timestamp()
    where user_id = p_user_id;

    return jsonb_build_object('ok', true, 'pointsAdded', 0, 'baselineCreated', true);
  end if;

  v_elapsed := greatest(
    1::numeric,
    least(
      3600::numeric,
      extract(epoch from (clock_timestamp() - v_previous.updated_at))
    )
  );

  v_delta_orders := greatest(0::bigint, p_orders_done - v_previous.orders_done);
  v_delta_merges := greatest(0::bigint, p_merges - v_previous.merges);
  v_delta_coins := greatest(0::bigint, p_total_coins_earned - v_previous.total_coins_earned);
  v_delta_levels := greatest(0::bigint, p_level - v_previous.level);

  v_max_orders := greatest(3::numeric, ceil(v_elapsed / 8));
  v_max_merges := greatest(25::numeric, ceil(v_elapsed * 2.5));
  v_max_coins := greatest(2000000::numeric, ceil(v_elapsed * 120000));
  v_max_levels := greatest(2::numeric, ceil(v_elapsed / 30));

  if v_delta_orders > v_max_orders
     or v_delta_merges > v_max_merges
     or v_delta_coins > v_max_coins
     or v_delta_levels > v_max_levels
  then
    -- Discard suspicious progress without awarding points, then rebase
    -- the snapshot so a legitimate player cannot become permanently locked.
    update public.player_progress_snapshots
    set level = greatest(level, p_level),
        orders_done = greatest(orders_done, p_orders_done),
        merges = greatest(merges, p_merges),
        total_coins_earned = greatest(total_coins_earned, p_total_coins_earned),
        updated_at = clock_timestamp()
    where user_id = p_user_id;

    return jsonb_build_object(
      'ok', false,
      'code', 'activity-limit',
      'baselineReset', true
    );
  end if;

  v_points :=
    v_delta_orders * 100
    + v_delta_merges * 5
    + v_delta_levels * 500
    + floor(sqrt(v_delta_coins::numeric / 10000))::bigint;

  -- Snapshot, profile and leaderboard writes share this transaction.
  update public.player_progress_snapshots
  set level = greatest(level, p_level),
      orders_done = greatest(orders_done, p_orders_done),
      merges = greatest(merges, p_merges),
      total_coins_earned = greatest(total_coins_earned, p_total_coins_earned),
      updated_at = clock_timestamp()
  where user_id = p_user_id;

  update public.player_profiles
  set display_name = btrim(p_display_name),
      level = greatest(level, p_level),
      updated_at = clock_timestamp()
  where user_id = p_user_id;

  if v_points > 0 or v_delta_coins > 0 then
    foreach v_period in array array['daily', 'weekly', 'monthly'] loop
      v_key := case
        when v_period = 'daily' then p_day_key
        when v_period = 'weekly' then p_week_key
        else p_month_key
      end;

      insert into public.leaderboard_scores (
        user_id, period_type, period_key, points,
        total_coins_earned, orders_done, merges, updated_at
      )
      values (
        p_user_id, v_period, v_key, v_points,
        v_delta_coins, v_delta_orders, v_delta_merges, clock_timestamp()
      )
      on conflict (user_id, period_type, period_key) do update set
        points = public.leaderboard_scores.points + excluded.points,
        total_coins_earned = public.leaderboard_scores.total_coins_earned + excluded.total_coins_earned,
        orders_done = public.leaderboard_scores.orders_done + excluded.orders_done,
        merges = public.leaderboard_scores.merges + excluded.merges,
        updated_at = clock_timestamp();
    end loop;
  end if;

  return jsonb_build_object('ok', true, 'pointsAdded', v_points, 'baselineCreated', false);
end;
$$;

revoke all on function public.sync_player_progress(uuid,text,integer,bigint,bigint,bigint,text,text,text)
  from public, anon, authenticated;

grant execute on function public.sync_player_progress(uuid,text,integer,bigint,bigint,bigint,text,text,text)
  to service_role;

-- Remove the old score-only RPC so the Edge Function cannot accidentally use it.
drop function if exists public.apply_leaderboard_delta(uuid,text,text,text,bigint,bigint,bigint,bigint);

commit;
