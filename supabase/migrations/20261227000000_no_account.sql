-- 이메일이나 계정 없이 등록한다. 방문자마다 자동으로 생기는 익명 계정이 보호자가 되고,
-- 다른 기기에서는 '보호자 번호'를 넣어 같은 빈소의 보호자가 된다.

-- 접속한 사람이면 등록과 사진 올리기를 할 수 있다 (이전: 이메일로 로그인한 사람만)
create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$ select auth.uid() is not null $$;

-- ---------- 보호자 번호 ----------
create table private.pet_codes (
  pet_id uuid primary key references public.pets on delete cascade,
  code text not null unique
);
create table private.pet_keepers (            -- 번호를 넣어 보호자가 된 기기
  pet_id uuid references public.pets on delete cascade,
  user_id uuid references auth.users on delete cascade,
  primary key (pet_id, user_id)
);
create index on private.pet_keepers (user_id);
create table private.code_tries (user_id uuid not null references auth.users on delete cascade, at timestamptz not null default now());
create index on private.code_tries (user_id, at);
revoke all on private.pet_codes, private.pet_keepers, private.code_tries from public, anon, authenticated;
alter table private.pet_codes enable row level security;
alter table private.pet_keepers enable row level security;
alter table private.code_tries enable row level security;

create or replace function private.can_manage(p_pet uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin()
      or exists (select 1 from public.pets where id = p_pet and owner = auth.uid())
      or exists (select 1 from private.pet_keepers where pet_id = p_pet and user_id = auth.uid())
$$;

-- 보호자가 올린 물품인가 (번호로 이어진 기기도 보호자다)
create or replace function private.is_guarded(p_pet uuid, p_item text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.placements x join public.pets p on p.id = x.pet_id
                 where x.pet_id = p_pet and x.item_id = p_item
                   and (x.user_id = p.owner or exists (
                     select 1 from private.pet_keepers k where k.pet_id = p_pet and k.user_id = x.user_id)))
$$;

drop policy "보호자와 관리자만 고친다" on public.pets;
create policy "보호자와 관리자만 고친다" on public.pets for update to authenticated
  using (private.can_manage(id)) with check (private.can_manage(id));
drop policy "보호자와 관리자만 지운다" on public.pets;
create policy "보호자와 관리자만 지운다" on public.pets for delete to authenticated
  using (private.can_manage(id));

-- 번호 보기: 보호자와 관리자만. 처음 볼 때 만들고, p_new면 새로 바꾼다. 바꾸면 이어 둔 다른 기기도 모두 끊는다
create function public.pet_code(p_pet uuid, p_new boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare v text; b bytea; abc constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   -- 헷갈리는 0 O 1 I는 뺀다
begin
  if not private.can_manage(p_pet) then raise exception 'denied'; end if;
  perform 1 from public.pets where id = p_pet for update;
  if not found then raise exception 'not_found'; end if;
  if p_new then
    delete from private.pet_codes where pet_id = p_pet;
    delete from private.pet_keepers where pet_id = p_pet and user_id <> auth.uid();
  end if;
  select code into v from private.pet_codes where pet_id = p_pet;
  if v is null then
    b := sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()));
    select string_agg(substr(abc, get_byte(b, i) % 32 + 1, 1), '' order by i) into v from generate_series(0, 9) i;
    insert into private.pet_codes values (p_pet, v);
  end if;
  return v;
end $$;

-- 번호로 보호자 되기. 틀리면 null을 돌려준다. 예외로 끝내면 시도한 기록까지 되돌아가서 횟수를 셀 수 없다
create function public.claim_pet(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  perform pg_advisory_xact_lock(726002, hashtext(auth.uid()::text));
  delete from private.code_tries where at < now() - interval '1 day';
  if (select count(*) from private.code_tries where user_id = auth.uid() and at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many';
  end if;
  select pet_id into v from private.pet_codes where code = upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  if v is null then insert into private.code_tries (user_id) values (auth.uid()); return null; end if;
  insert into private.pet_keepers select v, auth.uid()
    where not exists (select 1 from public.pets where id = v and owner = auth.uid()) on conflict do nothing;
  return v;
end $$;

-- 내가 보호자인 빈소. 다른 사람의 것은 알려주지 않는다
create function public.my_pets() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(id), '{}') from (
    select id from public.pets where owner = auth.uid()
    union select pet_id from private.pet_keepers where user_id = auth.uid()) t
$$;

-- 계정을 확인하지 않으므로 한 기기에서 등록하는 수를 줄인다 (이전: 20곳)
create or replace function private.pets_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(726001);
  if (select count(*) from public.pets where owner = auth.uid()) >= (case when private.is_admin() then 200 else 10 end) then
    raise exception 'too_many';
  end if;
  new.owner := auth.uid();
  new.created_at := now();
  new.room_no := private.free_room(new.place);
  return new;
end $$;

-- ---------- 사진 ----------
-- 액자에는 직접 올린 사진만 건다. 아래에서 보호자에게 액자 사진을 지울 권한을 주므로, 남의 파일을 걸어 두고 지우지 못하게 한다
create function private.pets_check_photo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.photo is not null and (tg_op = 'INSERT' or new.photo is distinct from old.photo)
     and split_part(new.photo, '/', 1) is distinct from auth.uid()::text then
    raise exception 'denied';
  end if;
  return new;
end $$;
create trigger pets_check_photo before insert or update of photo on public.pets
  for each row execute function private.pets_check_photo();

create function private.my_pet_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pets p join private.pet_keepers k on k.pet_id = p.id
                 where p.photo = p_name and k.user_id = auth.uid())
$$;
create policy "photos: 보호자가 액자 사진을 조회한다" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and private.my_pet_photo(name));
create policy "photos: 보호자가 액자 사진을 지운다" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and private.my_pet_photo(name));

revoke execute on function private.pets_check_photo(), private.my_pet_photo(text), public.pet_code(uuid, boolean),
  public.claim_pet(text), public.my_pets() from public, anon, authenticated;
grant execute on function private.my_pet_photo(text), public.pet_code(uuid, boolean), public.claim_pet(text),
  public.my_pets() to authenticated;
