# Vercel 배포 가이드

- 작성일: 2026-12-04 (2026-12-05 갱신: AI 환경변수 · V1~V14 · CORS 시연)
- 구성: 저장소 루트의 `vercel.json`. 서비스 2개를 한 프로젝트로 묶는다(Vercel Services · Container Runtime, 둘 다 베타).
- 상태: 설정 파일 작성 완료. 실제 배포 확인 전.

## 1. 구조

| 서비스 | 위치 | 빌드 | 받는 요청 |
|---|---|---|---|
| `web` | `frontend/` | Vite 정적 빌드(`npm run build` → `dist`). 화면 경로는 `index.html`로 보낸다(SPA). | `/api/*`를 뺀 모든 경로 |
| `api` | `backend/` | `backend/Dockerfile`(JDK 21로 빌드 → JRE로 실행) | `/api/*`. 경로를 바꾸지 않고 그대로 받는다(`/api/v1/...`). |

- **같은 도메인:** 웹과 API가 한 도메인을 쓰므로 브라우저의 동일 출처 정책(SOP) 안에서 동작하고 CORS 설정이 필요 없다(`KOKTELO_CORS_ALLOWED_ORIGINS`는 비워 둔다). 교차 출처가 되는 경우(프론트 `npm run dev:cors` 시연, 또는 프론트와 API를 서로 다른 도메인에 나눠 배포할 때)에만 허용 출처를 넣는다 — 서버의 CORS 필터가 프리플라이트(OPTIONS)에 답한다. 갱신 쿠키(`Path=/api/v1/auth`, SameSite=Strict)와 Origin 검사도 그대로 동작한다.
- **인스턴스 축소:** 운영에서는 5분, Preview에서는 30초 동안 요청이 없으면 인스턴스가 꺼진다. 다음 요청은 서버가 다시 뜰 때까지 기다린다(콜드 스타트, PC 기준 약 5초). 로그인은 JWT와 DB 갱신 토큰이라서 인스턴스가 바뀌어도 유지된다(ADR-002).
- **로그:** Vercel 대시보드 → Deployments → Runtime Logs에서 컨테이너의 stdout을 볼 수 있다.

## 2. 환경변수 (Vercel → Project → Settings → Environment Variables)

**Production과 Preview에는 서로 다른 DB를 넣는다.** Preview 배포도 시작할 때 Flyway를 실행하므로, 운영 DB를 넣으면 미리보기 브랜치의 마이그레이션이 운영 DB에 적용된다.

| 변수 | 종류 | Production | Preview | 비고 |
|---|---|---|---|---|
| `SUPABASE_DB_URL` | Secret | 운영 DB | 테스트 DB(별도 Supabase 프로젝트) | `jdbc:postgresql://…:5432/postgres?sslmode=require`(세션 풀러) |
| `SUPABASE_DB_USER` | Secret | 운영 | 테스트 | `postgres.<ref>` |
| `SUPABASE_DB_PASSWORD` | Secret | 운영 | 테스트 | |
| `KOKTELO_JWT_SECRET` | Secret | 운영 전용 값 | 다른 값 | 32바이트 이상. 로컬 `.env`의 값을 다시 쓰지 않는다. |
| `PORT` | Config | `8080` | `8080` | **필수.** Vercel은 기본으로 80 포트에 연결하는데, 컨테이너는 비루트 사용자로 8080을 연다. |
| `DB_POOL_SIZE` | Config | `2` | `2` | 인스턴스마다 풀이 생긴다. 인스턴스 수 × 풀 크기가 Supabase 풀러의 연결 한도를 넘지 않게 한다. |
| `KOKTELO_WEB_ORIGINS` | Config | `https://<운영 도메인>` | 비움 | 커스텀 도메인을 쓸 때만 넣는다. `*.vercel.app` 주소는 아래 자동 허용으로 처리된다. |
| `KOKTELO_WEB_BASE_URL` | Config | `https://<운영 도메인>` | Preview 주소 또는 비움 | 비밀번호 재설정 링크의 주소 |
| `SPRING_MAIL_HOST` · `SPRING_MAIL_PORT` | Config | SMTP 호스트와 포트 | 테스트 SMTP 또는 비움 | STARTTLS를 지원하는 SMTP를 사용한다. |
| `SPRING_MAIL_USERNAME` · `SPRING_MAIL_PASSWORD` | Secret | SMTP 계정 | 테스트 계정 또는 비움 | 저장소에 올리지 않는다. |
| `KOKTELO_MAIL_FROM` | Config | SMTP 발신 주소 | 테스트 발신 주소 또는 비움 | SMTP 계정에서 허용하는 발신 주소를 사용한다. |
| `KOKTELO_REQUIRE_MAIL` | Config | `true` | 테스트 SMTP에 맞춰 설정 | SMTP 환경변수들과 함께 켠다. 발신기 또는 발신 주소가 없으면 시작에 실패한다. |
| `KOKTELO_MASTER_EMAIL` · `KOKTELO_MASTER_PASSWORD` | Secret | 첫 배포에만 | 필요하면 | 계정이 만들어진 뒤 삭제한다. |
| `EXAONE_API_KEY` | Secret | 운영 키 | 테스트 키 또는 비움 | AI 상담 · 문의 답변 · 레시피 도수 · 욕설 검열. 비우면 AI 기능만 꺼진다. |
| `EXAONE_BASE_URL` · `EXAONE_MODEL` | Config | 기본값 | 기본값 | 바꿀 때만 넣는다. |
| `KOKTELO_AI_WORKER_ENABLED` | Config | `true` | `false` 권장 | Preview에서 AI 호출 비용이 나가지 않게 끈다. |
| `KOKTELO_TRUST_FORWARDED_FOR` | Config | `true` | `true` | **필수.** 요청 한도가 사용자 IP를 구분하려면 Vercel이 넣는 `X-Forwarded-For`를 믿어야 한다(1-Pager 021). 로컬 `.env`에는 넣지 않는다. |
| `CRON_SECRET` | Secret | 긴 무작위 문자열 | 다른 값 | 하루 2번 AI 욕설 점검(1-Pager 022). Vercel Cron이 `Authorization: Bearer <값>`으로 보낸다. 비우면 점검 API가 404. |
| `TURNSTILE_SITE_KEY` | Config | Cloudflare Turnstile 사이트 키 | 같은 키(도메인에 Preview 주소 추가) | 가입 · 로그인 캡챠(1-Pager 025). 화면은 `/api/v1/meta/captcha`로 받는다. |
| `TURNSTILE_SECRET_KEY` | Secret | Turnstile 비밀 키 | 같은 키 | 비우면 캡챠가 꺼진다. |
| `MONGODB_URI` | Secret | 운영 Atlas 클러스터 | 테스트 클러스터 또는 다른 DB 이름 | 글 사진 원본(GridFS, 1-Pager 020). `mongodb+srv://<user>:<password>@<cluster>/?retryWrites=true&w=majority` |
| `KOKTELO_DEMO_PHOTOS` | Config | 시연 데이터를 넣은 직후 한 번만 `true` | 비움 | 사진 없는 시연 레시피에 공식 칵테일 사진을 채운다(1-Pager 024). 채운 뒤 지운다. |
| `MONGODB_DATABASE` | Config | `koktelo` | `koktelo_preview` | Preview 사진이 운영 DB에 섞이지 않게 나눈다. |

- **넣지 않는 변수:** `KOKTELO_PASSWORD_RESET_LOG_LINK`(로컬 개발 전용. 운영 주소나 SMTP 설정이 있으면 무시되고 `event=password_reset.log_link_ignored` 경고가 남는다), `KOKTELO_REFRESH_COOKIE_SECURE`(기본 true 유지), `KOKTELO_CORS_ALLOWED_ORIGINS`.
- **Origin 자동 허용:** Vercel 시스템 환경변수 `VERCEL_URL` · `VERCEL_BRANCH_URL` · `VERCEL_PROJECT_PRODUCTION_URL`을 `https://` 출처로 자동 허용한다. Settings → Environment Variables의 "Automatically expose System Environment Variables"가 켜져 있어야 한다(새 프로젝트는 기본으로 켜짐).

- **Atlas 네트워크 접근:** Vercel은 고정 IP가 없으므로 Atlas → Network Access에 `0.0.0.0/0`을 넣어야 연결된다. 대신 DB 사용자는 이 DB에만 `readWrite` 권한을 주고 긴 무작위 비밀번호를 쓴다.

- **예약 작업(Vercel Cron):** 컨테이너는 요청이 없으면 멈춰 앱 안 `@Scheduled`가 제때 돌지 않을 수 있다. `vercel.json`의 `crons` 두 개가 UTC 18:00 · 06:00(KST 03:00 · 15:00)에 `/api/v1/internal/jobs/board-review`를 부른다. Hobby 요금제는 크론 하나가 하루 1번까지라 하루 1번짜리 두 개로 나눴고, 정해진 시각부터 1시간 안 어느 때든 실행될 수 있다. 사진 정리 · 요청 한도 정리 · AI 재시도 같은 다른 `@Scheduled` 작업도 같은 이유로 늦어질 수 있다.
- **DB 연결 수:** Supabase Session pooler(5432)는 프로젝트 요금제에 따라 동시 연결 수가 정해져 있고, 넘으면 서버가 `EMAXCONNSESSION`으로 시작하지 못한다. 연결 수 = (Vercel 인스턴스 수 × `DB_POOL_SIZE`) + 로컬 서버 + Flyway. 쉬는 연결은 1개만 남기고 30초 뒤 돌려주게 해 두었다(`minimum-idle` · `idle-timeout`). 운영과 같은 DB에 로컬 서버를 오래 띄워 두지 않는다.
- **보안 헤더:** `vercel.json`의 `headers`가 모든 응답에 HSTS · nosniff · Referrer-Policy · Permissions-Policy · X-Frame-Options를, 화면(`/api` 제외)에 CSP를 붙인다. 외부 출처를 새로 쓰면(이미지 호스트, 글꼴 등) CSP에 추가해야 한다.

## 3. 배포 순서

1. **테스트 DB 준비:** Supabase에서 Preview용 프로젝트를 하나 더 만든다. 처음 배포될 때 V1~V14가 자동으로 적용된다.
2. **저장소 연결:** Vercel → Add New → Project → `yuki-croft/koktelo-v2`. Root Directory는 저장소 루트 그대로 둔다(`vercel.json`이 서비스를 정의).
3. **환경변수 등록:** 위 표대로 Production과 Preview를 나눠 넣는다.
4. **배포:** `main`에 푸시하면 Production, 다른 브랜치는 Preview로 배포된다. 첫 빌드는 Gradle 의존성 때문에 몇 분 걸린다.
5. **확인:**
   - `https://<도메인>/api/v1/health`가 `{"status":"ok","db":"up"}`인지
   - 도감 목록이 나오는지
   - 가입 → 새로고침해도 로그인 유지 → 로그아웃
   - 개발자 도구에서 `koktelo_refresh` 쿠키가 HttpOnly · Secure · SameSite=Strict인지
   - 콘솔에 CSP 위반(`Refused to load …`) 오류가 없는지
   - 틀린 비밀번호로 11번 로그인하면 11번째가 429인지
6. **정리:** 마스터 계정이 만들어졌으면 `KOKTELO_MASTER_*`를 지운다.

## 4. 알려진 제약 · 확인할 것

- **사진 업로드 크기:** Vercel Functions의 기본 요청 본문 한도는 4.5MB라서, 4.5MB~5MB 사진은 서버에 닿기 전에 Vercel이 413으로 막을 수 있다. 환경변수 `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`로 20MiB까지 늘리는 공개 베타가 있으니, 컨테이너 서비스에도 적용되는지 Preview에서 먼저 확인한다. 안 되면 프런트에서 올리기 전에 사진을 줄인다.
- **베타 기능:** Services와 Container Runtime 모두 베타라서 설정 키가 바뀔 수 있다. 배포가 실패하면 먼저 Vercel 문서의 Services · Container Runtime 페이지를 다시 확인한다.
- **제한:** 함수 실행 시간과 메모리는 Vercel Functions 제한을 따른다. 이미지 크기는 Container Registry 제한을 따른다(현재 JRE 이미지 + 약 60MB JAR).
- **콜드 스타트 개선 후보(필요할 때):** Spring AOT/CDS 적용, 최소 인스턴스 유지(요금 증가). 지금은 JVM 옵션(`TieredStopAtLevel=1`, SerialGC)만 적용했다.
- **로컬 컨테이너 확인(선택):** Docker가 있으면 `backend` 폴더에서 아래를 실행한다.
  ```
  docker build -t koktelo-api .
  docker run --env-file .env -p 8080:8080 koktelo-api
  ```
