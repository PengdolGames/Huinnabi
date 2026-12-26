-- 빈소에 보호자 이름을 여러 개 적을 수 있다. 화면에 보이는 이름일 뿐, 권한은 owner가 정한다
alter table public.pets add column guardians text[] not null default '{}';
alter table public.pets add constraint pets_guardians_check check (
  cardinality(guardians) <= 6 and array_position(guardians, null) is null
  and array_position(guardians, '') is null and length(array_to_string(guardians, '')) <= 72);
grant insert (guardians), update (guardians) on public.pets to authenticated;   -- 누구의 빈소인지는 기존 RLS가 검사한다
