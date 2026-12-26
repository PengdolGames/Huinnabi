-- 관리자가 바꾸는 전체 설정. time: 시계를 앞으로 옮긴 초
create table public.settings (
  id text primary key check (id in ('time')),
  value numeric not null check (value between 0 and 100000000)
);
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
grant select on public.settings to anon, authenticated;
grant insert, update on public.settings to authenticated;
create policy "누구나 본다" on public.settings for select using (true);
create policy "관리자만 정한다" on public.settings for insert to authenticated with check (private.is_admin());
create policy "관리자만 바꾼다" on public.settings for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
alter publication supabase_realtime add table public.settings;
