// 체험용(npm run demo): 메일 없이 바로 로그인된다. supabase-js가 쓰는 만큼만 흉내 내고, 질의는 tests/server.mjs의 실제 Postgres로 보낸다
const who=()=>JSON.parse(localStorage.getItem('fake.who')||'null');
const post=async(op)=>{const r=await fetch('/__pg',{method:'POST',body:JSON.stringify({who:who(),...op})});return r.json()};
class Q{constructor(t){this.o={t,act:'select',eq:[],order:[]}}
 select(){this.o.ret=true;return this}insert(v){this.o.act='insert';this.o.v=v;return this}upsert(v){this.o.act='upsert';this.o.v=v;return this}update(v){this.o.act='update';this.o.v=v;return this}delete(){this.o.act='delete';return this}
 eq(k,v){this.o.eq.push([k,v]);return this}order(k,o={}){this.o.order.push([k,o.ascending!==false]);return this}limit(n){this.o.limit=n;return this}range(a,b){this.o.offset=a;this.o.limit=b-a+1;return this}
 then(a,b){return post(this.o).then(a,b)}}
export const createClient=()=>({
 auth:{getSession:async()=>({data:{session:who()&&{user:{id:who().id,is_anonymous:!!who().anon,email:who().email}}}}),
  signInAnonymously:async()=>{const w={id:crypto.randomUUID(),anon:true};localStorage.setItem('fake.who',JSON.stringify(w));await post({act:'user'});return{data:{session:{user:{id:w.id,is_anonymous:true}}}}},
  onAuthStateChange(){},signInWithOtp:async({email})=>{const d=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email))),h=[...d].map(x=>x.toString(16).padStart(2,'0')).join('');sessionStorage.setItem('fake.otp',JSON.stringify({id:`${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-8${h.slice(17,20)}-${h.slice(20,32)}`,email}));return{data:{},error:email.startsWith('limit@')?{code:'over_email_send_rate_limit',message:'email rate limit exceeded'}:email.startsWith('wait@')?{code:'over_email_send_rate_limit',message:'For security purposes, you can only request this after 41 seconds.'}:null}},verifyOtp:async({token,token_hash})=>{const w=sessionStorage.getItem('fake.otp');if(!w||token!=='123456'&&token_hash!=='abc123')return{data:null,error:{code:'otp_expired',message:'Token has expired or is invalid'}};localStorage.setItem('fake.who',w);await post({act:'user',admin:JSON.parse(w).email.startsWith('admin@')});setTimeout(()=>location.reload(),600);return{data:{},error:null}},signOut:async()=>localStorage.removeItem('fake.who')},
 from:t=>new Q(t),rpc:(f,a={})=>post({act:'rpc',f,a}),
 storage:{from:()=>({upload:async(name,body)=>post({act:'upload',name,body:await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(body)})}),remove:async([name])=>post({act:'unlink',name}),getPublicUrl:n=>({data:{publicUrl:location.origin+'/__photo/'+n}})})},
 channel(name){const bc=new BroadcastChannel(name),h=[];bc.onmessage=e=>h.filter(x=>x[0]===e.data.event).forEach(x=>x[1](e.data));const c={bc,on(t,f,cb){if(t==='broadcast')h.push([f.event,cb]);return c},subscribe(cb){setTimeout(()=>cb?.('SUBSCRIBED'));return c},track:async()=>{},send(m){bc.postMessage(m)}};return c},
 removeChannel(c){c.bc.close()}});
