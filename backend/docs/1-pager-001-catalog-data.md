# 1-Pager 001 · 도감 데이터를 Supabase(PostgreSQL)로 옮긴다

작성 2026-12-02 · 상태: 진행 중

## Context
- 프론트(`frontend/`)는 `/api/v1/meta/filters`, `/cocktails`, `/ingredients`를 호출할 준비가 끝났다. 계약: `frontend/API-CONTRACT.md`, `frontend/src/shared/api/types.ts`.
- 이전 백엔드(`KokteloV2/backend`)에 MySQL 문법 시드 `db/seed/R__seed_cocktails.sql`이 있다. 칵테일 628 · 재료 345 · 재료 분류 9 · 연결 2,496행으로 계약 목표 수량과 같다.
- 운영 DB는 Supabase(PostgreSQL)다. 개발도 Supabase에 직접 붙인다.

## Problem
- 시드가 MySQL 문법이다(`AUTO_INCREMENT`, `ON DUPLICATE KEY UPDATE`, `DATETIME(6)`).
- 계약에 필요한 `slug`(칵테일 · 재료 · 분류)가 없다. 분류는 한국어 이름만 있다.
- `abv`와 재료 `description`이 없다. TheCocktailDB에도 칵테일 도수 필드는 없다. 재료 설명과 재료 도수는 영어 원문으로만 있다.
- Supabase는 `public` 스키마 테이블을 Data API로 노출한다.

## Goal
- Flyway `V1`: `koktelo` 스키마에 카탈로그 테이블을 만들고 모든 테이블에 RLS를 켠다.
- Flyway `V2`: 기존 시드를 변환한 데이터. slug를 결정적으로 생성한다.
- 변환기는 건수(628/345/9/2496)와 slug 유일성을 검증하고, 하나라도 어긋나면 파일을 쓰지 않는다.

## Non-Goals
- Spring 골격, 엔티티, API 구현 (다음 작업)
- 칵테일 도수 추정, 재료 설명 번역 (QUESTION으로 남김)
- 사용자 · 게시글 · 문의 테이블 (해당 기능 작업에서 새 마이그레이션)

## Constraints
- 원본 시드는 수정하지 않는다. 변환 결과만 새 백엔드에 둔다.
- 적용된 마이그레이션은 수정하지 않는다. 바꿀 때는 새 버전을 추가한다.
- 접속 정보는 환경변수로만 넣는다.

## 선택지 비교
| 안 | 장점 | 단점 · 위험 |
|---|---|---|
| A. MySQL 시드를 정규식으로 문자열 치환 | 빠르다 | slug · 분류 테이블을 만들 수 없다. 원문의 따옴표 처리에 취약하다 |
| **B. 값을 파싱해 행으로 읽고 PostgreSQL INSERT를 새로 생성 (채택)** | slug · 분류 slug 생성, 건수 검증, 다중 행 INSERT 가능 | 파서 코드가 필요하다 → 단위 테스트로 보완 |

## 결정 기록
- 칵테일 분류 slug는 한국어 분류 11개에 고정 매핑한다. 매핑에 없는 분류가 나오면 변환을 중단한다.
- 칵테일 `description` ← `summary_ko`, `measure` ← `measure_ko`.
- `abv`, 재료 `description`은 NULL로 둔다. 계약상 허용되지만, 도수 필터를 걸면 결과가 0건이 된다.
- RLS: 정책 없이 활성화한다. `anon` · `authenticated` 역할의 권한을 회수한다. 백엔드는 테이블 소유 역할로 접속한다(소유자는 RLS를 우회한다).

## 가정 (확인 필요)
- 백엔드 DB 계정이 Supabase의 `postgres` 역할, 즉 테이블 소유자다.
- `koktelo` 스키마는 Supabase Data API의 노출 스키마 목록에 추가하지 않는다.

## 갱신 2026-12-02 · 사용자 결정 반영
- 원칙: 없는 데이터는 한국어 기준으로 직접 만든다. 원천에 있는 데이터는 한국어로 번역해서 쓴다.
- **제외**: 스무디·라씨·핫초콜릿·무알코올 밀크셰이크 31종(`tools/seedconv/curation.py`). 술이 들어간 셰이크와 그 밖의 무알코올 음료는 남긴다. 결과 597종, 칵테일 분류 10개(코코아 분류는 비게 되어 빠짐).
- **재료 통합**: 같은 재료 15행을 합쳐 330종. 브랜드와 일반명(Baileys ↔ Irish cream, Midori ↔ Melon liqueur, Peachtree ↔ Peach schnapps)은 별개로 둔다. 'Whipping cream'은 기존 번역(휘핑크림)이 잘못된 것이라 생크림(Heavy cream)으로 합친다.
- **도수**: 재료 도수 × 양의 합을 전체 양으로 나눈 추정값. 희석은 반영하지 않는다. `cocktails.abv_estimated = true`로 표시한다. 재료 도수가 TheCocktailDB에 없으면 대표 도수를 직접 넣는다.
- **재료 설명**: TheCocktailDB `strDescription`을 한국어로 번역해서 저장한다. 원문이 없으면 한국어로 직접 작성한다. 번역은 Claude가 한다.
- V1·V2는 아직 어느 DB에도 적용되지 않았으므로 새 버전을 추가하지 않고 직접 고친다. 적용된 뒤부터는 새 버전으로만 고친다.

## 갱신 2026-12-02 · 한국어 재료 데이터와 도수 추정 반영
- 원천: TheCocktailDB `search.php?i=` 응답(`data/thecocktaildb/ingredients.raw.json`, 사용자 PC에서 수집). 329/330개를 찾았고, 설명은 132개, 도수 값은 47개에 있었다.
- `data/ko/ingredients.ko.json`: 재료 330개의 한국어 설명과 도수. 이 파일이 V2 생성의 입력이다.
  - 설명 116개는 원문 첫 문단의 핵심 내용을 번역했다. 214개는 원문이 없거나, 원문이 다른 대상(예: 민트 → 꿀풀과 전체)을 설명해서 한국어로 직접 작성했다.
  - 도수: TheCocktailDB 값 41개, 대표 도수 직접 기입 114개, 무알코올 175개는 0. Baileys는 API 값(13)이 같은 응답의 설명(17%)과 달라 17을 썼다.
  - API의 알코올 여부는 비터스·에버클리어 등 15개가 틀려서, 기존 시드 값을 따른다.
- 칵테일 도수 추정 규칙(`tools/seedconv/abv.py`): Σ(ml × 도수) ÷ Σml, 희석 미반영.
  - 장식·고체·얼음은 부피에서 뺀다. 과일을 짜 넣는 '착즙'은 즙으로 본다.
  - 주스·탄산·와인·맥주가 '적당량'이면 90ml로 본다. 분수만 적힌 계량은 파트로 본다. 비터스는 양이 불분명하면 뺀다.
  - 술 재료의 양을 알 수 없으면 null이다.
  - 결과: 추정 554종, 0%(술 없음) 28종, 추정 불가 15종.
