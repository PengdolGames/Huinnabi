-- 접속자 통계. 한 기기를 하루에 한 번만 세고, 관리자만 합계로 본다. IP와 브라우저 정보는 남기지 않는다
create table private.visits (
  day date not null,                          -- 한국 날짜
  user_id uuid not null references auth.users on delete cascade,
  at timestamptz not null default now(),      -- 그날 처음 들어온 시각
  via text not null default 'direct' check (via in ('instagram', 'kakao', 'search', 'link', 'direct')),
  primary key (day, user_id)
);
create index on private.visits (user_id, day);
revoke all on private.visits from public, anon, authenticated;
alter table private.visits enable row level security;

-- 들어온 것을 적는다. 관리자는 세지 않는다. 13개월이 지난 기록은 지운다
create function public.visit(p_via text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.is_admin() then return; end if;
  insert into private.visits(day, user_id, via)
    values ((now() at time zone 'Asia/Seoul')::date, auth.uid(), case when p_via in ('instagram', 'kakao', 'search', 'link') then p_via else 'direct' end)
    on conflict do nothing;
  if found then delete from private.visits where day < (now() at time zone 'Asia/Seoul')::date - 396; end if;
end $$;

create function public.visit_stats(p_days integer default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare d1 date := (now() at time zone 'Asia/Seoul')::date; n integer := least(greatest(coalesce(p_days, 14), 1), 90);
begin
  if not private.is_admin() then raise exception 'denied'; end if;
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d.day, 'people', c.people, 'fresh', c.fresh, 'pets', c.pets) order by d.day)
      from (select d1 - g as day from generate_series(0, n - 1) g) d,
      lateral (select (select count(*) from private.visits v where v.day = d.day) as people,
        (select count(*) from private.visits v where v.day = d.day and not exists (select 1 from private.visits o where o.user_id = v.user_id and o.day < v.day)) as fresh,
        (select count(*) from public.pets p where (p.created_at at time zone 'Asia/Seoul')::date = d.day) as pets) c),
    'hours', (select jsonb_agg(c.n order by h) from generate_series(0, 23) h,
      lateral (select count(*) as n from private.visits v where v.day > d1 - n and extract(hour from v.at at time zone 'Asia/Seoul') = h) c),
    'via', (select coalesce(jsonb_object_agg(via, c), '{}') from (select via, count(*) c from private.visits where day > d1 - n group by via) t),
    'total', (select count(distinct user_id) from private.visits),
    'mourners', (select count(distinct user_id) from public.tributes where not exists (select 1 from public.admins a where a.user_id = tributes.user_id)),
    'pets', (select count(*) from public.pets), 'letters', (select count(*) from public.letters));
end $$;
revoke execute on function public.visit(text), public.visit_stats(integer) from public, anon, authenticated;
grant execute on function public.visit(text), public.visit_stats(integer) to authenticated;
