// 공유 링크의 미리보기(api/p.js)
import test from 'node:test';import assert from 'node:assert/strict';import {page} from '../api/p.js';
const id='11111111-1111-4111-8111-111111111111',env={VITE_SUPABASE_URL:'https://x.supabase.co',VITE_SUPABASE_ANON_KEY:'k'},O='https://h.app',row={name:'초코',met_on:'2014-03-01',left_on:'2026-10-02',place:'in',room_no:14,photo:`${id}/${id}.jpg`,guardians:['엄마','아빠']};
const ok=r=>async()=>({ok:true,json:async()=>r});
test('이름, 날짜, 호실, 사진이 미리보기에 나오고 그 빈소로 보낸다',async()=>{const h=await page(id,O,env,ok([row]));for(const t of['content="[부고] 초코"','2014. 03. 01 ~ 2026. 10. 02 · 보호자 엄마, 아빠 · 흰나비 추모관 실내 202호',`photos/${id}/${id}.jpg`,`location.replace("/#v-${id}")`,'noindex'])assert(h.includes(t),t)});
test('이름에 든 코드는 실행되지 않는다',async()=>{const h=await page(id,O,env,ok([{...row,name:'"><script>',guardians:['</title><img>'],photo:'https://evil/x.jpg'}]));assert(!h.includes('"><script>'));assert(!h.includes('<img>'));assert(!h.includes('evil'));assert(h.includes(O+'/og.jpg'))});
test('없는 빈소, 이상한 주소, 서버 오류에도 첫 화면으로 열린다',async()=>{let n=0;const no=async()=>{n++;throw Error()};for(const h of[await page('"><script>alert(1)</script>',O,env,no),await page(undefined,O,env,no)]){assert(h.includes('location.replace("/")'));assert(!h.includes('alert'))}assert.equal(n,0);
  for(const g of[ok([]),no,async()=>({ok:false})])assert((await page(id,O,env,g)).includes('content="흰나비 추모관"'))});
