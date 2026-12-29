-- Operator Staffing: tables, the IT-only read, and the daily save. Adds only; changes nothing that exists.
begin;
create function public.has_it_access() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from public.users_permissions up join public.users_roles r on r.id = up.role_id
    where up.user_id = nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub', '')::uuid
      and r.name = 'IT Access')
$$;

-- One row per load, by the plant that loaded it. RLS on with no policy: only the server and the function below read it.
create table public.dispatch_loads (
  ship_date date not null,
  plant_code text not null,
  truck text not null,
  loaded_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (truck, loaded_at)
);
create index dispatch_loads_day on public.dispatch_loads (ship_date, plant_code);
create table public.dispatch_plant_days (
  ship_date date not null,
  plant_code text not null,
  yards numeric,
  loads integer not null,
  updated_at timestamptz not null default now(),
  primary key (ship_date, plant_code)
);
alter table public.dispatch_loads enable row level security;
alter table public.dispatch_plant_days enable row level security;
revoke all on public.dispatch_loads, public.dispatch_plant_days from anon, authenticated;
grant select, insert, update, delete on public.dispatch_loads, public.dispatch_plant_days to service_role;

-- Takes the feed's plants as they stand. A truck's last ticket is a new load once it is 25 minutes past the one before,
-- so a ticket whose time is corrected is not counted twice.
create function public.record_dispatch_loads(day date, plants jsonb) returns void language sql security definer set search_path to 'public' as $$
  insert into dispatch_plant_days (ship_date, plant_code, yards, loads)
  select day, p.key, (p.value ->> 'yards')::numeric, (p.value ->> 'loads')::integer from jsonb_each(plants) p
  on conflict (ship_date, plant_code) do update set yards = excluded.yards, loads = excluded.loads, updated_at = now()
  where (dispatch_plant_days.yards, dispatch_plant_days.loads) is distinct from (excluded.yards, excluded.loads);

  insert into dispatch_loads (ship_date, plant_code, truck, loaded_at)
  select day, p.key, t.key, t.value::timestamptz
  from jsonb_each(plants) p, jsonb_each_text(coalesce(p.value -> 'trucks', '{}')) t
  where (t.value::timestamptz at time zone 'America/Chicago')::date = day
    and not exists (select 1 from dispatch_loads l where l.truck = t.key
      and l.loaded_at between t.value::timestamptz - interval '25 minutes' and t.value::timestamptz + interval '25 minutes')
  on conflict do nothing;
$$;

-- Each plant's day: trucks used, the most tied up at once, and the plant's own active mixer operators today. A load
-- ties its truck up until that truck's next load, at most the plant's usual time between loads over 60 days.
create function public.dispatch_operator_staffing(since date, plant_codes text[])
returns table (day date, plant_code text, loads integer, yards numeric, used integer, needed integer, own integer)
language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
begin
  if not has_it_access() then raise exception 'IT Access required' using errcode = '42501'; end if;
  return query
  with l as (
    select x.ship_date, x.plant_code, x.truck, x.loaded_at,
      lead(x.loaded_at) over (partition by x.ship_date, x.truck order by x.loaded_at) as next_at
    from dispatch_loads x where x.ship_date >= least(since, current_date - 60)
  ), usual as (
    select l.plant_code, percentile_cont(0.5) within group (order by l.next_at - l.loaded_at) as gap
    from l where l.next_at is not null group by l.plant_code
  ), events as (
    select l.ship_date, l.plant_code, l.loaded_at as at, 1 as step from l where l.ship_date >= since
    union all
    select l.ship_date, l.plant_code, least(l.next_at, l.loaded_at + coalesce(u.gap, interval '2 hours')), -1
    from l left join usual u using (plant_code) where l.ship_date >= since
  ), busy as (
    select e.ship_date, e.plant_code,
      sum(e.step) over (partition by e.ship_date, e.plant_code order by e.at, e.step rows unbounded preceding) as trucks
    from events e
  ), peak as (
    select b.ship_date, b.plant_code, max(b.trucks)::integer as needed from busy b group by 1, 2
  ), counted as (
    select l.ship_date, l.plant_code, count(*)::integer as loads, count(distinct l.truck)::integer as used from l group by 1, 2
  ), roster as (
    select o.plant_code, count(*)::integer as own from operators o
    where o.status = 'Active' and o.position = 'Mixer Operator' group by 1
  )
  select p.ship_date, p.plant_code, coalesce(d.loads, c.loads), d.yards, c.used, p.needed, coalesce(r.own, 0)
  from peak p join counted c using (ship_date, plant_code)
  left join dispatch_plant_days d using (ship_date, plant_code)
  left join roster r on r.plant_code = p.plant_code
  where p.plant_code = any (plant_codes)
  order by 1, 2;
end
$$;
revoke all on function public.has_it_access(), public.record_dispatch_loads(date, jsonb), public.dispatch_operator_staffing(date, text[]) from public, anon, authenticated;
grant execute on function public.has_it_access(), public.dispatch_operator_staffing(date, text[]) to authenticated, service_role;
grant execute on function public.record_dispatch_loads(date, jsonb) to service_role;
commit;
