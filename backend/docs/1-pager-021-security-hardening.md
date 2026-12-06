# 1-Pager 021: 배포 전 보안 강화 (요청 한도 · 보안 헤더)

- 작성일: 2026-12-06
- 상태: 진행
- 근거: 2026-12-06 사용자 요청 "보안 요소를 적용하고 버셀에 배포하자", 출시 기준(waterline-production-readiness §4 계정·콘텐츠·업로드)

## 1. 현재 상태와 빈틈

| 있음 | 빈틈 |
|---|---|
| JWT(HS256) · STATELESS · 갱신 쿠키 HttpOnly/Secure/SameSite=Strict · `AuthOriginGuard` · 서버 권한 검사 · BCrypt · 사진 형식 판별 | **요청 한도가 없다.** 로그인 무차별 대입, 가입 · 비밀번호 재설정 메일 남용, AI 상담(EXAONE 비용) · 업로드(Atlas 용량) 반복 호출을 막지 못한다. |
| Spring Security 기본 헤더(nosniff · X-Frame-Options · 캐시 금지) | **프런트(정적 파일)에 보안 헤더가 없다.** CSP · HSTS · Referrer-Policy · Permissions-Policy가 없다. API에도 CSP · Referrer-Policy가 없다. |

## 2. 요청 한도 대안

| | A. PostgreSQL 고정 창 카운터 (선택) | B. 메모리 토큰 버킷(Bucket4j) | C. Vercel Firewall 규칙 |
|---|---|---|---|
| 방식 | `(키 해시, 창 시작)` 행을 upsert로 +1, 한도 넘으면 429 | 인스턴스 메모리에 버킷 | Vercel 대시보드 WAF 규칙 |
| 여러 인스턴스 | **공유됨**(같은 DB) | 인스턴스마다 따로 → 한도가 인스턴스 수만큼 늘어남 | 공유됨 |
| 의존성 · 비용 | 없음(이미 쓰는 DB, 요청당 쿼리 1번은 한도 대상 경로에만) | 라이브러리 추가 | 요금제에 따라 다름, 코드 밖 설정이라 발표 · 테스트가 어려움 |
| 단점 | 대상 경로에 DB 왕복 1번 | 콜드 스타트마다 초기화 | 규칙이 저장소에 남지 않음 |

Vercel 컨테이너는 인스턴스가 늘었다 줄었다 하므로 B는 한도가 새기 쉽다. A를 쓰고, 필요하면 C를 앞단에 덧댄다.

**규칙(창 · 한도):** 로그인 IP당 1분 10회 · 가입 IP당 10분 5회 · 재설정 요청 IP당 10분 5회 · 재설정 IP당 10분 10회 · 토큰 갱신 IP당 1분 60회 · 사진 업로드 사용자당 10분 20회 · AI 상담 시작/메시지 사용자당 1분 10회 · 문의 접수 사용자당 10분 10회 · 글 작성 사용자당 10분 20회 · 댓글 사용자당 1분 20회 · 신고 사용자당 10분 10회.

- **식별자:** 로그인한 요청은 사용자 ID, 아니면 클라이언트 IP. IP는 `X-Forwarded-For`를 **설정으로 켰을 때만**(Vercel) 믿는다 — 로컬에서 켜면 헤더를 꾸며 우회할 수 있다.
- **저장:** 키는 `규칙:식별자`의 SHA-256만 저장한다(IP · 사용자 ID 원문을 남기지 않는다). 하루 지난 행은 매시간 지운다.
- **실패 시:** DB 오류면 통과시킨다(fail-open) — 한도 저장소 장애가 서비스 전체 장애가 되지 않게. 경고 로그만 남긴다.
- **응답:** 429 `RATE_LIMITED` ProblemDetail + `Retry-After`(초).

## 3. 보안 헤더

- **프런트(vercel.json `headers`, 모든 경로):**
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://www.thecocktaildb.com; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` — 인라인 스크립트 금지. 인라인 스타일은 React `style` 속성 때문에 허용한다.
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`, `X-Frame-Options: DENY`.
- **API(Spring Security):** `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`(JSON · 사진만 내보내므로), Referrer-Policy, Permissions-Policy를 더한다.

## 4. 검증

- 단위: `RateRulesTest`(경로 · 메서드 매칭), `ClientAddressTest`(XFF 신뢰 설정), `RateLimitFilterTest`(한도 초과 429 · Retry-After · 저장소 오류 시 통과 · 대상 아닌 경로 통과).
- 웹: `SecurityWebTest`에 응답 헤더(CSP · Referrer-Policy) 확인 추가.
- 배포 후: 브라우저 개발자 도구에서 CSP 위반 콘솔 오류가 없는지, 로그인 11번째 시도가 429인지 확인한다.
