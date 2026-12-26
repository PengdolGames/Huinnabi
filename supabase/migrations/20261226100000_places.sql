-- 실내는 10층(한 층 12곳, 1~120번), 야외는 1번부터 끝없이. 번호는 장소마다 따로 매긴다
alter table public.pets drop constraint pets_room_no_key;
alter table public.pets add constraint pets_place_room_no_key unique (place, room_no);
alter table public.pets add constraint pets_indoor_max check (place = 'out' or room_no <= 120);

-- 그 장소에서 가장 앞의 빈자리. 실내가 꽉 찼으면 floor_full
create function private.free_room(p_place text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(726001);
  select min(g) into n
    from generate_series(1, (select count(*) + 1 from public.pets where place = p_place)::int) g
    where not exists (select 1 from public.pets where place = p_place and room_no = g);
  if p_place = 'in' and n > 120 then raise exception 'floor_full'; end if;
  return n;
end $$;

create or replace function private.pets_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(726001);
  if (select count(*) from public.pets where owner = auth.uid()) >= 20 then
    raise exception 'too_many';
  end if;
  new.owner := auth.uid();
  new.created_at := now();
  new.room_no := private.free_room(new.place);
  return new;
end $$;

-- 장소는 아래 함수로만 바꾼다
revoke update (place) on public.pets from authenticated;

-- 빈소 옮기기. 보호자는 실내와 야외만 바꾸고(번호는 서버가 배정), 번호까지 고르는 것은 관리자만 한다
create function public.move_pet(p_pet uuid, p_place text, p_no int default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int; old_place text; old_no int;
begin
  if not private.can_manage(p_pet) or (p_no is not null and not private.is_admin()) then
    raise exception 'denied';
  end if;
  if p_place is null or p_place not in ('in', 'out') then raise exception 'bad_place'; end if;
  perform pg_advisory_xact_lock(726001);
  select place, room_no into old_place, old_no from public.pets where id = p_pet for update;
  if not found then raise exception 'not_found'; end if;
  if p_no is null then
    if old_place = p_place then return old_no; end if;
    n := private.free_room(p_place);
  else
    n := p_no;
    if n < 1 or (p_place = 'in' and n > 120) or n > 100000 then raise exception 'bad_place'; end if;
    if exists (select 1 from public.pets where place = p_place and room_no = n and id <> p_pet) then
      raise exception 'taken';
    end if;
  end if;
  update public.pets set place = p_place, room_no = n where id = p_pet;
  return n;
end $$;

revoke execute on function private.free_room(text), public.move_pet(uuid, text, int) from public, anon, authenticated;
grant execute on function public.move_pet(uuid, text, int) to authenticated;
