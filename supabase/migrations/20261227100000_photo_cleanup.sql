-- 빈소나 물품을 지울 때 사진 파일까지 지울 수 있게, 관리하는 빈소에 걸린 사진을 지울 권한을 준다.
-- 사진은 올린 사람의 폴더에 있어야만 걸 수 있으므로(pets_check_photo, things_before_insert) 남의 다른 파일은 지울 수 없다
create or replace function private.my_pet_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pets where photo = p_name and private.can_manage(id))
      or exists (select 1 from public.items where photo = p_name and maker is not null and private.can_manage(pet_id))
$$;
