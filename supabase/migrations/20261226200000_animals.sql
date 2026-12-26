-- 관리자가 추가하는 동물, 그리고 등록한 뒤 동물 종류와 색 바꾸기
create table public.animals (
  id text primary key check (id ~ '^[a-z0-9]{1,40}$'),
  name text not null check (char_length(btrim(name)) between 1 and 14),
  base text not null check (base in ('dog','cat','monkey','hamster','rabbit','guinea','lizard','snake','turtle',
                                     'parrot','bird','duck','fish','spider','star','emoji')),
  size numeric not null default 1 check (size between 0.4 and 2),
  emoji text check (char_length(emoji) <= 16),
  created_at timestamptz not null default now()
);
alter table public.animals enable row level security;
revoke all on public.animals from anon, authenticated;
grant select on public.animals to anon, authenticated;
grant insert, update, delete on public.animals to authenticated;
create policy "누구나 본다" on public.animals for select using (true);
create policy "관리자만 추가한다" on public.animals for insert to authenticated with check (private.is_admin());
create policy "관리자만 고친다" on public.animals for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "관리자만 지운다" on public.animals for delete to authenticated using (private.is_admin());

-- 기본 동물이거나 관리자가 추가한 동물만 쓸 수 있다
alter table public.pets drop constraint pets_kind_check;
alter table public.pets drop constraint pets_color_check;
alter table public.pets add constraint pets_color_check
  check (color in ('white','cream','brown','gray','black','gold','green','red','blue'));
create function private.pets_check_kind() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind not in ('dog','cat','monkey','hamster','rabbit','guinea','lizard','snake','turtle',
                      'parrot','bird','duck','fish','spider','star')
     and not exists (select 1 from public.animals where id = new.kind) then
    raise exception 'bad_kind';
  end if;
  return new;
end $$;
create trigger pets_check_kind before insert or update of kind on public.pets
  for each row execute function private.pets_check_kind();
revoke execute on function private.pets_check_kind() from public, anon, authenticated;
grant update (kind, color) on public.pets to authenticated;   -- 누구의 빈소인지는 기존 RLS가 검사한다

alter publication supabase_realtime add table public.animals;
