-- Atomic, serialized progress synchronization with suspicious activity rebasing.
begin;

drop function if exists public.sync_player_progress_atomic(
  uuid, integer, bigint, bigint, bigint, text, text, text, text
);

create or replace function public.sync_player_progress(
  p_user_id uuid,
  p_level integer,
  p_orders bigint,
  p_merges bigint,
  p_coins bigint,
  p_display_name text,
  p_day_key text,
  p_week_key text,
  p_month_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.player_profiles%rowtype;
  v_previous public.player_progress_snapshots%rowtype;

  v_now timestamptz := clock_timestamp();

  v_level integer := greatest(1, least(999, coalesce(p_level, 1)));
  v_orders bigint := greatest(0, least(2000000000, coalesce(p_orders, 0)));
  v_merges bigint := greatest(0, least(2000000000, coalesce(p_merges, 0)));
  v_coins bigint := greatest(0, least(2000000000000, coalesce(p_coins, 0)));

  v_delta_orders bigint;
  v_delta_merges bigint;
  v_delta_coins bigint;
  v_delta_levels bigint;

  v_elapsed numeric;
  v_max_orders bigint;
  v_max_merges bigint;
  v_max_coins bigint;
  v_max_levels bigint;

  v_points bigint;
  v_period text;
  v_key text;
begin
  -- Serialize every progress sync for this player.
  select *
    into v_profile
    from public.player_profiles
    where user_id = p_user_id
    for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not-registered');
  end if;

  update public.player_profiles
    set display_name = left(
          coalesce(nullif(btrim(p_display_name), ''), 'بازیکن غذامذا'),
          18
        ),
        updated_at = v_now
    where user_id = p_user_id;

  -- Lock the baseline after locking the profile.
  select *
    into v_previous
    from public.player_progress_snapshots
    where user_id = p_user_id
    for update;

  if not found then
    insert into public.player_progress_snapshots(
      user_id, level, orders_done, merges, total_coins_earned, updated_at
    )
    values (
      p_user_id, v_level, v_orders, v_merges, v_coins, v_now
    )
    on conflict (user_id) do nothing;

    return jsonb_build_object(
      'ok', true,
      'pointsAdded', 0,
      'baselineCreated', true
    );
  end if;

  v_delta_orders := greatest(0, v_orders - v_previous.orders_done);
  v_delta_merges := greatest(0, v_merges - v_previous.merges);
  v_delta_coins := greatest(0, v_coins - v_previous.total_coins_earned);
  v_delta_levels := greatest(0, v_level - v_previous.level);

  v_elapsed := greatest(
    1,
    least(3600, extract(epoch from (v_now - v_previous.updated_at)))
  );

  v_max_orders := greatest(3, ceil(v_elapsed / 8)::bigint);
  v_max_merges := greatest(25, ceil(v_elapsed * 2.5)::bigint);
  v_max_coins := greatest(2000000, ceil(v_elapsed * 120000)::bigint);
  v_max_levels := greatest(2, ceil(v_elapsed / 30)::bigint);

  -- Suspicious progress is rebased without awarding leaderboard points.
  if v_delta_orders > v_max_orders
     or v_delta_merges > v_max_merges
     or v_delta_coins > v_max_coins
     or v_delta_levels > v_max_levels then

    update public.player_progress_snapshots
      set level = greatest(v_level, v_previous.level),
          orders_done = greatest(v_orders, v_previous.orders_done),
          merges = greatest(v_merges, v_previous.merges),
          total_coins_earned = greatest(v_coins, v_previous.total_coins_earned),
          updated_at = clock_timestamp()
      where user_id = p_user_id;

    update public.player_profiles
      set level = greatest(v_level, level),
          updated_at = clock_timestamp()
      where user_id = p_user_id;

    return jsonb_build_object(
      'ok', true,
      'pointsAdded', 0,
      'baselineReset', true
    );
  end if;

  v_points :=
      v_delta_orders * 100
    + v_delta_merges * 5
    + v_delta_levels * 500
    + floor(sqrt(v_delta_coins::numeric / 10000))::bigint;

  -- All leaderboard periods are updated inside this same transaction.
  if v_points > 0 or v_delta_coins > 0 then
    foreach v_period in array array['daily', 'weekly', 'monthly'] loop
      v_key := case
        when v_period = 'daily' then p_day_key
        when v_period = 'weekly' then p_week_key
        else p_month_key
      end;

      insert into public.leaderboard_scores(
        user_id, period_type, period_key,
        points, total_coins_earned, orders_done, merges, updated_at
      )
      values (
        p_user_id, v_period, v_key,
        greatest(0, v_points),
        greatest(0, v_delta_coins),
        greatest(0, v_delta_orders),
        greatest(0, v_delta_merges),
        v_now
      )
      on conflict (user_id, period_type, period_key)
      do update set
        points = public.leaderboard_scores.points + excluded.points,
        total_coins_earned = public.leaderboard_scores.total_coins_earned + excluded.total_coins_earned,
        orders_done = public.leaderboard_scores.orders_done + excluded.orders_done,
        merges = public.leaderboard_scores.merges + excluded.merges,
        updated_at = v_now;
    end loop;
  end if;

  update public.player_progress_snapshots
    set level = greatest(v_level, v_previous.level),
        orders_done = greatest(v_orders, v_previous.orders_done),
        merges = greatest(v_merges, v_previous.merges),
        total_coins_earned = greatest(v_coins, v_previous.total_coins_earned),
        updated_at = v_now
    where user_id = p_user_id;

  update public.player_profiles
    set level = greatest(v_level, level),
        updated_at = v_now
    where user_id = p_user_id;

  return jsonb_build_object(
    'ok', true,
    'pointsAdded', v_points
  );
end;
$$;

revoke all on function public.sync_player_progress(
  uuid, integer, bigint, bigint, bigint, text, text, text, text
) from public, anon, authenticated;

grant execute on function public.sync_player_progress(
  uuid, integer, bigint, bigint, bigint, text, text, text, text
) to service_role;

drop function if exists public.apply_leaderboard_delta(
  uuid, text, text, text, bigint, bigint, bigint, bigint
);

commit;
