// 실제 Postgres(WASM) 위에 Supabase의 auth, storage 뼈대만 흉내 내고 마이그레이션을 그대로 적용한다
import {PGlite} from '@electric-sql/pglite';
import {readFileSync, readdirSync} from 'node:fs';
const dir=new URL('../supabase/migrations/',import.meta.url);
export async function makeDb(){
  const db=new PGlite();
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
    create schema storage; grant usage on schema storage to authenticated;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text); alter table storage.objects enable row level security;
    grant all on storage.objects to authenticated;
    create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
    grant execute on all functions in schema storage to authenticated;
    create publication supabase_realtime;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  for(const f of readdirSync(dir).sort())await db.exec(readFileSync(new URL(f,dir),'utf8'));
  // who: null(세션 없음) 또는 {id, anon}
  db.as=(who,fn)=>db.transaction(async tx=>{
    await tx.query(`select set_config('request.jwt.claims',$1,true)`,[who?JSON.stringify({sub:who.id,is_anonymous:!!who.anon}):'']);
    await tx.exec(`set local role ${who?'authenticated':'anon'}`);return fn(tx)});
  db.user=async(id,o={})=>{await db.query('insert into auth.users values($1) on conflict do nothing',[id]);return{id,...o}};
  return db}
