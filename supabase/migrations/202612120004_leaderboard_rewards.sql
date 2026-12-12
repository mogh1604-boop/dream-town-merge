-- Server-side top-five reward finalization with retry-safe client delivery.
begin;

create table if not exists public.leaderboard_reward_cycles (
  period_type text not null check (period_type in ('daily','weekly','monthly')),
  period_key text not null,
  finalized_at timestamptz not null default now(),
  primary key (period_type, period_key)
);

create table if not exists public.leaderboard_reward_claims (
  reward_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.player_profiles(user_id) on delete cascade,
  period_type text not null check (period_type in ('daily','weekly','monthly')),
  period_key text not null,
  rank integer not null check (rank between 1 and 5),
  winner_points bigint not null default 0,
  prize_coins bigint not null default 0 check (prize_coins >= 0),
  prize_gems integer not null default 0 check (prize_gems >= 0),
  prize_key text check (prize_key in ('bronze','silver','glass') or prize_key is null),
  prize_key_count integer not null default 0 check (prize_key_count >= 0),
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  unique (user_id, period_type, period_key)
);

create index if not exists leaderboard_reward_claims_pending_idx
  on public.leaderboard_reward_claims (user_id, created_at) where claimed_at is null;

create table if not exists public.leaderboard_reward_settings (
  singleton boolean primary key default true check (singleton),
  rewards_started_at timestamptz not null default now()
);
insert into public.leaderboard_reward_settings(singleton) values (true) on conflict (singleton) do nothing;

alter table public.leaderboard_reward_cycles enable row level security;
alter table public.leaderboard_reward_claims enable row level security;
alter table public.leaderboard_reward_settings enable row level security;
revoke all on table public.leaderboard_reward_cycles from public, anon, authenticated;
revoke all on table public.leaderboard_reward_claims from public, anon, authenticated;
revoke all on table public.leaderboard_reward_settings from public, anon, authenticated;
-- No direct public table policies; only the authenticated Edge Function's service key can access rewards.

create or replace function public.finalize_leaderboard_rewards(p_period_type text, p_period_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_winner record;
  v_rank integer := 0;
  v_coins bigint;
  v_gems integer;
  v_key text;
  v_key_count integer;
  v_inserted integer := 0;
begin
  if p_period_type is null or p_period_type not in ('daily','weekly','monthly') or coalesce(p_period_key,'') = '' then
    raise exception 'Invalid leaderboard reward period';
  end if;

  insert into public.leaderboard_reward_cycles(period_type, period_key)
  values (p_period_type, p_period_key)
  on conflict (period_type, period_key) do nothing;
  if not found then
    return jsonb_build_object('ok', true, 'alreadyFinalized', true, 'winners', 0);
  end if;

  for v_winner in
    select user_id, points
    from public.leaderboard_scores
    where period_type = p_period_type and period_key = p_period_key
    order by points desc, orders_done desc, total_coins_earned desc, user_id asc
    limit 5
  loop
    v_rank := v_rank + 1;
    v_key := null;
    v_key_count := 0;
    if p_period_type = 'daily' then
      v_coins := case v_rank when 1 then 60000 when 2 then 45000 when 3 then 30000 when 4 then 20000 else 10000 end;
      v_gems := case v_rank when 1 then 3 when 2 then 2 when 3 then 2 else 1 end;
      if v_rank = 1 then v_key := 'bronze'; v_key_count := 1; end if;
    elsif p_period_type = 'weekly' then
      v_coins := case v_rank when 1 then 180000 when 2 then 140000 when 3 then 100000 when 4 then 70000 else 50000 end;
      v_gems := case v_rank when 1 then 12 when 2 then 9 when 3 then 6 when 4 then 4 else 2 end;
      if v_rank = 1 then v_key := 'silver'; v_key_count := 1; end if;
    else
      v_coins := case v_rank when 1 then 500000 when 2 then 350000 when 3 then 250000 when 4 then 175000 else 100000 end;
      v_gems := case v_rank when 1 then 30 when 2 then 22 when 3 then 15 when 4 then 10 else 6 end;
      if v_rank = 1 then v_key := 'glass'; v_key_count := 1;
      elsif v_rank = 2 then v_key := 'silver'; v_key_count := 1; end if;
    end if;

    insert into public.leaderboard_reward_claims(
      user_id, period_type, period_key, rank, winner_points,
      prize_coins, prize_gems, prize_key, prize_key_count
    ) values (
      v_winner.user_id, p_period_type, p_period_key, v_rank, v_winner.points,
      v_coins, v_gems, v_key, v_key_count
    ) on conflict (user_id, period_type, period_key) do nothing;
    if found then v_inserted := v_inserted + 1; end if;
  end loop;

  return jsonb_build_object('ok', true, 'alreadyFinalized', false, 'winners', v_inserted);
end;
$$;

create or replace function public.finalize_expired_leaderboard_rewards(p_period_type text, p_current_period_key text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period_key text;
  v_start timestamptz;
  v_periods integer := 0;
begin
  if p_period_type is null or p_period_type not in ('daily','weekly','monthly') or coalesce(p_current_period_key,'') = '' then
    raise exception 'Invalid leaderboard reward period';
  end if;
  select rewards_started_at into v_start from public.leaderboard_reward_settings where singleton = true;
  if v_start is null then return 0; end if;

  -- Catch up every completed period since rewards were enabled, without retroactive payouts.
  for v_period_key in
    select s.period_key from public.leaderboard_scores s
    left join public.leaderboard_reward_cycles c
      on c.period_type = s.period_type and c.period_key = s.period_key
    where s.period_type = p_period_type and s.period_key < p_current_period_key
      and c.period_key is null
    group by s.period_key
    having max(s.updated_at) >= v_start
    order by s.period_key
  loop
    perform public.finalize_leaderboard_rewards(p_period_type, v_period_key);
    v_periods := v_periods + 1;
  end loop;
  return v_periods;
end;
$$;

create or replace function public.ack_leaderboard_rewards(p_user_id uuid, p_reward_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.leaderboard_reward_claims
    set claimed_at = now()
    where user_id = p_user_id
      and reward_id = any(coalesce(p_reward_ids, array[]::uuid[]))
      and claimed_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.finalize_leaderboard_rewards(text,text) from public, anon, authenticated;
revoke all on function public.finalize_expired_leaderboard_rewards(text,text) from public, anon, authenticated;
revoke all on function public.ack_leaderboard_rewards(uuid,uuid[]) from public, anon, authenticated;
grant execute on function public.finalize_leaderboard_rewards(text,text) to service_role;
grant execute on function public.finalize_expired_leaderboard_rewards(text,text) to service_role;
grant execute on function public.ack_leaderboard_rewards(uuid,uuid[]) to service_role;

commit;
