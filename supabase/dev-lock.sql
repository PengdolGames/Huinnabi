-- 개발 서버 전용. 실제 서버에서는 실행하지 마세요.
-- 관리자가 아니면 표도, 서버 함수도 전혀 쓸 수 없게 잠근다. 마이그레이션이 아니므로 SQL Editor에서 직접 실행한다.
-- 새 표를 추가한 뒤 다시 실행하면 새 표까지 잠근다. 푸는 방법은 dev-unlock.sql
begin;

-- 실수로 실제 서버에서 실행하면 멈춘다
do $$
begin
  if not exists (select 1 from public.admins) then
    raise exception '관리자가 없습니다. 먼저 README의 관리자 지정을 해 주세요.';
  end if;
  if exists (select 1 from public.pets where owner not in (select user_id from public.admins)) then
    raise exception '관리자가 아닌 사람의 빈소가 있습니다. 실제 서버로 보여서 멈췄습니다.';
  end if;
end $$;

-- 1) 표: 기존 규칙에 더해 관리자여야만 한다
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('drop policy if exists "개발 서버는 관리자만" on public.%I', t);
    execute format('create policy "개발 서버는 관리자만" on public.%I as restrictive for all to anon, authenticated
                    using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;
drop policy if exists "개발 서버는 관리자만" on storage.objects;
create policy "개발 서버는 관리자만" on storage.objects as restrictive for all to anon, authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- 2) API 전체: 요청마다 먼저 불려서, 관리자가 아니면 거절한다. 관리자인지 묻는 요청만 통과시킨다
create or replace function public.dev_gate() returns void
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') then return; end if;
  if current_setting('request.path', true) = '/rpc/is_admin' then return; end if;
  if not private.is_admin() then
    raise sqlstate 'PT403' using message = 'dev_only';
  end if;
end $$;
revoke execute on function public.dev_gate() from public;
grant execute on function public.dev_gate() to anon, authenticated, service_role;
alter role authenticator set pgrst.db_pre_request = 'public.dev_gate';
commit;
notify pgrst, 'reload config';
