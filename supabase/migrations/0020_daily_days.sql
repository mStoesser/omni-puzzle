-- M88: The days whose puzzle the caller solved, for the longest streak and the badges in the app's statistics.
-- Only the own days: whose streak is how long stays private, as the privacy policy says. Without this function (older
-- database) the app counts the days stored on the device.
-- Apply after 0019_room_cover.sql (dev first): Dashboard → SQL Editor → paste → Run.

-- One array instead of rows: the API cuts off result sets after 1 000 rows.
create function public.my_daily_days() returns date[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(ds.day order by ds.day), '{}')
  from public.daily_scores ds
  where ds.user_id = (select auth.uid());
$$;

revoke execute on function public.my_daily_days from public, anon, authenticated;
grant execute on function public.my_daily_days to authenticated;
