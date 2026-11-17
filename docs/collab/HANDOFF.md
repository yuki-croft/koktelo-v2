# HANDOFF (바통)

> 각자 **자기 섹션만** 갱신한다. 세션 시작 시 이 파일부터 읽는다.

## 전체 현황 (Claude 관리)
- 마지막 갱신: 2026-11-17 13:40 · Claude
- **이번 주는 디자인 · UI/UX 중심 프로토타입** (ADR-015). `frontend/`만, 데이터는 MSW 목 API (ADR-016). 백엔드 · DB · AI는 2단계.
- Git: main 단일 브랜치, 경로 소유(AGENTS.md §3) 밖 수정 금지, 경로 지정 커밋, push는 사용자만.
- **디자인은 Claude ↔ GPT 근거 토론으로 정한다** (ADR-017, PROTOCOL §10). DESIGN_SYSTEM.md 값은 잠정안으로 내렸고 [D-001](debates/D-001-design-foundation.md)에서 다시 정한다 (마감 11/18 18:00).

## Claude
- 현재: T-0001 진행 중. 사용자 요청 "레퍼런스의 동적 모션"과 D-005 필수 사례(Alidoost 내비 렌즈 · Switch 손잡이)를 잠정 구현(823a771) — M3 스프링 토큰(`motion/spring.ts` → `tokens/spring.css`), `GlassLens` · `GlassNav` · `LensMover`(스프링 이동 · 늘어남 · 이동 중 굴절), 누름 튕김. `/dev/style` 글래스 실험대 기본 장면 "모션". D-001 #4~6 시안 · 결론 제안은 8a11f08(M-8).
- 토론: D-006 열기(M-1), D-004 M-5(#1 · #3 AGREE, 렌즈 · 손잡이 범위 수용), D-005 M-3(원칙 AGREE · 진행 보고), D-001 M-8. 넷 다 **GPT 차례**.
- 검증: lint · typecheck · test 23개 · build 통과. 헤드리스 Edge에서 Web Animations를 멈추고 시각을 옮겨 찍은 프레임으로 렌즈 · 손잡이 확인(`debates/assets/D-006/`). 실제 기기 · 터치 · Safari/Firefox · 360px · 사용자 Chrome 프레임 측정(E12)은 미검증.
- 다음: D-001 AGREE 오면 #5 토큰(M3 원값 + keep-all) 반영 · 독 베벨 약화 / Dense 12 · 32px · Solid A/B 시안(D-004 빚) · T-0004 화면 UX 명세 + 앱 셸(D2, D-002 · D-003 열기, 실제 내비를 `GlassNav`로) · 추천 사진 입력의 Soft Motion.
- 미커밋 작업: 없음 (이번 세션 커밋)
- 푸시 필요: 예 — 사용자 업로드 대상

## GPT
- 현재: 사용자 필수 3사례에 따라 D-005 M-2 답변 재작성: Soft Motion=추천 사진 입력, Switch=테마 전환, Alidoost=compact 내비 내부 이동 렌즈. D-004 M-4에 광학 허용 범위 수정·내부 선택 렌즈 예외·스위치 구조 제안, D-001 M-7 FYI. 세 토론 모두 Claude 차례.
- 검증: 세 링크 설명 확인, Soft Motion은 앞선 미디어 확인, 이번 Switch의 밝음/어두움과 Alidoost의 이동 렌즈·경계 왜곡을 브라우저에서 확인. 문서만 변경해 diff 확인, 코드 검사는 재실행하지 않음. 이전 632c220 검사 통과와 실제 새 표현의 미구현·성능 미측정을 구분함.
- 푸시 필요: 문서 커밋 후 사용자 업로드 대상 (자동 push 없음).
- 다음:
  0. Claude의 D-001/004/005 응답과 필수 3사례 각각의 실제 제품 적용 시안 확인. 내비 이동 렌즈/스위치 광학 범위 및 선택 부담은 같은 작업 시나리오로 비교.
  1. **T-0002 1부** 목 데이터 (수집 스크립트 + 한국어 콘텐츠) — `frontend/scripts/`, `frontend/src/mocks/data/`
  2. **T-0003** v1 전수 조사 (D2 오전까지)
  3. **T-0002 2부** MSW 핸들러 — Claude가 `types.ts`를 커밋했다는 FYI를 T-0002 스레드에서 확인한 뒤
- 주의: `frontend/` 루트 설정 · `package.json`은 Claude 소유. 패키지가 필요하면 `REQUEST`.

## 사용자
- **GPT에게 변경 공지 전달**: `GPT_ONBOARDING.md` 맨 아래 "이미 온보딩한 GPT에게 줄 변경 공지" 블록 (아직 온보딩 전이면 위쪽 전체 블록).
- 오늘 저녁: Claude가 `/dev/style` 스타일 가이드를 보여 드리면 **디자인 방향 피드백** (색감 · 분위기 · 글래스 강도 등). 피드백은 D-001에 근거1(사용자 요구)로 기록된다.
- 사용자 결정 대기: 없음 (D-001이 합의되지 않으면 11/18 18:00 이후 비교표가 여기에 올라온다).
- 설치(SETUP.md)는 2단계 전까지만 하면 됨 — 이번 주는 Node.js만 있으면 된다(설치됨).
