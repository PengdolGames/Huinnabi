// /p/<빈소 아이디>: 카카오톡이나 문자에 붙인 링크의 미리보기를 만들고, 사람이 열면 그 빈소로 보낸다.
// 누구나 볼 수 있는 정보만 공개 키로 읽는다. 없는 빈소이거나 읽지 못하면 추모관 첫 화면으로 보낸다
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, PHOTO = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const day = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? s.replaceAll('-', '. ') : '';
const room = p => p.place === 'in' ? `실내 ${Math.ceil(p.room_no / 12)}${String((p.room_no - 1) % 12 + 1).padStart(2, '0')}호` : `야외 ${p.room_no}번`;

export async function page(id, origin, env, get = fetch) {
  const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_ANON_KEY; let p = null;
  if (ID.test(id || '') && url && key) try {
    const r = await get(`${url}/rest/v1/pets?id=eq.${id}&select=name,met_on,left_on,place,room_no,photo,guardians`, {headers: {apikey: key}, signal: AbortSignal.timeout(4000)});
    if (r.ok) p = (await r.json())[0] || null;
  } catch { /* 미리보기만 기본으로 나간다 */ }
  const span = p && [day(p.met_on), day(p.left_on)].filter(Boolean).join(' ~ ');
  const title = p ? `[부고] ${p.name}` : '흰나비 추모관';
  const text = p ? [span, p.guardians?.length ? `보호자 ${p.guardians.join(', ')}` : '', `흰나비 추모관 ${room(p)}`].filter(Boolean).join(' · ') : '떠난 동물을 함께 추모하는 곳';
  const image = p && PHOTO.test(p.photo || '') ? `${url}/storage/v1/object/public/photos/${p.photo}` : `${origin}/og.jpg`;
  const to = ID.test(id || '') ? `/#v-${id}` : '/';
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="흰나비 추모관"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:image" content="${esc(image)}"><meta property="og:url" content="${esc(origin)}/p/${esc(ID.test(id || '') ? id : '')}"><meta name="description" content="${esc(text)}"><meta name="twitter:card" content="summary_large_image">
<script>location.replace(${JSON.stringify(to)})</script></head><body style="font-family:sans-serif;padding:24px"><p><a href="${esc(to)}">${esc(p ? `${p.name}의 빈소로 가기` : '흰나비 추모관으로 가기')}</a></p></body></html>`;
}

export default async function handler(req, res) {
  const host = process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'huinnabi.vercel.app';
  const id = [req.query.id].flat()[0];
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=60');       // 빈소를 고치거나 지우면 1분 안에 미리보기도 바뀐다
  res.end(await page(id, `https://${host}`, process.env));
}
