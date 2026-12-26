-- 촛불을 놓은 자리를 저장한다. 한 사람이 한 빈소에 최근 12개까지
create table public.candles (
  id bigint generated always as identity primary key,
  pet_id uuid not null references public.pets on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  x real not null check (x between -5.6 and 5.6),
  z real not null check (z between -2.75 and 6.6),
  placed_at timestamptz not null default clock_timestamp()
);
create index on public.candles (pet_id, id desc);
alter table public.candles enable row level security;            -- 정책 없음: 함수로만 접근
revoke all on public.candles from anon, authenticated;

alter function public.pet_state(uuid) rename to pet_state_base;
alter function public.pet_state_base(uuid) set schema private;
create function public.pet_state(p_pet uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.pet_state_base(p_pet) || jsonb_build_object('spots', coalesce((
    select jsonb_agg(jsonb_build_array(x, z, id) order by id)
    from (select x, z, id from public.candles where pet_id = p_pet order by id desc limit 60) t), '[]'::jsonb))
$$;

create function public.add_candle(p_pet uuid, p_x real, p_z real) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.add_tribute(p_pet, 'candle');                    -- 로그인 확인과 개수 세기
  insert into public.candles (pet_id, user_id, x, z) values (p_pet, auth.uid(), p_x, p_z);
  delete from public.candles where pet_id = p_pet and user_id = auth.uid() and id not in (
    select id from public.candles where pet_id = p_pet and user_id = auth.uid() order by id desc limit 12);
  return public.pet_state(p_pet);
end $$;

revoke execute on function private.pet_state_base(uuid), public.pet_state(uuid), public.add_candle(uuid, real, real)
  from public, anon, authenticated;
grant execute on function public.pet_state(uuid) to anon, authenticated;
grant execute on function public.add_candle(uuid, real, real) to authenticated;
