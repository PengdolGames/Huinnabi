-- 직접 입력: 누구나(로그인) 사진과 이름으로 좋아하던 것을 넣어 그 빈소에만 올린다. 관리자를 거치지 않는다
alter table public.items add column maker uuid references auth.users on delete cascade;   -- 비어 있으면 관리자가 제공한 물품
alter table public.items add column custom boolean generated always as (maker is not null) stored;
create index on public.items (pet_id) where maker is not null;

create function private.things_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.maker is null then return new; end if;
  if private.is_base_item(new.id) or new.pet_id is null or new.photo is null
     or split_part(new.photo, '/', 1) <> new.maker::text then
    raise exception 'bad_item';
  end if;
  if (select count(*) from public.items where maker = new.maker and pet_id = new.pet_id) >= 20 then
    raise exception 'too_many';
  end if;
  new.cat := '직접 입력'; new.shape := 'bowl'; new.color := 'cream'; new.emoji := null;
  new.off := false; new.created_at := now();
  return new;
end $$;
create trigger things_before_insert before insert on public.items
  for each row execute function private.things_before_insert();
revoke execute on function private.things_before_insert() from public, anon, authenticated;

create policy "로그인한 사람이 직접 입력한다" on public.items for insert to authenticated
  with check (private.is_member() and maker = auth.uid());
create policy "직접 입력한 것은 만든 사람과 보호자와 관리자가 지운다" on public.items for delete to authenticated
  using (maker is not null and (maker = auth.uid() or private.can_manage(pet_id)));
