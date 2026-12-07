# 1-Pager 025: 회원가입 · 로그인 캡챠 (Cloudflare Turnstile)

- 작성일: 2026-12-07
- 상태: 진행
- 근거: 2026-12-07 사용자 결정 — Cloudflare Turnstile, 가입은 매번 · 로그인은 실패가 반복될 때만

## 1. 문제

요청 한도(1-Pager 021)는 같은 IP의 반복만 늦춘다. 여러 IP를 쓰는 봇의 가입 남용과 비밀번호 대입은 사람인지 확인해야 막을 수 있다.

## 2. 대안

| | A. Turnstile (선택) | B. reCAPTCHA v2 | C. 자체 문제(그림 · 계산) |
|---|---|---|---|
| 사용자 부담 | 대부분 클릭 없이 자동 통과 | 체크박스 · 그림 고르기 | 매번 풀어야 함 |
| 비용 · 개인정보 | 무료, 광고 추적 쿠키 없음 | 무료 구간, 구글 쿠키 | 0원 |
| 보안 | 서버 검증(siteverify) | 같음 | 봇이 쉽게 풂 |

## 3. 설계

- **가입:** 항상 캡챠 토큰 필요. 토큰이 없거나 검증에 실패하면 400 `CAPTCHA_REQUIRED` / `CAPTCHA_INVALID`, 계정은 만들지 않는다.
- **로그인:** 같은 IP(해시)의 로그인 실패가 15분 창에서 3번 이상이면 그때부터 캡챠 필요. 실패 수는 요청 한도와 같은 `rate_limit_hits` 테이블에 키 `login-fail:ip:{IP}`의 SHA-256으로 센다(원문 저장 없음). 토큰 없이 오면 400 `CAPTCHA_REQUIRED` → 화면이 위젯을 보여 주고 다시 보낸다.
- **검증:** 서버가 `https://challenges.cloudflare.com/turnstile/v0/siteverify`에 비밀 키 · 토큰 · IP를 보내 `success`를 확인한다(5초 제한, 실패 시 통과시키지 않음). 토큰은 한 번 쓰면 끝이라 화면은 실패 뒤 위젯을 새로 고친다.
- **설정:** `TURNSTILE_SITE_KEY`(공개) · `TURNSTILE_SECRET_KEY`(비밀). 화면은 `GET /api/v1/meta/captcha`로 사이트 키를 받는다(빌드 때 넣지 않아도 됨). 비밀 키가 비면 캡챠를 끈다(로컬 · 테스트). 로컬에서 켜 보려면 Cloudflare 공식 테스트 키(항상 통과)를 쓴다.
- **CSP:** `script-src` · `frame-src`에 `https://challenges.cloudflare.com` 추가.
- 로그에는 결과(성공 · 실패 · 오류 종류)만 남기고 토큰 · IP는 남기지 않는다.

## 4. 검증

- 단위: `TurnstileVerifierTest`(꺼짐 · 빈 토큰), `CaptchaGuardTest`(가입 필수, 로그인 실패 3번 뒤 필수, 실패 기록), 컨트롤러 웹 테스트(가입 토큰 없음 400).
- 배포 뒤: 가입 화면에 위젯이 보이고 가입되는지, 틀린 비밀번호 3번 뒤 로그인 화면에 위젯이 나오는지.
