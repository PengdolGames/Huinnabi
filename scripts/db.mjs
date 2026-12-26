// 데이터베이스에 아직 적용하지 않은 마이그레이션을 올린다: npm run db:dev, npm run db:prod
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
const to = process.argv[2], ids = JSON.parse(readFileSync(new URL('../deploy.json', import.meta.url), 'utf8')), ok = s => /^[a-z]{20}$/.test(s || '');
const stop = m => { console.error(m); process.exit(1); };
if (to !== 'dev' && to !== 'prod') stop('dev 또는 prod를 적어 주세요.');
if (!ok(ids[to])) stop(`deploy.json의 "${to}"에 Supabase 프로젝트 아이디를 넣어 주세요.`);
if (ids.dev === ids.prod) stop('deploy.json의 dev와 prod가 같습니다. 서로 다른 프로젝트여야 합니다.');
const push = (...a) => { const r = spawnSync('npx', ['--yes', 'supabase@3', 'db', 'push', `--remote=${ids[to]}`, ...a], {stdio: 'inherit', shell: process.platform === 'win32'}); if (r.status) process.exit(r.status); };
if (to === 'prod') {
  console.log('실제 서버에 적용될 변경입니다.\n'); push('--dry-run');
  const rl = createInterface({input: process.stdin, output: process.stdout}), a = await rl.question('\n실제 서버에 적용하려면 "실제 서버"라고 입력하세요: '); rl.close();
  if (a.trim() !== '실제 서버') stop('그만두었습니다. 바뀐 것은 없습니다.');
}
push();
