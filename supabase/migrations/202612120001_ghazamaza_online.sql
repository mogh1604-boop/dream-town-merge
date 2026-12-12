-- Ghazamaza online identities and period leaderboards.
-- Public client access is handled only through the authenticated Edge Function.
create extension if not exists pg_trgm;

create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique,
  display_name text not null default 'بازیکن غذامذا',
  level integer not null default 1 check (level between 1 and 999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint player_profiles_handle_format check (handle ~ '^[a-z0-9_]{3,16}$')
);

create table if not exists public.player_progress_snapshots (
  user_id uuid primary key references public.player_profiles(user_id) on delete cascade,
  level integer not null default 1,
  orders_done bigint not null default 0,
  merges bigint not null default 0,
  total_coins_earned bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.leaderboard_scores (
  user_id uuid not null references public.player_profiles(user_id) on delete cascade,
  period_type text not null check (period_type in ('daily','weekly','monthly')),
  period_key text not null,
  points bigint not null default 0 check (points >= 0),
  total_coins_earned bigint not null default 0,
  orders_done bigint not null default 0,
  merges bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, period_type, period_key)
);

create index if not exists leaderboard_scores_period_rank_idx
  on public.leaderboard_scores (period_type, period_key, points desc, orders_done desc, total_coins_earned desc);

alter table public.player_profiles enable row level security;
alter table public.player_progress_snapshots enable row level security;
alter table public.leaderboard_scores enable row level security;
-- No direct anon/authenticated table policies are created. The authenticated Edge
-- Function validates the caller and uses its server-only secret key for these tables.

create or replace function public.suggest_player_handles(p_input text)
returns table(handle text, similarity_score real)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select p.handle, similarity(p.handle, lower(regexp_replace(coalesce(p_input,''), '[^a-zA-Z0-9_]', '', 'g'))) as similarity_score
  from public.player_profiles p
  where p.handle <> lower(regexp_replace(coalesce(p_input,''), '[^a-zA-Z0-9_]', '', 'g'))
  order by similarity(p.handle, lower(regexp_replace(coalesce(p_input,''), '[^a-zA-Z0-9_]', '', 'g'))) desc, p.handle asc
  limit 5;
$$;
revoke all on function public.suggest_player_handles(text) from public, anon, authenticated;
grant execute on function public.suggest_player_handles(text) to service_role;

create or replace function public.apply_leaderboard_delta(
  p_user_id uuid,
  p_day_key text,
  p_week_key text,
  p_month_key text,
  p_points bigint,
  p_coins bigint,
  p_orders bigint,
  p_merges bigint
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period text;
  v_key text;
begin
  foreach v_period in array array['daily','weekly','monthly'] loop
    v_key := case v_period when 'daily' then p_day_key when 'weekly' then p_week_key else p_month_key end;
    insert into public.leaderboard_scores (user_id, period_type, period_key, points, total_coins_earned, orders_done, merges, updated_at)
    values (p_user_id, v_period, v_key, greatest(0,p_points), greatest(0,p_coins), greatest(0,p_orders), greatest(0,p_merges), now())
    on conflict (user_id, period_type, period_key) do update set
      points = public.leaderboard_scores.points + excluded.points,
      total_coins_earned = public.leaderboard_scores.total_coins_earned + excluded.total_coins_earned,
      orders_done = public.leaderboard_scores.orders_done + excluded.orders_done,
      merges = public.leaderboard_scores.merges + excluded.merges,
      updated_at = now();
  end loop;
end;
$$;
revoke all on function public.apply_leaderboard_delta(uuid,text,text,text,bigint,bigint,bigint,bigint) from public, anon, authenticated;
grant execute on function public.apply_leaderboard_delta(uuid,text,text,text,bigint,bigint,bigint,bigint) to service_role;
