-- 흰나비 추모관: 테이블, 권한(RLS), 서버 함수
-- 원칙: 브라우저는 믿지 않는다. 누가 무엇을 할 수 있는지는 전부 여기서 정한다.

create schema if not exists private;          -- API로 노출되지 않는 내부 함수용
grant usage on schema private to anon, authenticated;

-- ---------- 테이블 ----------
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.pets (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  room_no int not null unique check (room_no > 0),
  name text not null check (char_length(btrim(name)) between 1 and 12),
  kind text not null check (kind in ('dog','cat','rabbit','hamster','bird','turtle','star')),
  color text not null check (color in ('white','cream','brown','gray','black','gold','green')),
  met_on date,
  left_on date,
  line text not null default '' check (char_length(line) <= 50),
  place text not null default 'in' check (place in ('in','out')),
  photo text check (photo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  created_at timestamptz not null default now(),
  check (met_on is null or left_on is null or met_on <= left_on)
);
create index on public.pets (owner);

create table public.items (                   -- 관리자가 제공하거나 고친 물품
  id text primary key check (id ~ '^[a-z0-9]{1,40}$'),
  name text not null check (char_length(btrim(name)) between 1 and 14),
  cat text not null check (char_length(cat) between 1 and 12),
  shape text not null check (char_length(shape) <= 20),
  color text not null check (char_length(color) <= 20),
  emoji text check (char_length(emoji) <= 16),
  photo text check (photo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  pet_id uuid references public.pets on delete cascade,   -- 비어 있으면 모든 빈소
  off boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.requests (                -- 물품 신청
  id uuid primary key default gen_random_uuid(),
  requester uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 14),
  cat text not null check (char_length(cat) between 1 and 12),
  note text not null default '' check (char_length(note) <= 120),
  pet_id uuid references public.pets on delete set null,
  pet_name text not null default '' check (char_length(pet_name) <= 12),
  status text not null default 'wait' check (status in ('wait','done','no')),
  created_at timestamptz not null default now()
);
create index on public.requests (requester, created_at);

create table public.letters (                 -- 게시판 쪽지
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets on delete cascade,
  author uuid not null default auth.uid() references auth.users on delete cascade,
  nick text not null check (char_length(btrim(nick)) between 1 and 10),
  text text not null check (char_length(btrim(text)) between 1 and 200),
  color text not null default 'cream' check (color in ('cream','pink','sky','green','white')),
  created_at timestamptz not null default now()
);
create index on public.letters (pet_id, created_at desc);
create index on public.letters (author, created_at);

create table public.tributes (                -- 헌화와 촛불: 사람마다 한 줄
  pet_id uuid references public.pets on delete cascade,
  user_id uuid references auth.users on delete cascade,
  flower int not null default 0 check (flower between 0 and 999),
  candle int not null default 0 check (candle between 0 and 999),
  primary key (pet_id, user_id)
);

create table public.placements (              -- 상에 올린 물품과 올린 사람
  pet_id uuid references public.pets on delete cascade,
  item_id text not null,
  user_id uuid references auth.users on delete cascade,
  placed_at timestamptz not null default clock_timestamp(),
  primary key (pet_id, item_id, user_id)
);

-- ---------- 권한 확인 함수 ----------
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- 익명 방문자가 아니라 실제로 로그인한 사람인가
create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
$$;

create function private.can_manage(p_pet uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin()
      or exists (select 1 from public.pets where id = p_pet and owner = auth.uid())
$$;

create function private.is_base_item(p_item text) returns boolean
language sql immutable set search_path = '' as $$
  select p_item in ('bowl','bone','sweet','carrot','apple','fish','ball','doll','blanket','leash')
$$;

-- 이 빈소에 올릴 수 있는 물품인가 (기본 물품은 관리자가 고치거나 내리지 않았으면 그대로 쓴다)
create function private.item_ok(p_item text, p_pet uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.items i
                 where i.id = p_item and not i.off and (i.pet_id is null or i.pet_id = p_pet))
      or (private.is_base_item(p_item) and not exists (select 1 from public.items where id = p_item))
$$;

-- 보호자가 올린 물품인가
create function private.is_guarded(p_pet uuid, p_item text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.placements x join public.pets p on p.id = x.pet_id
                 where x.pet_id = p_pet and x.item_id = p_item and x.user_id = p.owner)
$$;

-- ---------- 등록: 호실은 서버가 배정한다 ----------
create function private.pets_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(726001);      -- 동시에 등록해도 같은 호실을 받지 않게
  if (select count(*) from public.pets where owner = auth.uid()) >= 20 then
    raise exception 'too_many';
  end if;
  new.owner := auth.uid();
  new.created_at := now();
  select min(n) into new.room_no
    from generate_series(1, (select count(*) + 1 from public.pets)::int) n
    where not exists (select 1 from public.pets where room_no = n);
  return new;
end $$;
create trigger pets_before_insert before insert on public.pets
  for each row execute function private.pets_before_insert();

-- ---------- 도배 방지 ----------
create function private.letters_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.letters
      where author = auth.uid() and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'too_many';
  end if;
  new.created_at := now();
  return new;
end $$;
create trigger letters_before_insert before insert on public.letters
  for each row execute function private.letters_before_insert();

create function private.requests_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.requests
      where requester = auth.uid() and created_at > now() - interval '1 day') >= 10 then
    raise exception 'too_many';
  end if;
  new.created_at := now();
  return new;
end $$;
create trigger requests_before_insert before insert on public.requests
  for each row execute function private.requests_before_insert();

-- ---------- RLS ----------
alter table public.admins     enable row level security;
alter table public.pets       enable row level security;
alter table public.items      enable row level security;
alter table public.requests   enable row level security;
alter table public.letters    enable row level security;
alter table public.tributes   enable row level security;  -- 정책 없음: 아래 함수로만 접근
alter table public.placements enable row level security;  -- 정책 없음: 아래 함수로만 접근

revoke all on public.admins, public.pets, public.items, public.requests,
              public.letters, public.tributes, public.placements from anon, authenticated;

grant select on public.pets, public.items, public.letters to anon, authenticated;
grant insert (id, name, kind, color, met_on, left_on, line, place, photo) on public.pets to authenticated;
grant update (place, photo) on public.pets to authenticated;   -- 호실과 보호자는 바꿀 수 없다
grant delete on public.pets to authenticated;
grant insert, update, delete on public.items to authenticated;
grant select, delete on public.requests to authenticated;
grant insert (id, name, cat, note, pet_id, pet_name) on public.requests to authenticated;
grant update (status) on public.requests to authenticated;
grant insert (id, pet_id, nick, text, color) on public.letters to authenticated;
grant delete on public.letters to authenticated;

create policy "누구나 본다" on public.pets for select using (true);
create policy "로그인한 사람만 등록한다" on public.pets for insert to authenticated
  with check (private.is_member() and owner = auth.uid());
create policy "보호자와 관리자만 고친다" on public.pets for update to authenticated
  using (owner = auth.uid() or private.is_admin()) with check (owner = auth.uid() or private.is_admin());
create policy "보호자와 관리자만 지운다" on public.pets for delete to authenticated
  using (owner = auth.uid() or private.is_admin());

create policy "누구나 본다" on public.items for select using (true);
create policy "관리자만 추가한다" on public.items for insert to authenticated with check (private.is_admin());
create policy "관리자만 고친다" on public.items for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "관리자만 지운다" on public.items for delete to authenticated using (private.is_admin());

create policy "신청자와 관리자만 본다" on public.requests for select to authenticated
  using (requester = auth.uid() or private.is_admin());
create policy "자기 이름으로 신청한다" on public.requests for insert to authenticated
  with check (requester = auth.uid() and status = 'wait');
create policy "관리자만 처리한다" on public.requests for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "관리자만 지운다" on public.requests for delete to authenticated using (private.is_admin());

create policy "누구나 본다" on public.letters for select using (true);
create policy "자기 이름으로 쓴다" on public.letters for insert to authenticated with check (author = auth.uid());
create policy "쓴 사람과 보호자와 관리자만 뗀다" on public.letters for delete to authenticated
  using (author = auth.uid() or private.can_manage(pet_id));

-- ---------- 상과 헌화: 함수로만 바꾼다 ----------
create function public.is_admin() returns boolean
language sql stable set search_path = '' as $$ select private.is_admin() $$;

-- 빈소 상태. 누가 올렸는지는 알려주지 않고, 내가 올렸는지와 보호자가 올렸는지만 알려준다
create function public.pet_state(p_pet uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'flower', coalesce((select sum(flower) from public.tributes where pet_id = p_pet), 0),
    'candle', coalesce((select sum(candle) from public.tributes where pet_id = p_pet), 0),
    'items', coalesce((
      select jsonb_agg(t) from (
        select x.item_id as item, count(*)::int as count,
               extract(epoch from min(x.placed_at)) * 1000 as first,
               coalesce(bool_or(x.user_id = auth.uid()), false) as mine,
               private.is_guarded(p_pet, x.item_id) as guarded
        from public.placements x
        where x.pet_id = p_pet and private.item_ok(x.item_id, p_pet)
        group by x.item_id order by min(x.placed_at)
      ) t), '[]'::jsonb))
$$;

create function public.add_tribute(p_pet uuid, p_kind text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  if p_kind not in ('flower','candle') then raise exception 'bad_kind'; end if;
  insert into public.tributes as t (pet_id, user_id, flower, candle)
  values (p_pet, auth.uid(), (p_kind = 'flower')::int, (p_kind = 'candle')::int)
  on conflict (pet_id, user_id) do update
    set flower = least(999, t.flower + excluded.flower),
        candle = least(999, t.candle + excluded.candle);
  return public.pet_state(p_pet);
end $$;

-- 상에 올리기. 8개가 찼으면 p_remove로 내릴 것을 골라야 한다. 내리기와 올리기는 한 번에 처리된다
create function public.place_item(p_pet uuid, p_item text, p_remove text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  perform 1 from public.pets where id = p_pet for update;   -- 같은 상은 한 사람씩 차례로
  if not found then raise exception 'not_found'; end if;
  if not private.item_ok(p_item, p_pet) then raise exception 'bad_item'; end if;

  if not exists (select 1 from public.placements where pet_id = p_pet and item_id = p_item) then
    select count(distinct item_id) into n from public.placements
      where pet_id = p_pet and private.item_ok(item_id, p_pet);
    if n >= 8 then
      if p_remove is null or not exists (
        select 1 from public.placements
        where pet_id = p_pet and item_id = p_remove and private.item_ok(p_remove, p_pet)) then
        raise exception 'table_full';
      end if;
      if private.is_guarded(p_pet, p_remove) and not private.can_manage(p_pet) then
        raise exception 'guarded';
      end if;
      delete from public.placements where pet_id = p_pet and item_id = p_remove;
      if n - 1 >= 8 then raise exception 'table_full'; end if;
    end if;
  end if;
  insert into public.placements (pet_id, item_id, user_id) values (p_pet, p_item, auth.uid())
    on conflict do nothing;
  return public.pet_state(p_pet);
end $$;

-- 내가 올린 것 거두기
create function public.unplace_item(p_pet uuid, p_item text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  delete from public.placements where pet_id = p_pet and item_id = p_item and user_id = auth.uid();
  return public.pet_state(p_pet);
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(), private.is_member(), private.can_manage(uuid) to anon, authenticated;
grant execute on function public.is_admin(), public.pet_state(uuid) to anon, authenticated;
grant execute on function public.add_tribute(uuid, text), public.place_item(uuid, text, text),
                          public.unplace_item(uuid, text) to authenticated;

-- ---------- 사진 ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 3145728, array['image/jpeg']);

create policy "photos: 로그인한 사람이 자기 폴더에 올린다" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and private.is_member() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos: 올린 사람과 관리자가 조회한다" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or private.is_admin()));
create policy "photos: 올린 사람과 관리자가 지운다" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or private.is_admin()));

-- ---------- 실시간 알림 ----------
alter publication supabase_realtime add table public.pets, public.items, public.requests;
