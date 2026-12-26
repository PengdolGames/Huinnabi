// 개발 서버 잠금(supabase/dev-lock.sql)이 관리자만 통과시키는지 확인한다
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {makeDb} from './db.mjs';
const sql=f=>readFileSync(new URL('../supabase/'+f,import.meta.url),'utf8'),U=n=>`00000000-0000-4000-8000-00000000000${n}`;
const db=await makeDb();await db.exec('create role authenticator;create role service_role;');
const admin=await db.user(U(1)),member=await db.user(U(2)),anon=await db.user(U(3),{anon:true});
const q=(w,s,p=[])=>db.as(w,tx=>tx.query(s,p)).then(r=>r.rows),no=(p,re)=>assert.rejects(p,re);
const gate=(w,path)=>db.as(w,async tx=>{await tx.query(`select set_config('request.path',$1,true)`,[path]);await tx.query('select public.dev_gate()')});
const hook=async()=>(await db.query(`select rolconfig from pg_roles where rolname='authenticator'`)).rows[0].rolconfig;
test('관리자가 없거나 다른 사람의 빈소가 있으면 잠그지 않는다',async()=>{
  await no(db.exec(sql('dev-lock.sql')),/관리자가 없습니다/);await db.exec('rollback');await db.query('insert into admins values($1)',[admin.id]);
  await q(member,`insert into pets(name,kind,color) values('초코','dog','brown')`);await no(db.exec(sql('dev-lock.sql')),/실제 서버로 보여서/);await db.exec('rollback');assert.equal(await hook(),null);
  await db.exec('delete from pets')});
test('잠그면 관리자만 읽고 쓴다',async()=>{
  await db.exec(sql('dev-lock.sql'));await db.exec(sql('dev-lock.sql')); // 두 번 실행해도 된다
  const [p]=await q(admin,`insert into pets(name,kind,color) values('펀치','star','brown') returning id`);assert.equal((await q(admin,'select * from pets')).length,1);
  for(const w of[null,anon,member])for(const t of['pets','items','letters','animals','settings'])assert.equal((await q(w,`select * from ${t}`)).length,0,t);
  await no(q(member,`insert into pets(name,kind,color) values('몰래','dog','brown')`),/row-level security/);
  await no(q(member,`insert into letters(pet_id,nick,text) values($1,'가','나')`,[p.id]),/row-level security/);
  await no(q(member,`insert into storage.objects(bucket_id,name) values('photos',$1)`,[member.id+'/a.jpg']),/row-level security/);
  await q(admin,`insert into storage.objects(bucket_id,name) values('photos',$1)`,[admin.id+'/a.jpg'])});
test('서버 함수도 관리자만 부른다. 관리자인지 묻는 것만 예외',async()=>{
  assert.deepEqual(await hook(),['pgrst.db_pre_request=public.dev_gate']);
  for(const w of[null,anon,member]){await no(gate(w,'/rpc/pet_state'),/dev_only/);await no(gate(w,'/pets'),/dev_only/);await gate(w,'/rpc/is_admin')}
  await gate(admin,'/rpc/pet_state');await gate(admin,'/pets')});
test('풀면 원래대로 돌아온다',async()=>{await db.exec(sql('dev-unlock.sql'));assert.equal((await q(null,'select * from pets')).length,1);assert.equal(await hook(),null)});
