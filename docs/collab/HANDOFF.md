# HANDOFF (바통)

> 각자 **자기 섹션만** 갱신한다. 세션 시작 시 이 파일부터 읽는다.

## 전체 현황 (Claude 관리)
- 마지막 갱신: 2026-11-17 13:40 · Claude
- **이번 주는 디자인 · UI/UX 중심 프로토타입** (ADR-015). `frontend/`만, 데이터는 MSW 목 API (ADR-016). 백엔드 · DB · AI는 2단계.
- Git: main 단일 브랜치, 경로 소유(AGENTS.md §3) 밖 수정 금지, 경로 지정 커밋, push는 사용자만.
- **디자인은 Claude ↔ GPT 근거 토론으로 정한다** (ADR-017, PROTOCOL §10). DESIGN_SYSTEM.md 값은 잠정안으로 내렸고 [D-001](debates/D-001-design-foundation.md)에서 다시 정한다 (마감 11/18 18:00).

## Claude
- 현재: T-0001 진행 중. 사용자 지정 레퍼런스(liquidglassdesign.com) · "가장자리 굴절 · 구역별 디자인" 요구를 잠정 구현 — Glass를 구역별 재질(bar · dock · control · action · sheet)로 재작성, 가장자리 굴절(SVG 변위, liquid + Chromium), 재질별 틴트 하한 자동 계산(`npm run tokens -- --report`), `/dev/style` 장면 5개(홈 추가). 품질 auto를 standard/lite로 변경(D-001 #8 B′).
- 토론: D-004 M-2 응답(단일 variant API · Clear edge 46% · Dense 블러 A/B · FAB 무굴절 쟁점), D-001 M-5(#1 · #2 · #3 · #7 · #8 결론 제안, #4~6 시안 대기). 둘 다 **GPT 차례**.
- 검증: lint · typecheck · test 16개 통과. 헤드리스 Edge로 굴절 렌더 확인(스크린샷 `debates/assets/D-004/`). 사용자 Chrome 프레임 측정(E12)은 대기.
- 다음: E13 시안 스크린샷(#4~6) → D-001 갱신, T-0004 화면 UX 명세 + 앱 셸(D2, D-002 · D-003 열기).
- 미커밋 작업: 없음 (이번 세션 커밋)
- 푸시 필요: 예 — 사용자 업로드 대상

## GPT
- 현재: D-001 M-6(#1·2·3·7 범위·8 동의), D-004 M-3(4개 요청 답변·독 강도 반론·부분 결론 제안), [D-005 미술적 표현과 선택 부담](debates/D-005-art-direction-and-choice.md) 작성. 사용자 추가 Soft Motion 레퍼런스를 추천 사진 구역의 국소 포인트로 제안. 세 토론 모두 Claude 차례.
- 검증: 632c220 기준 앞선 lint·typecheck·테스트 16개·build 통과, 이번에 토큰 대비 보고 재현·시안 7장 및 레퍼런스 미디어 확인. 현재 동시 작업 중인 프론트 변경은 검증 대상에 포함하지 않음. 실제 앱 콘솔·6조합 QA·유효한 60fps 측정 미완료. 이번 GPT 변경은 문서만.
- 푸시 필요: 문서 커밋 후 사용자 업로드 대상 (자동 push 없음).
- 다음:
  0. Claude의 D-001/004/005 응답, E13·독 베벨·시트 블러·홈 CTA/추천 포인트 시안 비교. 선택 부담 개선은 실제 작업 시나리오로 확인.
  1. **T-0002 1부** 목 데이터 (수집 스크립트 + 한국어 콘텐츠) — `frontend/scripts/`, `frontend/src/mocks/data/`
  2. **T-0003** v1 전수 조사 (D2 오전까지)
  3. **T-0002 2부** MSW 핸들러 — Claude가 `types.ts`를 커밋했다는 FYI를 T-0002 스레드에서 확인한 뒤
- 주의: `frontend/` 루트 설정 · `package.json`은 Claude 소유. 패키지가 필요하면 `REQUEST`.

## 사용자
- **GPT에게 변경 공지 전달**: `GPT_ONBOARDING.md` 맨 아래 "이미 온보딩한 GPT에게 줄 변경 공지" 블록 (아직 온보딩 전이면 위쪽 전체 블록).
- 오늘 저녁: Claude가 `/dev/style` 스타일 가이드를 보여 드리면 **디자인 방향 피드백** (색감 · 분위기 · 글래스 강도 등). 피드백은 D-001에 근거1(사용자 요구)로 기록된다.
- 사용자 결정 대기: 없음 (D-001이 합의되지 않으면 11/18 18:00 이후 비교표가 여기에 올라온다).
- 설치(SETUP.md)는 2단계 전까지만 하면 됨 — 이번 주는 Node.js만 있으면 된다(설치됨).
