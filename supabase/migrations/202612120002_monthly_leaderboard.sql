-- Remove annual rankings and upgrade the RPC to daily / weekly / monthly periods.
begin;

delete from public.leaderboard_scores where period_type = 'yearly';
alter table public.leaderboard_scores drop constraint if exists leaderboard_scores_period_type_check;
alter table public.leaderboard_scores
  add constraint leaderboard_scores_period_type_check
  check (period_type in ('daily','weekly','monthly'));

drop function if exists public.apply_leaderboard_delta(uuid,text,text,text,bigint,bigint,bigint,bigint);
create or replace function public.apply_leaderboard_delta(
  p_user_id uuid, p_day_key text, p_week_key text, p_month_key text,
  p_points bigint, p_coins bigint, p_orders bigint, p_merges bigint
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

commit;
