// Supabase 연결. 권한은 여기서 막는 것이 아니라 supabase/migrations의 SQL이 막는다.
import {createClient} from '@supabase/supabase-js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const DEV_STAGE = import.meta.env.VITE_STAGE === 'dev';   // 개발 서버: 관리자만 들어온다
const KAKAO = import.meta.env.VITE_KAKAO_LOGIN === 'true';
const CODES = ['table_full', 'guarded', 'too_many', 'login_required', 'bad_item', 'not_found', 'floor_full', 'taken', 'frames_full', 'denied'];
const PHOTO = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;

const fail = e => {
  const m = e?.message || '';
  if (e?.code === 'over_email_send_rate_limit' || e?.code === 'over_request_rate_limit') throw {code: /after \d+ second/.test(m) ? 'wait' : 'mail_limit', wait: +(m.match(/after (\d+) second/) || [])[1] || 0, message: m};
  throw {code: CODES.find(c => m.includes(c)) || (e?.code === '42501' || /row-level security|permission denied/.test(m) ? 'denied' : 'unknown'), message: m};
};
const run = async q => { const {data, error} = await q; if (error) fail(error); return data; };
// RLS에 막힌 수정과 삭제는 오류 없이 0줄이 되므로, 바뀐 줄이 있는지 확인한다
const touch = async q => { if (!(await run(q.select('id'))).length) throw {code: 'denied'}; };
const time = s => Date.parse(s) || 0;

const toPet = r => ({id: r.id, by: r.owner, no: r.room_no, name: r.name, kind: r.kind, color: r.color, from: r.met_on || '', to: r.left_on || '', line: r.line, guards: r.guardians || [], place: r.place, photo: r.photo, frames: r.frames || [], at: time(r.created_at)});
const toItem = r => ({id: r.id, name: r.name, cat: r.cat, shape: r.shape, color: r.color, emoji: r.emoji || '', photo: r.photo, pet: r.pet_id || '', off: r.off, by: r.maker, at: time(r.created_at)});
const toReq = r => ({id: r.id, name: r.name, cat: r.cat, note: r.note, pet: r.pet_id || '', petName: r.pet_name, by: r.requester, status: r.status, at: time(r.created_at)});
const toLetter = r => ({id: r.id, by: r.author, nick: r.nick, text: r.text, color: r.color, at: time(r.created_at)});

export async function connect() {
  if (!URL_ || !KEY) return null;                       // 설정 전: 이 기기에만 저장하는 연습 모드
  const sb = createClient(URL_, KEY);
  let {data: {session}} = await sb.auth.getSession();
  if (!session && !DEV_STAGE) ({data: {session}} = await sb.auth.signInAnonymously().catch(() => ({data: {session: null}})));
  const user = session?.user || null, uid = user?.id || null, member = !!user && !user.is_anonymous;
  // 다른 탭에서 로그인하거나 로그아웃하면 새로 읽는다
  sb.auth.onAuthStateChange((_, s) => { if (s && s.user.id !== uid) setTimeout(() => location.reload()); });
  // 이 기기가 보호자인 빈소. 등록했거나 보호자 번호를 넣은 곳이다
  const mine = new Set(user && !DEV_STAGE || member ? await run(sb.rpc('my_pets')).catch(() => []) : []);
  const editor = member ? await run(sb.rpc('is_admin')).catch(() => false) : false;

  // 접속자 수: 한 기기를 하루에 한 번만 센다. 자동으로 도는 브라우저와 관리자는 빼고, 실패해도 추모에는 지장이 없다
  if (user && !editor && !DEV_STAGE && !navigator.webdriver && !/headless|bot\b|crawl|spider|preview/i.test(navigator.userAgent)) {
    const ua = navigator.userAgent; let ref = ''; try { ref = new URL(document.referrer).hostname; } catch { /* 바로 들어옴 */ }
    const via = /instagram/i.test(ua + ref) ? 'instagram' : /kakao/i.test(ua + ref) ? 'kakao' : /(^|\.)(google|naver|daum|bing)\./.test(ref) ? 'search' : ref && ref !== location.hostname ? 'link' : 'direct';
    run(sb.rpc('visit', {p_via: via})).catch(() => {});
  }
  const lists = {
    pets: async () => {                                  // 한 번에 1000줄까지만 오므로 나눠 읽는다
      const all = [];
      for (let i = 0; ; i += 1000) { const d = await run(sb.from('pets').select('*').order('created_at').order('id').range(i, i + 999)); all.push(...d.map(toPet)); if (d.length < 1000) return all; }
    },
    items: async () => (await run(sb.from('items').select('*').eq('custom', false).order('created_at', {ascending: false}).limit(500))).map(toItem),
    animals: async () => (await run(sb.from('animals').select('*').order('created_at', {ascending: false}).limit(300))).map(r => ({id: r.id, name: r.name, base: r.base, size: Number(r.size), emoji: r.emoji || '', at: time(r.created_at)})),
    settings: async () => Number((await run(sb.from('settings').select('*').eq('id', 'time')))[0]?.value) || 0,
    requests: async () => uid ? (await run(sb.from('requests').select('*').order('created_at', {ascending: false}).limit(300))).map(toReq) : [],
  };
  const on = {}, timers = {};
  const refresh = name => { clearTimeout(timers[name]); timers[name] = setTimeout(() => lists[name]().then(on[name]).catch(() => {}), 250); };

  const upload = async canvas => {
    const file = `${uid}/${crypto.randomUUID()}.jpg`, body = await new Promise(r => canvas.toBlob(r, 'image/jpeg', .86));
    await run(sb.storage.from('photos').upload(file, body, {contentType: 'image/jpeg', cacheControl: '31536000'}));
    return file;
  };
  const unlinkPhoto = f => { if (f) sb.storage.from('photos').remove([f]).catch(() => {}); };
  const dropPhoto = async p => { if (p.photo) await sb.storage.from('photos').remove([p.photo]).catch(() => {}); };
  const itemRow = v => ({name: v.name, cat: v.cat, shape: v.shape, color: v.color, emoji: v.emoji || null, photo: v.photo || null, pet_id: v.pet || null, off: !!v.off});

  return {
    uid, member, editor, mine, email: user?.email || '', kakao: KAKAO,
    photoUrl: f => PHOTO.test(f || '') ? sb.storage.from('photos').getPublicUrl(f).data.publicUrl : null,

    async loginEmail(email) { await run(sb.auth.signInWithOtp({email, options: {emailRedirectTo: location.origin + location.pathname}})); },
    // 메일의 숫자 코드로 로그인한다. 코드 대신 메일 속 링크 주소를 붙여 넣어도 된다. 끝나면 위의 onAuthStateChange가 새로 읽는다
    async loginCode(email, text) {
      const t = text.trim(), token_hash = t.match(/[?&]token(?:_hash)?=([\w-]+)/)?.[1], token = t.replace(/[\s-]/g, '');
      if (!token_hash && !/^\d{6,10}$/.test(token)) throw {code: 'bad_code'};
      await run(sb.auth.verifyOtp(token_hash ? {token_hash, type: 'email'} : {email, token, type: 'email'}));
    },
    async loginKakao() { await run(sb.auth.signInWithOAuth({provider: 'kakao', options: {redirectTo: location.origin + location.pathname}})); },
    async logout() { await sb.auth.signOut(); location.reload(); },

    // 목록을 읽고, 누군가 바꾸면 다시 읽는다
    async watch(name, cb) {
      on[name] = cb; cb(await lists[name]());
      sb.channel('db-' + name).on('postgres_changes', {event: '*', schema: 'public', table: name}, () => refresh(name)).subscribe();
    },
    refresh,

    async addPet(id, p, canvas) {
      if (!uid) throw {code: 'login_required'};
      let photo = null, lost = false;
      if (canvas) try { photo = await upload(canvas); } catch { lost = true; }
      try {
        const [r] = await run(sb.from('pets').insert({id, name: p.name, kind: p.kind, color: p.color, met_on: p.from || null, left_on: p.to || null, line: p.line, guardians: p.guards || [], place: p.place, photo}).select('*'));
        mine.add(r.id); refresh('pets'); return {pet: toPet(r), lost};
      } catch (e) { unlinkPhoto(photo); throw e; }
    },
    // 다른 기기에서 올린 액자 사진은 빈소에 걸려 있는 동안만 지울 수 있어서, 사진을 먼저 지운다
    async removePet(p) {
      const l = await run(sb.from('items').select('*').eq('custom', true).eq('pet_id', p.id)).catch(() => []);
      for (const i of l) await dropPhoto(i);
      for (const photo of p.frames || []) await dropPhoto({photo});
      await dropPhoto(p); await touch(sb.from('pets').delete().eq('id', p.id)); refresh('pets');
    },
    stats: n => run(sb.rpc('visit_stats', {p_days: n})),
    petCode: (id, renew = false) => run(sb.rpc('pet_code', {p_pet: id, p_new: renew})),
    async claim(code) { const id = await run(sb.rpc('claim_pet', {p_code: code})); if (!id) throw {code: 'bad_key'}; mine.add(id); refresh('pets'); return id; },
    async move(id, place, no) { const n = await run(sb.rpc('move_pet', {p_pet: id, p_place: place, p_no: no ?? null})); refresh('pets'); return n; },
    async setKind(id, kind, color) { await touch(sb.from('pets').update({kind, color}).eq('id', id)); refresh('pets'); },
    async setGuards(id, guardians) { await touch(sb.from('pets').update({guardians}).eq('id', id)); refresh('pets'); },
    async setPhoto(p, canvas) {
      const photo = await upload(canvas); await dropPhoto(p);
      try { await touch(sb.from('pets').update({photo}).eq('id', p.id)); } catch (e) { unlinkPhoto(photo); throw e; }
      refresh('pets'); return photo;
    },

    // 작은 액자: 권한은 걸려 있는 동안만 있으므로 파일을 먼저 지우고 뺀다
    async addFrame(p, canvas) {
      const photo = await upload(canvas).catch(() => { throw {code: 'photo'}; });
      try { const l = await run(sb.rpc('add_frame', {p_pet: p.id, p_photo: photo})); refresh('pets'); return l; }
      catch (e) { unlinkPhoto(photo); throw e; }
    },
    async dropFrame(p, photo) { await dropPhoto({photo}); const l = await run(sb.rpc('drop_frame', {p_pet: p.id, p_photo: photo})); refresh('pets'); return l; },

    state: pet => run(sb.rpc('pet_state', {p_pet: pet})),
    tribute: (pet, kind) => run(sb.rpc('add_tribute', {p_pet: pet, p_kind: kind})),
    candle: (pet, x, z) => run(sb.rpc('add_candle', {p_pet: pet, p_x: x, p_z: z})),
    place: (pet, item, remove = null) => run(sb.rpc('place_item', {p_pet: pet, p_item: item, p_remove: remove})),
    unplace: (pet, item) => run(sb.rpc('unplace_item', {p_pet: pet, p_item: item})),

    letters: async pet => (await run(sb.from('letters').select('*').eq('pet_id', pet).order('created_at', {ascending: false}).limit(200))).map(toLetter),
    async addLetter(pet, l) { await run(sb.from('letters').insert({pet_id: pet, nick: l.nick, text: l.text, color: l.color})); },
    async removeLetter(id) { await touch(sb.from('letters').delete().eq('id', id)); },

    upload,
    async saveItem(id, v) { await run(sb.from('items').upsert({id, ...itemRow(v)})); refresh('items'); },
    async removeItem(id) { await touch(sb.from('items').delete().eq('id', id)); refresh('items'); },
    // 직접 입력한 것: 이 빈소에만 보인다
    things: async pet => (await run(sb.from('items').select('*').eq('custom', true).eq('pet_id', pet).order('created_at', {ascending: false}).limit(200))).map(toItem),
    async addThing(id, pet, name, canvas) {
      const photo = await upload(canvas).catch(() => { throw {code: 'photo'}; });
      try { return toItem((await run(sb.from('items').insert({id, name, cat: '직접 입력', shape: 'bowl', color: 'cream', photo, pet_id: pet, maker: uid}).select('*')))[0]); }
      catch (e) { unlinkPhoto(photo); throw e; }
    },
    async removeThing(i) { await dropPhoto(i); await touch(sb.from('items').delete().eq('id', i.id)); },
    async setTime(v) { await run(sb.from('settings').upsert({id: 'time', value: v})); refresh('settings'); },
    async saveAnimal(id, v) { await run(sb.from('animals').upsert({id, name: v.name, base: v.base, size: v.size, emoji: v.emoji || null})); refresh('animals'); },
    async removeAnimal(id) { await touch(sb.from('animals').delete().eq('id', id)); refresh('animals'); },
    async request(v) { await run(sb.from('requests').insert({name: v.name, cat: v.cat, note: v.note, pet_id: v.pet || null, pet_name: v.petName})); refresh('requests'); },
    async answer(id, status) { await touch(sb.from('requests').update({status}).eq('id', id)); refresh('requests'); },

    room: makeRoom(sb),
  };
}

/* 같은 곳에 있는 사람: 위치는 방송으로 보내고 저장하지 않는다. 받은 값은 화면 표시에만 쓴다 */
function makeRoom(sb) {
  const me = crypto.randomUUID(), peers = new Map(); let ch = null, spot = null, last = null, joined = false, notify = () => {}, changed = () => {};
  const send = (event, payload) => { if (joined) ch.send({type: 'broadcast', event, payload}); };
  const go = to => {
    if (ch) sb.removeChannel(ch);
    spot = to; joined = false; peers.clear(); notify();
    const c = ch = sb.channel('spot-' + to, {config: {broadcast: {self: false}, presence: {key: me}}});
    c.on('broadcast', {event: 'move'}, ({payload: p}) => { if (c !== ch || !p || typeof p.id !== 'string' || p.id === me || peers.size > 150 && !peers.has(p.id)) return; peers.set(p.id, {peer: p.id, kind: 'viewer', presence: p}); notify(); })
      .on('broadcast', {event: 'changed'}, () => { if (c === ch) changed(); })
      .on('presence', {event: 'join'}, () => { if (c === ch && last) send('move', last); })   // 새로 온 사람에게 내 위치를 알린다
      .on('presence', {event: 'leave'}, ({key}) => { if (c === ch && peers.delete(key)) notify(); })
      .subscribe(async s => { if (c !== ch || s !== 'SUBSCRIBED') return; joined = true; await c.track({}); if (last) send('move', last); });
  };
  return {
    async presence(o) { last = {...o, id: me}; if (o.pet !== spot) go(o.pet); else send('move', last); },
    peers: () => [...peers.values()],
    onPeers(f) { notify = f; },
    onChanged(f) { let t = 0; changed = () => { clearTimeout(t); t = setTimeout(f, 400); }; },   // 누가 꽃이나 쪽지를 남겼다는 알림
    tell() { send('changed', {}); },
  };
}
