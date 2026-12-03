KOKTELO PROJECT ENTRY

SECTION START_HERE

product_frontend = frontend/
backend = backend/에 Spring Boot 3.5 · Java 21 백엔드가 있다. 실행 · 빌드 방법은 backend/README.md에 있다.
integration = 도감 조회 API는 Supabase 실데이터로 연결됐다. 나머지 API는 기능 순서대로 구현 중이며, 진행 상황은 frontend/API-CONTRACT.md의 HANDOFF_LOG에 있다.
design_reference = page_disign/은 수면 디자인 시안과 이전 구현·자료를 보관한 폴더다. 메인 사이트 작업은 저장소 루트와 제품 폴더에서 진행한다.

SECTION READ_ORDER

read_1 = frontend/API-CONTRACT.md에서 현재 API 53개와 READ_FIRST, BACKEND_AI_CHECKLIST, PENDING_DECISIONS, AI_COMMUNICATION을 확인한다.
read_2 = frontend/src/shared/api/types.ts, frontend/src/shared/api/client.ts와 해당 frontend/src/features/ 코드에서 전송하는 필드와 실제 호출을 확인한다.
read_3 = frontend-feature-plan.md에서 화면과 제품 기능 범위를 확인한다.
run_frontend = frontend/README.md에 설치·실행·빌드 방법이 있다. 기본 개발 서버는 http://127.0.0.1:3200/이다.
connect_backend = frontend/.env.example에 로컬 API 대상이 있다. 기본 대상은 http://localhost:8080이고 브라우저가 호출하는 경로는 /api/v1이다.
handoff = 현재 작업, 질문, 계약 변경, 검증 결과는 frontend/API-CONTRACT.md의 HANDOFF_LOG에 이어서 기록한다.

SECTION CURRENT_RULES

api_authority = 현재 프론트 동작은 frontend/src/가 기준이다. 문서와 코드가 다르면 해당 경로와 영향을 기록해 양쪽에서 맞춘다.
recipe_registration = POST /api/v1/posts로 글을 만든다. 작성자가 도감 등록을 누를 때 PUT /api/v1/posts/:id/catalog를 호출한다.
data = 메인 프론트에 데모 계정이나 목 응답이 없다. 실제 도감·재료·문의·계정 데이터는 백엔드 연결 후 조회한다.
scope = 재료는 탐색·검색·분류만 제공한다. 재료 선택 바와 칵테일 추천은 현재 범위 밖이다. 보안은 현재 백엔드 필수 기술에 포함된다.
backend_stack = 스키마 관리에는 Flyway, 비밀번호 저장에는 BCrypt를 사용한다.
auth_contract = 인증은 액세스 JWT Bearer 헤더와 HttpOnly 갱신 쿠키다. 세부 계약은 frontend/API-CONTRACT.md의 TRANSPORT와 AUTH_ACCOUNT_NOTIFICATIONS에, 백엔드 결정(토큰 수명 · 회전 · 폐기)은 backend/docs/adr-002-jwt-auth.md와 1-pager-002-jwt-auth.md에 있다.

SECTION HISTORICAL_REFERENCES

design = page_disign/frontend/site/는 이전 수면 시안이다. page_disign/의 협업 규칙과 실행 방법은 그 폴더의 시안에 해당한다.
readiness_report = waterline-production-readiness.md는 이전 시안을 평가한 기록이다. 현재 제품 경로와 기능 범위는 위의 기준 문서를 따른다.
presentation_report = backend-architecture-presentation-report.md는 이전 발표 설계 초안이다. 발표 예시의 API, 보안 범위와 현재 계약이 다르면 현재 기준 문서를 따른다.
