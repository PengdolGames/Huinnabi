# 흰나비 추모관

떠난 동물을 함께 추모하는 곳.

Three.js 화면 + Supabase(로그인, Postgres, 사진, 실시간). 직접 운영할 서버 프로그램은 없습니다.

## 바로 써 보기

Node.js 20.19 이상이 필요합니다.

```
npm install
npm run demo
```

http://localhost:5199 를 여세요. Supabase 계정 없이 실제 Postgres 권한 그대로 돌아갑니다. 아무 이메일이나 넣고 코드 `123456`으로 로그인되며, `admin@`으로 시작하면 관리자입니다. 끄면 데이터는 사라집니다. 보호자와 방문자를 동시에 보려면 일반 창과 시크릿 창을 쓰세요. 이때 서로의 캐릭터는 보이지 않습니다.

## Supabase 연결

1. https://supabase.com 에서 프로젝트를 만듭니다.
2. **SQL Editor**에 `supabase/migrations/` 안의 SQL 파일을 **이름 순서대로** 하나씩 붙여 넣고 실행합니다.
3. **Authentication** 설정에서 **익명 로그인(Anonymous sign-ins)** 을 켭니다. 방문자가 로그인 없이 헌화하는 데 필요합니다.
4. **Authentication > URL Configuration**의 Site URL과 Redirect URLs에 배포 주소와 `http://localhost:5173`을 넣습니다.
5. `.env.example`을 `.env.local`로 복사하고 프로젝트 URL과 anon(publishable) 키를 채웁니다.
6. `npm run dev`

### 관리자 지정

페이지에서 이메일로 한 번 로그인한 뒤 SQL Editor에서 실행합니다.

```sql
insert into public.admins select id from auth.users where email = '내 이메일';
```

### 카카오 로그인 (선택)

카카오 개발자 콘솔에서 앱을 만들고, Supabase의 Kakao provider에 키를 넣은 뒤 `VITE_KAKAO_LOGIN=true`로 바꿉니다.

## 배포

관리자만 들어오는 개발 서버와 모두에게 열린 실제 서버를 나눕니다. 순서는 [DEPLOY.md](DEPLOY.md)에 있습니다. `npm run demo:dev`로 개발 서버의 입구를 미리 볼 수 있습니다.

## 누가 무엇을 할 수 있나

권한은 화면이 아니라 데이터베이스가 검사합니다. 규칙은 모두 마이그레이션 SQL에 있고 `npm test`로 확인합니다.

| 동작 | 방문자 | 로그인한 사람 | 보호자 | 관리자 |
|---|---|---|---|---|
| 구경, 헌화, 촛불, 쪽지, 물품 올리기 | O | O | O | O |
| 반려동물 등록 | | O | O | O |
| 사진과 장소 바꾸기, 등록 지우기 | | | O | O |
| 빈소를 원하는 층과 번호로 옮기기 | | | | O |
| 쪽지 떼기 | 자기 것 | 자기 것 | O | O |
| 상이 꽉 찼을 때 방문자가 올린 것과 바꾸기 | O | O | O | O |
| 상이 꽉 찼을 때 보호자가 올린 것과 바꾸기 | | | O | O |
| 동물 종류와 색 바꾸기 | | | O | O |
| 낮과 밤 바꾸기 | | | | O |
| 좋아하던 것 직접 입력 (사진과 이름) | | O | O | O |
| 물품과 동물 추가, 고치기, 신청 처리 | | | | O |

실내 빈소는 10층까지 한 층에 12곳(모두 120곳)이고, 아래층부터 찹니다. 야외 빈소는 50곳에서 시작해 다 차면 10곳씩 늘어납니다.

한 빈소에는 50명까지 들어갑니다. 이 정원은 접속자 화면에서 세는 것이라 데이터베이스가 강제하지는 않습니다.

호실 배정과 8개 제한도 서버가 한 번에 한 건씩 처리하므로, 동시에 눌러도 겹치거나 넘치지 않습니다. 쪽지는 1분에 5장, 신청은 하루 10건, 등록은 한 사람당 20마리까지입니다.

## 공개 전에 할 일

- **메일 발송:** Supabase 기본 메일은 시험용이라 발송량이 매우 적습니다. Resend 같은 SMTP를 연결하세요.
- **봇 차단:** 익명 로그인은 새로 만들 수 있으므로 도배 제한을 우회할 수 있습니다. Authentication의 CAPTCHA(Turnstile)를 켜려면 로그인 코드에 토큰을 넘기는 작업이 필요합니다.
- **신고와 공개 범위:** 아직 없습니다. 지금은 등록한 빈소가 모두에게 공개됩니다.
- **개인정보 처리방침:** 이메일과 사진을 받으므로 필요합니다.

## 파일

- `src/main.js` 3D 화면과 조작
- `src/backend.js` Supabase 호출
- `supabase/migrations/` 테이블, 권한, 서버 함수
- `supabase/dev-lock.sql` 개발 서버를 관리자 전용으로 잠그기
- `scripts/db.mjs` 서버별로 마이그레이션 올리기
- `tests/` 권한 테스트와 체험 서버
