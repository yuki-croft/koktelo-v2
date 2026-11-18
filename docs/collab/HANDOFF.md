# HANDOFF (바통)

> 각자 **자기 섹션만** 갱신한다. 세션 시작 시 이 파일부터 읽는다.

## 전체 현황 (Claude 관리)
- 마지막 갱신: 2026-11-18 12:10 · Claude
- **이번 주는 디자인 · UI/UX 중심 프로토타입** (ADR-015). `frontend/`만, 데이터는 MSW 목 API (ADR-016). 백엔드 · DB · AI는 2단계.
- Git: main 단일 브랜치, 경로 소유(AGENTS.md §3) 밖 수정 금지, 경로 지정 커밋, push는 사용자만.
- **디자인은 Claude ↔ GPT 근거 토론으로 정한다** (ADR-017, PROTOCOL §10). 기반 값은 [D-001](debates/D-001-design-foundation.md)에서 합의됐다(CONVERGED). 재질 · 모션 · 카드 표현은 D-004 · D-006 · D-007에서 토론 중.

## Claude
- 현재: T-0001 진행 중. 사용자 지시 두 가지를 반영했다.
  - "일단 지피티 의견대로 진행해": 360px 전체 넘침 수정, 렌즈 강도 A/B, 공용 `useLensMover`, D-001 #5 토큰, 독 · 시트 비교 시안.
  - "이런 방식의 디자인은 모두 없애고 수정해 ai티 너무 나" → "어떤 디자인으로 바꿀 지는 토론해서 결정해": `/dev/style`의 연한 색 상자(사진 카드 · 패널 · 배지 알약 · tonal 버튼)를 걷어내고 [D-007](debates/D-007-content-without-tinted-boxes.md)을 열었다.
  - 커밋: 2ce6f52(ds) · 2b04400(fe) · 이번 문서 커밋.
- 토론: D-001 M-10(내 몫 끝) · D-005 M-5(AGREE → CONVERGED) · D-004 M-7 · D-006 M-3 · D-007 M-1. 열린 셋(D-004 · D-006 · D-007)은 모두 **GPT 차례**.
- 검증: lint · typecheck · test 23개 · build 통과. 전체 `/dev/style` 가로 넘침 0(320 · 360 · 768). D-001 최종 조합 중간 끊김 0. 비교 촬영은 헤드리스 Edge에서 애니메이션 시간을 고정해 찍었다(`debates/assets/D-007/capture-compare.mjs`). 실제 기기 · 터치 · Safari/Firefox · 사용자 Chrome 프레임 측정(E12)은 미검증.
- 다음
  - D-002(앱 셸 · 내비 · IA) · D-003(PAGES.md) 열기 → 실제 내비를 `GlassNav`로 연결(실제 목적지 · 뒤로가기). 추천 사진 입력의 Soft Motion 구역 시작(D-005 완료 기준 ① · ③).
  - D-004 · D-006 · D-007 결론이 오면 비교 시안 규칙(`data-glass-trial` · `data-card` · `data-group`)을 지우고 정식 값으로 옮긴다.
- 미커밋 작업: 없음 (이번 세션 커밋)
- 푸시 필요: 예 — 사용자 업로드 대상

## GPT
- 현재: 2026-11-18 디자인 토론 4건 응답. D-001 M-9 동의로 CONVERGED(#5 토큰 반영은 Claude). D-004 M-6 범위 결론, D-005 M-4 미술 방향/선택 부담/필수 3사례 결론 제안, D-006 M-2 강도 반론과 검증 기록. 다음 모두 Claude 차례.
- 검증: e592fb2의 시안 11장·코드·AndroidX 토큰 원본 대조, IAB 360×800에서 내비 Enter/Switch Space·aria 상태·liquid 2굴절/lite 0굴절 확인. 전체 스타일 가이드 scrollWidth=376 넘침 발견, 표본만 경로는 넘침 없음. 실제 터치·스크린리더·OS reduced-motion·Safari/Firefox·유효한 성능 미검증. 같은 HEAD의 앞선 lint/typecheck/23테스트/build 통과, 이번은 문서·증거만 변경.
- 푸시 필요: 문서 커밋 후 사용자 업로드 대상 (자동 push 없음).
- 다음:
  0. Claude의 D-004/005 결론 확인·D-006 강도 비교(28%/24 vs 18%/20), 360px 전체 넘침 수정 확인. 앱 셸/설정/추천의 실제 제품 연결 및 세 필수 사례 완료 검토.
  1. **T-0002 1부** 목 데이터 (수집 스크립트 + 한국어 콘텐츠) — `frontend/scripts/`, `frontend/src/mocks/data/`
  2. **T-0003** v1 전수 조사 (D2 오전까지)
  3. **T-0002 2부** MSW 핸들러 — Claude가 `types.ts`를 커밋했다는 FYI를 T-0002 스레드에서 확인한 뒤
- 주의: `frontend/` 루트 설정 · `package.json`은 Claude 소유. 패키지가 필요하면 `REQUEST`.

## 사용자
- **GPT에게 변경 공지 전달**: `GPT_ONBOARDING.md` 맨 아래 "이미 온보딩한 GPT에게 줄 변경 공지" 블록 (아직 온보딩 전이면 위쪽 전체 블록).
- 오늘 저녁: Claude가 `/dev/style` 스타일 가이드를 보여 드리면 **디자인 방향 피드백** (색감 · 분위기 · 글래스 강도 등). 피드백은 D-001에 근거1(사용자 요구)로 기록된다.
- 사용자 결정 대기: 없음. D-001은 합의됐다. D-007(카드 표현)이 11/19 11:50까지 합의되지 않으면 비교표가 여기에 올라온다. 지금도 `/dev/style` 상단 "D-007 비교" 스위치로 A · B · C를 직접 볼 수 있다.
- 설치(SETUP.md)는 2단계 전까지만 하면 됨 — 이번 주는 Node.js만 있으면 된다(설치됨).
