-- 작은 액자: 보호자와 관리자가 빈소 옆에 사진을 8장까지 건다. 고치는 것은 아래 함수로만 할 수 있다
alter table public.pets add column frames text[] not null default '{}'
  check (cardinality(frames) <= 8 and array_position(frames, null) is null);

create function public.add_frame(p_pet uuid, p_photo text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare v text[];
begin
  if private.can_manage(p_pet) is not true then raise exception 'denied'; end if;
  -- 직접 올린 사진만 건다. 보호자에게 걸린 사진을 지울 권한을 주므로, 남의 파일을 걸어 두고 지우지 못하게 한다
  if p_photo is null or p_photo !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
     or split_part(p_photo, '/', 1) is distinct from auth.uid()::text then raise exception 'denied'; end if;
  select frames into v from public.pets where id = p_pet for update;
  if not found then raise exception 'not_found'; end if;
  if p_photo = any(v) then return v; end if;
  if cardinality(v) >= 8 then raise exception 'frames_full'; end if;
  update public.pets set frames = frames || p_photo where id = p_pet returning frames into v;
  return v;
end $$;

create function public.drop_frame(p_pet uuid, p_photo text) returns text[]
language plpgsql security definer set search_path = '' as $$
declare v text[];
begin
  if private.can_manage(p_pet) is not true then raise exception 'denied'; end if;
  update public.pets set frames = array_remove(frames, p_photo) where id = p_pet returning frames into v;
  if not found then raise exception 'not_found'; end if;
  return v;
end $$;

revoke execute on function public.add_frame(uuid, text), public.drop_frame(uuid, text) from public, anon, authenticated;
grant execute on function public.add_frame(uuid, text), public.drop_frame(uuid, text) to authenticated;

-- 빈소에 걸린 작은 액자의 사진 파일도 그 빈소의 보호자가 지울 수 있다
create or replace function private.my_pet_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pets where (photo = p_name or p_name = any(frames)) and private.can_manage(id))
      or exists (select 1 from public.items where photo = p_name and maker is not null and private.can_manage(pet_id))
$$;
