# 콕텔로 사이트 — 수면 디자인 (ADR-019)

사용자가 확정한 **수면** 디자인으로 만든 콕텔로 사이트다. 디자인 실험 사이트(`frontend/lab`)를 대신한다.
화면 UI 사이트라 목 데이터는 `src/data/`에서 직접 가져온다.

```
cd frontend
npm run site         # http://localhost:3100
npm run site:build   # → output/site/dist
```

| 경로 | 화면 |
|---|---|
| `/` | 홈 |
| `/cocktails` · `/cocktails/:slug` | 도감 · 상세 |
| `/recommend` | 추천 (내 재료: 사진 재료 선택 창) |
| `/community` · `/community/posts/:id` · `/community/write` | 바 저널 · 게시글 · 글쓰기 |
| `/me` | 마이 (화면 설정: 테마 · 유리 모드 리퀴드/틴트) |
| `/login` | 로그인 |

```
src/
  App.tsx        라우터 + 테마 · 품질 프로바이더(@ds)
  common/        공용 부품(k-*) · 내비 항목 · 기본 CSS
  data/          칵테일 · 게시글 (가상 인물)
  waterline/     수면 골격(Shore) · 화면 · 유리 내비 · 재료 설명 · CSS (:root[data-design='waterline'] 아래)
```
