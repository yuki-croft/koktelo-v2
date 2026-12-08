# DB 도구 (수동 실행)

Supabase → SQL Editor에서 **직접** 실행하는 스크립트입니다. 앱은 이 폴더를 읽지 않습니다(Flyway 마이그레이션 아님).

| 파일 | 하는 일 | 되돌리기 |
|---|---|---|
| `01-reset-all.sql` | `koktelo` 스키마 전체 삭제(모든 테이블 · 데이터 · Flyway 기록) | **불가** |
| `02-seed-demo.sql` | 시연 데이터: 회원 10명 · 글 50개(레시피 22 · 질문 28) · 댓글 약 100개 · 좋아요 · 문의 8건 | 01로 다시 초기화 |

## 순서

1. 백엔드 서버를 끈다.
2. `01-reset-all.sql` 실행.
3. 서버를 켠다 → Flyway가 `db/migration`의 마지막 버전까지 처음부터 적용하고(현재 V1~V22, 공식 도감 597잔 포함) `.env`의 `KOKTELO_MASTER_*`로 마스터 계정을 만든다. 초기화 로그의 적용 건수를 확인한다(현재 버전 기준 `Successfully applied 22 migrations`).
4. `02-seed-demo.sql` 실행 → 마지막 확인 쿼리에 `demo_users 10 · posts 50 · tickets 8 · community_recipes 22`가 나오면 끝.
5. **레시피 사진 채우기:** `KOKTELO_DEMO_PHOTOS=true`로 서버를 한 번 띄운다(로컬 `.env` 또는 Vercel 환경변수). 사진 없는 레시피 글마다 재료가 가장 비슷한 공식 칵테일 사진을 내려받아 올린다. 로그 `event=demo_photos.done filled=22`를 보면 끄면 된다(다시 켜도 중복되지 않음). 사진은 그 서버가 쓰는 MongoDB에 저장되므로 운영에 보이게 하려면 운영(Vercel)에서 켠다.
6. 서버가 켜져 있으면 AI가 이어서 처리한다: 여론 분류(10분마다 20개씩 → 약 30분), 문의 자동 답변 · 민원 통계 분류, 욕설 2차 점검(03:00 · 15:00 KST).

## 참고

- 시연 회원(`demo01~10@koktelo.test`)은 글쓴이 역할만 한다. 비밀번호는 아무도 모르는 무작위 값의 BCrypt라 로그인할 수 없고, 저장소에 비밀번호가 남지 않는다. 로그인은 마스터 계정으로.
- `02`는 Supabase의 `extensions.pgcrypto`를 쓴다. Supabase가 아닌 PostgreSQL에서는 `extensions` 스키마를 먼저 만들어야 한다.
- 사진 원본(MongoDB GridFS)은 01이 지우지 않는다. Atlas → Browse Collections에서 `photos.files` · `photos.chunks`를 Drop.
- `02`는 글마다 독립된 블록이라 직접 고쳐도 된다.
