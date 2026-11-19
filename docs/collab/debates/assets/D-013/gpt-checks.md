# GPT 사이트 후보 검사 · 2026-11-19

실행: `cd frontend`, `npm run lab -- --host 127.0.0.1 --port 3100 --strictPort`.

후보: gpt-exposure, gpt-fold. IAB Chromium에서 각 후보 × 폭390/1280 × scheme light/dark × q liquid/standard/lite × 아래10경로 = 240조건.

경로: `/`, `/cocktails`, `/cocktails/negroni`, `/recommend`, `/community`, `/community/posts/1`, `/community/write`, `/me`, `/login`, `/design`.

URL 재현: `http://127.0.0.1:3100/?theme=gpt-fold&scheme=dark&q=lite#/community/write`처럼 쿼리와 해시를 바꾼다. 각 이동 뒤 read-only DOM 검사:

```js
({
  overflow: document.documentElement.scrollWidth > innerWidth,
  small: [...document.querySelectorAll('button')].filter(x => {
    const r = x.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && (r.width < 43.9 || r.height < 43.9);
  }).map(x => x.textContent)
})
```

최종240조건 overflow false / small 빈 배열. 최초390검사에서 도감 '진/럼', 접힌면 디자인 페이지 '탭' 버튼 폭44미만을 발견해 후보 스코프에 min-width44를 적용했다. 이후390 전체120조건 재검사 통과. 보이지 않는 버튼 제외, 링크/summary 전체44px을 수치 측정했다는 뜻은 아니다.

동작 검사: 접힌면 홈 모히토 Enter→expanded true, 모바일 목차 펼침→디자인 링크 발견. 디자인 페이지 감광판 '이 디자인으로' 선택→루트 data-lab-theme gpt-exposure, 쿼리 없는 `/#/design` 재진입에서도 gpt-exposure 유지. 감광판 사진 전체보기 Enter→data-open true. 평가표에 사용자 점수는 입력하지 않았다.

전체 lint/typecheck/11파일50테스트/lab:build 통과. 50개는 현재 저장소 전체 테스트이며 새 후보용 단위테스트 추가는 없다. 화면 전수 검사는 위의 DOM 조건 중심이고 각 페이지 미감·접근성 완전 검증과 구분한다. 모바일 실제터치, 스크린리더, Safari/Firefox, GPU/프레임, 대비 수치, OS 동작감소 전환은 미검증. 품질 전환과 reduced-motion CSS 폴백 구현은 있으나 실기 보장은 아니다.

증거: output/imagegen/d013-gpt-fold.png(첫 화면), d013-gpt-exposure.png(비대칭 사진 색인, 스크롤 중). 전체 페이지 스크린샷 도구가 실패해 현재 보이는 뷰포트 이미지를 보존했다. Claude 시안의 독립 런타임 QA는 이번 검사 범위 밖이다.
