// 체험 서버(npm run demo): Supabase 계정 없이 실제 Postgres 권한 그대로 써 본다. 끄면 데이터는 사라진다
import {createServer} from 'vite';import {createHash} from 'node:crypto';import {makeDb} from './db.mjs';
const db=await makeDb(),photos=new Map(),id=s=>'"'+s.replace(/"/g,'')+'"';
const plugin={name:'pg',configureServer(s){s.middlewares.use(async(q,res,next)=>{
 if(q.url.startsWith('/__photo/')){const p=photos.get(q.url.slice(9));res.statusCode=p?200:404;res.setHeader('content-type','image/jpeg');return res.end(p)}
 if(q.url!=='/__pg')return next();let b='';for await(const c of q)b+=c;const o=JSON.parse(b),w=o.who;let out;
 try{if(w)await db.user(w.id);if(o.act==='user'){if(o.admin)await db.query('insert into public.admins values($1) on conflict do nothing',[w.id]);out={data:null}}
 else out={error:null,data:await db.as(w,async tx=>{
  if(o.act==='rpc'){const k=Object.keys(o.a);return(await tx.query(`select public.${id(o.f)}(${k.map((x,i)=>id(x)+' => $'+(i+1)).join(',')}) r`,Object.values(o.a))).rows[0].r}
  if(o.act==='upload'){await tx.query(`insert into storage.objects(bucket_id,name) values('photos',$1)`,[o.name]);photos.set(o.name,Buffer.from(o.body.split(',')[1],'base64'));return{}}
  if(o.act==='unlink'){const r=await tx.query('delete from storage.objects where name=$1 returning id',[o.name]);if(r.rows.length)photos.delete(o.name);return r.rows}
  const p=[],a=v=>'$'+p.push(v),wh=()=>o.eq.length?' where '+o.eq.map(([k,v])=>id(k)+'='+a(v)).join(' and '):'',ret=o.ret?' returning *':'';let sql;
  if(o.act==='select')sql=`select * from public.${id(o.t)}${wh()}${o.order.length?' order by '+o.order.map(([k,u])=>id(k)+(u?'':' desc')).join(','):''}${o.limit?' limit '+o.limit:''}${o.offset?' offset '+o.offset:''}`;
  if(o.act==='insert'||o.act==='upsert'){const k=Object.keys(o.v);sql=`insert into public.${id(o.t)}(${k.map(id)}) values(${k.map(x=>a(o.v[x]))})${o.act==='upsert'?` on conflict(id) do update set ${k.map(x=>id(x)+'=excluded.'+id(x))}`:''}${ret}`}
  if(o.act==='update')sql=`update public.${id(o.t)} set ${Object.keys(o.v).map(k=>id(k)+'='+a(o.v[k]))}${wh()}${ret}`;
  if(o.act==='delete')sql=`delete from public.${id(o.t)}${wh()}${ret}`;
  return(await tx.query(sql,p)).rows})}}catch(e){out={data:null,error:{message:e.message,code:e.code}}}
 res.setHeader('content-type','application/json');res.end(JSON.stringify(out).replace(/T00:00:00\.000Z"/g,'"'))})}};
if(process.argv[2]==='dev'){process.env.VITE_STAGE='dev';await db.exec('create role authenticator;create role service_role');}else process.env.VITE_STAGE='prod';
process.env.VITE_SUPABASE_URL='http://test';process.env.VITE_SUPABASE_ANON_KEY='test';process.env.VITE_ADMIN_DOOR=createHash('sha256').update('demo-admin').digest('hex');
const s=await createServer({root:new URL('..',import.meta.url).pathname,plugins:[plugin],server:{port:5199,strictPort:true},resolve:{alias:{'@supabase/supabase-js':new URL('./fake-supabase.js',import.meta.url).pathname}},logLevel:'error'});
await s.listen();console.log('체험 서버: http://localhost:5199');
