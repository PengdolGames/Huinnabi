-- dev-lock.sql로 잠근 것을 푼다
begin;
alter role authenticator reset pgrst.db_pre_request;
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('drop policy if exists "개발 서버는 관리자만" on public.%I', t);
  end loop;
end $$;
drop policy if exists "개발 서버는 관리자만" on storage.objects;
drop function if exists public.dev_gate();
commit;
notify pgrst, 'reload config';
