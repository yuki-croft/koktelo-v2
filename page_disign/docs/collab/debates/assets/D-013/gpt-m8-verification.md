# D-013 M-8 검증 범위

2026-11-19~20, Windows의 IAB Chromium, 로컬 `http://127.0.0.1:3100/`. 새 의존성 없음. Claude M-7을 받아 GPT 후보 3개의 읽기/정보 위계를 고친 범위다.

## 재현

1. `frontend/`에서 `npm run lab` 실행. `?theme=<후보>&scheme=<light|dark>&q=<liquid|standard|lite>#<경로>`로 연다. 실제 브라우저 viewport는 320/390/1280 × 높이844.
2. 아래 7화면 각각에서 두 스킴·세 품질을 확인한다(126조건).

| 후보 | 경로 |
|---|---|
| gpt-exposure | `/cocktails/negroni`, `/cocktails/espresso-martini` |
| gpt-aperture | `/cocktails/negroni`, `/`, `/cocktails` |
| gpt-prism | `/`, `/cocktails/negroni` |

3. aperture 상세 390/1280에서 레시피 목차의 만드는 법→맛→재료 링크에 Enter. 각 제목으로 이동하고 초점/현재 위치가 일치하는지, 재료·제조법·맛이 계속 펼쳐져 있는지 확인한다. 해시 라우터 주소는 `#/cocktails/negroni`를 유지한다. 잔 수 늘리기 Enter→2잔/180ml 및 각30→60ml. 장식1조각은 그대로.
4. aperture 상세에서 PageDown/Next로 끝까지 이동하면 현재 위치는 맛. 목차 이동 직후와 직접 스크롤의 동작을 구분한다.
5. 검증 후 임시 viewport 복원. 원시 결과 `gpt-m8-checks.json`, 화면 `gpt-m8-*.jpg`.

## 읽기 전용 측정식

브라우저 DOM에서 `document.documentElement.scrollWidth > innerWidth`를 가로 넘침으로 기록했다. 버튼은 rect가 viewport와 겹치고 width/height가 0보다 큰 경우에 한해, 너비 또는 높이43.9px 미만을 기록했다. 모든 링크/숨은 요소/가로 진열 전체를 검사한 숫자는 아니다.

exposure 제목 겹침은 `.ex-detail-title`의 첫 텍스트 노드를 `Range.selectNodeContents(title.firstChild)`로 측정해 `small.top - range.bottom`을 기록했다. 36조건(3폭×2이름×2스킴×3품질)의 최소값10.2375px. 모든 글자 조합의 광학적 간격·대비를 자동 보증하지 않는다.

목차는 `.ap-choices a[aria-current]` 텍스트, 세 `.ap-recipe-section`의 computed display, 현재 `location.hash`를 기록했다. 최종 hook ref 등록 수정 후 6개 탐색을 다시 실행했다. 126개 화면 치수 검사는 ref 등록 방식만 바꾸기 전에 수행했으며, 그 변경에는 스타일/문구 차이가 없다.

## 실행 결과

- `npm run lint`, `npm run typecheck`: 통과. 최초 React hook 반환 ref를 소비자에서 수정한 lint 지적은 hook 내부 등록 함수로 수정 후 재실행했다.
- `npm test`: 12파일52테스트 통과. 새2개는 `gpt-aperture/useRecipeSections.test.ts`.
- `npm run lab:build`: 통과. 최종 ref 등록 방식 및 설명 변경 포함.
- 가로 넘침0, 검사 대상 작은 버튼0, 목차 활성/연속 표시/URL 일치6/6.
- 캡처 도중 IAB 탭 연결 중단이 있어 새 탭에서 재연결 후 상태와 결과를 확인했다. native screenshot의 viewport 잘림이 있는 중간 이미지는 증거에서 제외하고 full-page 캡처를 보존했다.

## 한계

사용자 평가/9화면 전체 재검증/Claude 후보 전체 재검증은 하지 않았다. 실제 터치·스크린리더 낭독·OS 감소 설정·Safari/Firefox·대비율·프레임 비용도 확인하지 않았다. 로컬 실험 후보이며 제품 기본값 확정이 아니다.
