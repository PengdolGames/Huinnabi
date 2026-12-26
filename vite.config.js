import {defineConfig, loadEnv} from 'vite';

// VITE_STAGE: dev(개발 서버) 또는 prod(실제 서버). 배포할 때 빠지거나 값이 비면 빌드를 멈춘다.
// 그냥 두면 서버 없이 '이 기기에만 저장'되는 연습 모드로 배포되어 방문자의 기록이 사라지기 때문이다.
export default defineConfig(({command, mode}) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_'), stage = env.VITE_STAGE || '';
  const hosted = !!(process.env.VERCEL || process.env.CF_PAGES || process.env.NETLIFY);
  if (command === 'build' && (hosted || stage)) {
    if (stage !== 'dev' && stage !== 'prod') throw new Error('VITE_STAGE를 dev 또는 prod로 정해 주세요.');
    for (const k of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']) if (!env[k]) throw new Error(`${k} 값이 없습니다.`);
    if (/service_role|^sb_secret_/.test(env.VITE_SUPABASE_ANON_KEY) || role(env.VITE_SUPABASE_ANON_KEY) === 'service_role') throw new Error('VITE_SUPABASE_ANON_KEY에 비밀 키가 들어 있습니다. anon(publishable) 키로 바꾸세요.');
    // Vercel은 배포한 가지를 알려 준다. main은 실제 서버, 나머지는 개발 서버여야 한다
    const v = process.env.VERCEL_ENV;
    if (v && (v === 'production') !== (stage === 'prod')) throw new Error(`Vercel의 ${v} 배포에 VITE_STAGE=${stage}가 들어 있습니다. 환경 변수의 적용 범위를 확인하세요.`);
  }
  return {plugins: [{name: 'noindex', transformIndexHtml: () => stage === 'dev' ? [{tag: 'meta', attrs: {name: 'robots', content: 'noindex,nofollow'}, injectTo: 'head'}] : []}]};
});
function role(k) { try { return JSON.parse(Buffer.from(k.split('.')[1], 'base64url')).role; } catch { return ''; } }
