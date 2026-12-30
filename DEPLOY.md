# 배포: 개발 서버와 실제 서버

코드는 하나이고, 가지(branch)와 데이터베이스가 두 벌입니다.

| | 개발 서버 | 실제 서버 |
|---|---|---|
| 들어올 수 있는 사람 | 관리자만 | 누구나 |
| Git 가지 | `develop` | `main` |
| Vercel 환경 | Preview | Production |
| Supabase 프로젝트 | 개발용 | 실제용 |
| `VITE_STAGE` | `dev` | `prod` |

개발 서버는 세 겹으로 막습니다.

1. **Vercel 로그인:** 내 Vercel 계정이 아니면 페이지가 열리지 않습니다.
2. **관리자 로그인:** 페이지가 열려도 관리자 계정이 아니면 입구에서 멈춥니다.
3. **데이터베이스 잠금(`supabase/dev-lock.sql`):** 화면을 우회해 직접 요청해도 관리자가 아니면 거절합니다.

예외로, 올린 사진은 추측하기 어려운 긴 주소를 그대로 아는 사람에게는 열립니다. 개발 서버에는 공개되면 곤란한 사진을 올리지 마세요.

## 지금까지 된 것

- Supabase `memorial-dev`(dysnqynzcakpgvfftsgl)와 `memorial-prod`(esgmgolvpibgajvwplwb)를 서울 리전에 만들고, 마이그레이션 7개를 모두 적용했습니다.
- `memorial-dev`에는 `dev-lock.sql`의 잠금까지 걸었습니다.
- 두 프로젝트 아이디를 `deploy.json`에 적었습니다. 아래 1단계는 처음부터 다시 만들 때만 필요합니다.

## 1. Supabase 프로젝트 두 개

https://supabase.com 에서 `memorial-dev`와 `memorial-prod`를 만들고, 두 프로젝트의 아이디(주소에 있는 영문 소문자 20자)를 `deploy.json`에 적습니다.

```
npm install
npx supabase@3 login
npm run db:dev
npm run db:prod
```

`db:prod`는 적용될 내용을 먼저 보여 주고, "실제 서버"라고 입력해야 진행합니다.

### Authentication 설정

| | 개발용 | 실제용 |
|---|---|---|
| Anonymous sign-ins | 끔 | **켬** (방문자가 로그인 없이 헌화하고 등록) |
| Allow new users to sign up | 내 계정을 만든 뒤 끔 | 켬 |
| Site URL, Redirect URLs | 개발 주소, `http://localhost:5173` | 실제 주소만 |

주소는 2단계에서 정해지므로 배포한 뒤에 채우세요.

## 2. GitHub와 Vercel

1. 저장소는 https://github.com/PengdolGames/Huinnabi (공개)입니다. `main`과 `develop` 두 가지를 씁니다.
   Vercel 무료 요금제에서는 조직의 **비공개** 저장소를 배포하지 못하고, Vercel 계정 주인이 작성한 커밋만 배포됩니다.
2. Vercel에서 이 저장소를 `huinnabi`라는 이름으로 가져옵니다(Import). Vite로 자동 인식됩니다. 첫 배포는 환경 변수가 없어서 멈추는데 정상입니다.
3. **Settings > Environment Variables**에 같은 이름을 환경별로 따로 넣습니다.

   | 이름 | Preview | Production |
   |---|---|---|
   | `VITE_STAGE` | `dev` | `prod` |
   | `VITE_SUPABASE_URL` | 개발용 주소 | 실제용 주소 |
   | `VITE_SUPABASE_ANON_KEY` | 개발용 anon 키 | 실제용 anon 키 |

   실제용에는 두 가지를 더 넣습니다.
   - `VITE_ADMIN_DOOR`: 관리자 로그인 화면을 여는 비밀 주소의 SHA-256. 주소는 `실제주소/#비밀말`이고, 비밀말은 길고 무작위여야 합니다. 저장소에는 비밀말도 해시도 적지 않습니다. `node -e "console.log(require('crypto').createHash('sha256').update('비밀말').digest('hex'))"`
   - `VITE_KAKAO_JS_KEY`(선택): 카카오톡 공유에 쓰는 JavaScript 키. Kakao Developers에서 **앱 > 플랫폼 키 > JavaScript 키 > JavaScript SDK 도메인**과 **앱 > 제품 링크 관리 > 웹 도메인**에 실제 주소를 등록해야 합니다. 비워 두면 휴대폰의 공유 창을 씁니다.
   - `VITE_CONTACT`: 개인정보 안내에 보일 문의 이메일. 비워 두면 문의 항목이 나오지 않습니다.

   값이 빠지거나 두 환경의 `VITE_STAGE`가 뒤바뀌면 배포가 멈춥니다.
4. **Settings > Deployment Protection**에서 Vercel Authentication이 **Standard Protection**인지 확인합니다. 개발 서버는 잠기고 실제 서버는 공개됩니다.
5. 두 가지를 다시 배포합니다. 개발 주소는 `develop` 배포 화면의 Domains에 `…-git-develop-….vercel.app` 모양으로 나옵니다.
6. 1단계의 Site URL과 Redirect URLs에 두 주소를 각각 넣습니다.

## 3. 관리자 지정과 개발 서버 잠금

1. 두 서버에 각각 접속해 내 이메일로 로그인합니다. 개발 서버에는 "관리자가 아닙니다"라고 나오는데 정상입니다.
2. 두 프로젝트의 **SQL Editor**에서 각각 실행합니다.
   ```sql
   insert into public.admins select id from auth.users where email = '내 이메일';
   ```
3. **개발용 프로젝트에서만** `supabase/dev-lock.sql`을 붙여 넣고 실행합니다. 다른 사람의 빈소가 있는 곳에서는 스스로 멈춥니다.
4. 시크릿 창으로 개발 주소를 열어 Vercel 로그인 화면이 나오는지 확인합니다.

## 평소에 고치는 순서

1. `develop`에서 고치고 push하면 개발 서버에 반영됩니다.
2. 데이터베이스가 바뀌면 `supabase/migrations/`에 새 파일을 **추가**하고 `npm run db:dev`를 실행합니다. 이미 적용한 파일은 고치지 않습니다. 새 표를 만들었으면 `dev-lock.sql`을 다시 실행합니다.
3. 개발 서버에서 확인합니다.
4. `npm run db:prod`를 먼저 실행하고, `develop`을 `main`에 합치면 실제 서버에 반영됩니다.
5. 문제가 생기면 Vercel의 Deployments에서 이전 배포를 골라 **Instant Rollback**으로 되돌립니다. 데이터베이스는 함께 되돌아가지 않습니다.

## 사람들에게 열기 전에

- **메일 발송(선택):** 메일은 관리자 로그인에만 씁니다. Supabase 기본 메일은 한 시간에 2통, 팀원에게만 갑니다. 무료 요금제는 SMTP를 연결해야 메일 문구도 바꿀 수 있습니다.
  1. **Authentication > Emails > SMTP Settings**에서 SMTP를 연결합니다. 비밀번호는 저장소나 채팅에 적지 않습니다.
  2. **Emails > Templates**의 **Confirm sign up**과 **Magic link** 두 가지를 모두 아래 내용으로 바꿉니다.
     ```html
     <h2>흰나비 사진관</h2><p>로그인 코드: <strong style="font-size:24px">{{ .Token }}</strong></p><p>사진관 화면에 이 숫자를 넣어 주세요. 요청하지 않았다면 이 메일을 지우셔도 됩니다.</p>
     ```
- **개인정보 안내(필수):** 화면에 들어 있습니다. 저장하는 것이나 맡기는 회사가 바뀌면 index.html의 안내도 고칩니다. `VITE_CONTACT`에 문의처를 꼭 넣으세요.
- **받는 정보:** 사진과 이름을 받습니다.
- **무료 요금제:** 일주일 동안 활동이 적으면 프로젝트가 멈춥니다. 실제용은 유료 요금제를 권합니다.
- **봇 차단과 신고:** 아직 없습니다. README의 "공개 전에 할 일"을 보세요.
