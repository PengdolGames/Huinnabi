import test from 'node:test';import assert from 'node:assert/strict';import {makeDb} from './db.mjs';
const db=await makeDb(),u=n=>`00000000-0000-4000-8000-00000000000${n}`;
const owner=await db.user(u(1)),other=await db.user(u(2)),visitor=await db.user(u(3),{anon:true}),visitor2=await db.user(u(4),{anon:true}),admin=await db.user(u(5));
await db.query('insert into public.admins values($1)',[admin.id]);
const q=(who,sql,p=[])=>db.as(who,tx=>tx.query(sql,p)).then(r=>r.rows);
const no=(p,re)=>assert.rejects(p,re);
const add=(who,name='보리')=>q(who,`insert into pets(name,kind,color) values($1,'dog','cream') returning id,room_no,owner`,[name]).then(r=>r[0]);
const place=(who,pet,item,rm=null)=>q(who,'select place_item($1,$2,$3) s',[pet,item,rm]).then(r=>r[0].s);
const pet=await add(owner);
test('등록: 계정 없이 누구나, 보호자와 호실은 서버가 정한다',async()=>{
  assert.equal(pet.owner,owner.id);assert.equal(pet.room_no,1);
  const v=await add(visitor,'계정 없음');assert.equal(v.owner,visitor.id);assert.equal((await q(visitor,'delete from pets where id=$1 returning id',[v.id])).length,1);await no(add(null),/permission denied/);
  await no(q(other,`insert into pets(name,kind,color,owner) values('x','dog','cream',$1)`,[owner.id]),/permission denied/);
  await no(q(owner,'update pets set room_no=9 where id=$1',[pet.id]),/permission denied/)});
test('호실: 지운 자리를 다음 아이가 쓴다',async()=>{
  const a=await add(other,'둘'),b=await add(other,'셋');assert.deepEqual([a.room_no,b.room_no],[2,3]);
  await q(other,'delete from pets where id=$1',[a.id]);assert.equal((await add(owner,'넷')).room_no,2)});
test('빈소 고치기와 지우기: 보호자와 관리자만',async()=>{
  for(const w of[other,visitor]){assert.equal((await q(w,`update pets set photo=null where id=$1 returning id`,[pet.id])).length,0);await no(q(w,`select move_pet($1,'out')`,[pet.id]),/denied/);assert.equal((await q(w,'delete from pets where id=$1 returning id',[pet.id])).length,0)}
  for(const w of[owner,admin])assert.equal((await q(w,`update pets set photo=null where id=$1 returning id`,[pet.id])).length,1)});
test('옮기기: 보호자는 장소만, 번호까지는 관리자만. 겹치거나 11층은 안 된다',async()=>{
  const mv=(w,p,pl,n=null)=>q(w,'select move_pet($1,$2,$3) n',[p,pl,n]).then(r=>r[0].n);
  await no(q(owner,`update pets set place='out' where id=$1`,[pet.id]),/permission denied/);
  assert.equal(await mv(owner,pet.id,'out'),1);await no(mv(owner,pet.id,'out',7),/denied/);
  assert.equal(await mv(admin,pet.id,'in',120),120);await no(mv(admin,pet.id,'in',121),/bad_place/);
  const b=await add(owner,'다섯');await no(mv(admin,b.id,'in',120),/taken/);assert.equal(await mv(admin,b.id,'out',120),120);
  assert.equal(await mv(owner,pet.id,'out'),1);assert.equal(await mv(owner,pet.id,'in'),1);await q(owner,'delete from pets where id=$1',[b.id])});
test('실내가 120곳 모두 차면 야외만 등록된다',async()=>{const d2=await makeDb();for(let i=0;i<13;i++)await d2.user(u(1).slice(0,-2)+(10+i));let k=0;const ins=pl=>d2.as({id:u(1).slice(0,-2)+(10+Math.floor(k++/10))},t=>t.query(`insert into pets(name,kind,color,place) values('x','dog','cream',$1) returning room_no`,[pl]));
  let last;for(let i=0;i<120;i++)last=await ins('in');assert.equal(last.rows[0].room_no,120);await no(ins('in'),/floor_full/);assert.equal((await ins('out')).rows[0].room_no,1)});
test('헌화: 방문자도 가능, 표를 직접 고칠 수는 없다',async()=>{
  await q(visitor,`select add_tribute($1,'flower')`,[pet.id]);const s=(await q(visitor,`select add_tribute($1,'flower') s`,[pet.id]))[0].s;assert.equal(s.flower,2);
  await no(q(visitor,'update tributes set flower=999'),/permission denied/);await no(q(visitor,'select * from placements'),/permission denied/);await no(q(null,`select add_tribute($1,'flower')`,[pet.id]),/permission denied/)});
test('상: 8개 제한, 보호자 물품 보호, 한 번에 바꾸기',async()=>{
  for(const i of['bowl','ball','fish'])await place(owner,pet.id,i);for(const i of['bone','sweet','carrot','apple','doll'])await place(visitor,pet.id,i);
  await no(place(visitor2,pet.id,'leash'),/table_full/);
  await no(place(visitor2,pet.id,'leash','bowl'),/guarded/);await no(place(other,pet.id,'leash','ball'),/guarded/);await no(place(visitor2,pet.id,'leash','blanket'),/table_full/);
  let s=await place(visitor2,pet.id,'leash','bone');assert.equal(s.items.length,8);assert(!s.items.some(i=>i.item==='bone'));
  s=await place(visitor2,pet.id,'bowl');assert.equal(s.items.find(i=>i.item==='bowl').count,2); // 이미 있는 것은 꽉 차도 더할 수 있다
  await place(owner,pet.id,'sweet');await no(place(visitor2,pet.id,'bone','sweet'),/guarded/); // 보호자가 더 올리면 보호된다
  s=await place(admin,pet.id,'bone','fish');assert(!s.items.some(i=>i.item==='fish'));
  s=await place(owner,pet.id,'fish','bowl');assert.equal(s.items.length,8);
  await no(place(visitor,pet.id,'없는것'),/bad_item/)});
test('거두기: 자기 것만',async()=>{const s=(await q(visitor2,`select unplace_item($1,'ball') s`,[pet.id]))[0].s;assert(s.items.some(i=>i.item==='ball'&&i.guarded&&!i.mine))});
test('쪽지: 쓴 사람, 보호자, 관리자만 뗀다. 1분에 5장까지',async()=>{
  const w=who=>q(who,`insert into letters(pet_id,nick,text) values($1,'구름','보고 싶어') returning id,author`,[pet.id]).then(r=>r[0]);
  const a=await w(visitor),d=(who,id)=>q(who,'delete from letters where id=$1 returning id',[id]).then(r=>r.length);assert.equal(a.author,visitor.id);
  assert.equal(await d(visitor2,a.id),0);assert.equal(await d(other,a.id),0);assert.equal(await d(owner,a.id),1);
  const b=await w(visitor);assert.equal(await d(visitor,b.id),1);const c=await w(visitor2);assert.equal(await d(admin,c.id),1);
  for(let i=0;i<5;i++)await w(other);await no(w(other),/too_many/)});
test('물품과 신청: 관리자만 제공하고, 신청은 본인과 관리자만 본다',async()=>{
  await no(q(other,`insert into items(id,name,cat,shape,color) values('x1','캔','food','can','blue')`),/row-level security/);
  await q(admin,`insert into items(id,name,cat,shape,color) values('x1','캔','옷','can','blue')`);
  await no(q(other,`insert into requests(name,cat,status) values('캔','food','done')`),/permission denied/);
  await q(visitor,`insert into requests(name,cat) values('캔','food')`);assert.equal((await q(other,'select * from requests')).length,0);assert.equal((await q(admin,'select * from requests')).length,1);
  assert.equal((await q(visitor,`update requests set status='done' returning id`)).length,0);assert.equal((await q(admin,`update requests set status='done' returning id`)).length,1);
  await q(admin,`insert into items(id,name,cat,shape,color,off) values('doll','곰','thing','doll','brown',true)`);await no(place(visitor,pet.id,'doll'),/bad_item/)});
test('동물: 관리자만 추가하고, 보호자는 있는 동물로만 바꾼다',async()=>{
  const kind=(w,k)=>q(w,`update pets set kind=$2 where id=$1 returning id`,[pet.id,k]).then(r=>r.length);
  await no(q(other,`insert into animals(id,name,base) values('hog','고슴도치','emoji')`),/row-level security/);
  await no(kind(owner,'hog'),/bad_kind/);await q(admin,`insert into animals(id,name,base,emoji) values('hog','고슴도치','emoji','🦔')`);
  assert.equal(await kind(owner,'hog'),1);assert.equal(await kind(owner,'monkey'),1);assert.equal(await kind(other,'dog'),0);assert.equal(await kind(admin,'hog'),1);
  await q(other,`insert into pets(name,kind,color) values('푸름','fish','blue')`)});
test('직접 입력: 로그인하면 넣고, 자기 사진만, 그 빈소에만, 만든 사람과 보호자와 관리자만 지운다',async()=>{
  const uuid='11111111-1111-4111-8111-111111111111',add=(w,id,o={})=>q(w,`insert into items(id,name,cat,shape,color,photo,pet_id,maker) values($1,'노란 우비','x','y','z',$2,$3,$4) returning cat,custom`,[id,`${(o.dir||w).id}/${uuid}.jpg`,'pet' in o?o.pet:pet.id,(o.maker||w).id]);
  assert.deepEqual((await add(other,'t1'))[0],{cat:'직접 입력',custom:true});assert.equal((await add(visitor,'t0')).length,1);assert.equal((await q(visitor,`delete from items where id='t0' returning id`)).length,1);await no(add(other,'t2',{maker:owner}),/row-level security|bad_item/);
  await no(add(other,'t2',{dir:owner}),/bad_item/);await no(add(other,'t2',{pet:null}),/bad_item/);await no(add(other,'bowl'),/bad_item/);
  assert.equal((await q(other,`update items set name='바꿈' where id='t1' returning id`)).length,0);
  const p2=(await q(other,`insert into pets(name,kind,color) values('둘','dog','brown') returning id`))[0].id;await no(q(other,`select place_item($1,'t1')`,[p2]),/bad_item/);
  const d=(w,id)=>q(w,'delete from items where id=$1 returning id',[id]).then(r=>r.length);assert.equal(await d(visitor2,'t1'),0);assert.equal(await d(owner,'t1'),1);
  await add(other,'t3');assert.equal(await d(other,'t3'),1);await add(other,'t4');assert.equal(await d(admin,'t4'),1);assert.equal(await d(owner,'x1'),0)});
test('보호자 이름: 6명까지, 보호자와 관리자만 고친다',async()=>{
  const set=(w,g)=>q(w,`update pets set guardians=$2 where id=$1 returning guardians g`,[pet.id,g]);
  assert.deepEqual((await set(owner,['엄마','아빠']))[0].g,['엄마','아빠']);assert.equal((await set(admin,['언니'])).length,1);assert.equal((await set(other,['남'])).length,0);
  await no(set(owner,['1','2','3','4','5','6','7']),/check constraint/);await no(set(owner,['']),/check constraint/);await no(set(visitor,['가']).then(r=>{if(!r.length)throw Error('denied')}),/denied/)});
test('촛불: 놓은 자리가 저장되고, 방 밖이나 로그인 전에는 안 된다',async()=>{
  const c=(w,x,z)=>q(w,'select add_candle($1,$2,$3) s',[pet.id,x,z]).then(r=>r[0].s);const n=(await c(visitor,1.5,2)).candle;
  let s=await c(visitor,-2.25,.5);assert.equal(s.candle,n+1);assert.deepEqual(s.spots.at(-1).slice(0,2),[-2.25,.5]);
  await no(c(visitor,9,0),/check constraint/);await no(c(null,0,0),/permission denied/);await no(q(visitor,'select * from candles'),/permission denied/);
  for(let i=0;i<14;i++)s=await c(visitor,i/10,1);assert.equal(s.spots.length,12);assert(s.items)});
test('시간: 관리자만 바꾸고 모두가 본다',async()=>{const set=(w,v)=>q(w,`insert into settings(id,value) values('time',$1) on conflict(id) do update set value=excluded.value returning id`,[v]);
  await no(set(owner,60),/row-level security/);await no(set(visitor,60),/row-level security/);await set(admin,60);await set(admin,300);assert.equal(Number((await q(null,'select value from settings'))[0].value),300)});
test('관리자 표는 아무도 API로 바꿀 수 없다',async()=>{await no(q(admin,'insert into admins values($1)',[other.id]),/permission denied/);assert.equal((await q(admin,'select is_admin() a'))[0].a,true);assert.equal((await q(other,'select is_admin() a'))[0].a,false)});
test('사진: 접속한 사람이 자기 폴더에만',async()=>{const up=(w,f)=>q(w,`insert into storage.objects(bucket_id,name) values('photos',$1) returning id`,[f+'/a.jpg']);await up(owner,owner.id);await up(visitor,visitor.id);
  await no(up(owner,other.id),/row-level security/);await no(up(visitor,owner.id),/row-level security/);await no(up(null,owner.id),/permission denied|row-level security/)});
test('보호자 번호: 보호자만 보고, 번호를 넣은 기기도 보호자가 된다',async()=>{
  const p=await add(visitor,'두부'),code=(w,n=false,id=p.id)=>q(w,'select pet_code($1,$2) c',[id,n]).then(r=>r[0].c),claim=(w,c)=>q(w,'select claim_pet($1) p',[c]).then(r=>r[0].p),mine=w=>q(w,'select my_pets() m').then(r=>r[0].m);
  const c=await code(visitor);assert.match(c,/^[2-9A-HJ-NP-Z]{10}$/);assert.equal(await code(visitor),c);assert.equal(await code(admin),c);
  await no(code(visitor2),/denied/);await no(code(null),/permission denied/);await no(claim(null,c),/permission denied/);await no(q(owner,'select * from private.pet_codes'),/permission denied/);
  const edit=w=>q(w,`update pets set guardians='{"엄마"}' where id=$1 returning id`,[p.id]).then(r=>r.length);
  assert.equal(await edit(visitor2),0);assert.equal(await claim(visitor2,'AAAAAAAAAA'),null);assert.equal(await claim(visitor2,` ${c.slice(0,5).toLowerCase()}-${c.slice(5)} `),p.id);
  assert.deepEqual(await mine(visitor2),[p.id]);assert.equal(await edit(visitor2),1);assert.equal(await edit(visitor),1);assert.equal(await code(visitor2),c);assert.equal(await edit(other),0);
  assert.equal(await claim(visitor,c),p.id);assert.deepEqual(await mine(visitor),[p.id]);assert((await mine(other)).every(x=>x!==p.id));
  await place(visitor2,p.id,'bowl');assert.equal((await q(other,'select pet_state($1) s',[p.id]))[0].s.items[0].guarded,true);
  const n=await code(visitor,true);assert.notEqual(n,c);assert.equal(await edit(visitor2),0);assert.equal(await claim(visitor2,c),null);assert.equal(await claim(visitor2,n),p.id);
  assert.equal((await q(visitor2,'delete from pets where id=$1 returning id',[p.id])).length,1);assert.equal(await claim(visitor2,n),null)});
test('보호자 번호: 열 번 틀리면 한 시간 막는다',async()=>{const g=await db.user('00000000-0000-4000-8000-000000000077',{anon:true}),t=()=>q(g,`select claim_pet('ZZZZZZZZZZ') p`).then(r=>r[0].p);for(let i=0;i<10;i++)assert.equal(await t(),null);await no(t(),/too_many/)});
test('액자: 남의 사진을 걸 수 없고, 번호로 이어진 보호자는 액자 사진을 지울 수 있다',async()=>{
  const f=w=>`${w.id}/22222222-2222-4222-8222-222222222222.jpg`,p=await add(visitor,'사진'),up=w=>q(w,`insert into storage.objects(bucket_id,name) values('photos',$1)`,[f(w)]),hang=(w,n)=>q(w,'update pets set photo=$2 where id=$1 returning id',[p.id,n]),rm=(w,n)=>q(w,'delete from storage.objects where name=$1 returning id',[n]).then(r=>r.length);
  await up(visitor);await up(owner);await no(hang(visitor,f(owner)),/denied/);assert.equal((await hang(visitor,f(visitor))).length,1);assert.equal(await rm(visitor2,f(visitor)),0);
  const c=(await q(visitor,'select pet_code($1) c',[p.id]))[0].c;await q(visitor2,'select claim_pet($1)',[c]);assert.equal(await rm(visitor2,f(owner)),0);assert.equal(await rm(visitor2,f(visitor)),1)});
test('사진 정리: 보호자는 자기 빈소에 걸린 남의 물품 사진도 지울 수 있고, 다른 빈소 것은 못 지운다',async()=>{
  const f=(w,k)=>`${w.id}/3333333${k}-3333-4333-8333-333333333333.jpg`,p=await add(visitor,'정리'),o=await add(other,'다른'),up=(w,k)=>q(w,`insert into storage.objects(bucket_id,name) values('photos',$1)`,[f(w,k)]),rm=(w,n)=>q(w,'delete from storage.objects where name=$1 returning id',[n]).then(r=>r.length);
  for(const [k,pt] of[[1,p],[2,o]]){await up(visitor2,k);await q(visitor2,`insert into items(id,name,cat,shape,color,photo,pet_id,maker) values($1,'우비','x','y','z',$2,$3,$4)`,['c'+k,f(visitor2,k),pt.id,visitor2.id])}
  await up(visitor2,3);assert.equal(await rm(visitor,f(visitor2,3)),0);assert.equal(await rm(visitor,f(visitor2,2)),0);assert.equal(await rm(visitor,f(visitor2,1)),1)});
test('접속자 통계: 기기마다 하루 한 번만 세고, 관리자만 본다',async()=>{
  const go=(w,v='kakao')=>q(w,'select visit($1)',[v]),st=w=>q(w,'select visit_stats(7) s').then(r=>r[0].s);
  await go(visitor);await go(visitor,'instagram');await go(visitor2,'<b>');await go(admin);await no(go(null),/permission denied/);
  await db.query(`insert into private.visits(day,user_id,via) select day-1,user_id,via from private.visits where user_id=$1`,[visitor.id]);
  const s=await st(admin),t=s.days.at(-1);assert.equal(s.days.length,7);assert.deepEqual([t.people,t.fresh,s.days.at(-2).people,s.total],[2,1,1,2]);assert.deepEqual(s.via,{kakao:2,direct:1});assert.equal(s.hours.length,24);assert.equal(s.hours.reduce((a,b)=>a+b),3);
  await no(st(visitor),/denied/);await no(st(null),/permission denied/);await no(q(admin,'select * from private.visits'),/permission denied/)});
test('작은 액자: 보호자와 관리자만 자기가 올린 사진을 8장까지 걸고 뺀다',async()=>{
  const f=(w,k)=>`${w.id}/4444444${k}-4444-4444-8444-444444444444.jpg`,p=await add(visitor,'액자'),hang=(w,n)=>q(w,'select add_frame($1,$2) f',[p.id,n]).then(r=>r[0].f),off=(w,n)=>q(w,'select drop_frame($1,$2) f',[p.id,n]).then(r=>r[0].f),rm=(w,n)=>q(w,'delete from storage.objects where name=$1 returning id',[n]).then(r=>r.length);
  await no(hang(other,f(other,0)),/denied/);await no(hang(null,f(visitor,0)),/permission denied/);await no(hang(visitor,f(other,0)),/denied/);await no(hang(visitor,visitor.id+'/x.jpg'),/denied/);await no(hang(visitor,null),/denied/);
  await no(q(visitor,`update pets set frames='{a}' where id=$1`,[p.id]),/permission denied/);
  for(let i=0;i<7;i++)await hang(visitor,f(visitor,i));assert.equal((await hang(visitor,f(visitor,0))).length,7);assert.equal((await hang(admin,f(admin,7))).length,8);await no(hang(visitor,f(visitor,8)),/frames_full/);
  await q(admin,`insert into storage.objects(bucket_id,name) values('photos',$1)`,[f(admin,7)]);assert.equal(await rm(other,f(admin,7)),0);assert.equal(await rm(visitor,f(admin,7)),1);
  await no(off(other,f(visitor,0)),/denied/);assert.equal((await off(visitor,f(admin,7))).length,7);assert.equal((await q(null,'select frames from pets where id=$1',[p.id]))[0].frames.length,7)});
