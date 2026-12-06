# 콕텔로 프론트엔드

React·TypeScript·Vite로 실행하는 콕텔로 메인 사이트다. 화면 구현 기준은 `../page_disign/frontend/site`의 확정 수면 시안이다. 기존 시안과 같은 화면을 수정할 때는 원본의 해당 화면과 실제 브라우저 결과를 먼저 비교한다.

```powershell
cd frontend
npm ci
npm run dev
```

기본 로컬 주소는 `http://127.0.0.1:3200/`이다. `npm run build`로 타입을 검사하고 `dist/`를 생성한다. `.env.local`의 `KOKTELO_API_TARGET`으로 연결 대상을 지정할 수 있다. 기본값은 `http://localhost:8080`이다.

- `npm run dev` · Vite 프록시가 `/api`를 백엔드로 넘긴다(같은 출처, CORS 불필요). Vercel 배포도 `vercel.json` rewrites로 같은 도메인이다.
- `npm run dev:cors` · 교차 출처(CORS) 시연. 화면(3200)이 API(`http://127.0.0.1:8080`, `.env.local`의 `KOKTELO_CORS_API_ORIGIN`으로 변경)를 직접 부른다. 백엔드 `.env`에 `KOKTELO_CORS_ALLOWED_ORIGINS=http://127.0.0.1:3200`이 있어야 한다.

화면은 백엔드 응답으로 콘텐츠와 권한을 결정한다. 서버가 꺼져 있으면 조회 오류와 재시도 조작을 표시한다. 커뮤니티·도감·재료의 기본 레이아웃, 로그인·회원가입 폼, 기기 테마는 로컬에서 확인할 수 있다. 로그인·문의 처리·관리자 화면의 실제 데이터는 백엔드 연결 후 확인한다. [백엔드 데이터 연동 계약](API-CONTRACT.md)

가입·로그인은 `accessToken`과 `user`를 응답으로 받는다. API 요청은 메모리에 있는 액세스 JWT를 Bearer 헤더에 보내고, 새로고침과 토큰 만료 시에는 갱신 쿠키로 `POST /auth/refresh`를 호출한다. 현재 서버 세션 방식의 백엔드에서 실제 회원 기능을 사용하려면 JWT 계약을 먼저 반영해야 한다.

## 코드 위치

- `src/app` · 라우팅, 사용자 셸, 주 메뉴
- `src/features` · 커뮤니티, 도감·재료, 계정, 문의, 운영
- `src/shared` · API 호출과 타입, 테마, 공통 조작과 요청 상태
- `src/design` · 수면 시안의 원본 유리 컴포넌트, 모션, 토큰과 화면 스타일
- `src/styles` · 제품 공통 스타일, 운영 화면 및 API 상태 표시

## 수면 시안과 제품 연결

`src/design/waterline`의 `theme.css`, `controls.css`, `navigation.css`, `refine.css`, `tint.css`는 수면 시안의 동일 이름 파일을 가져온 것이다. 유리, 모션, 품질 모드와 토큰의 원본은 `../page_disign/frontend/src/design-system`에 있다. 제품에 필요한 추가 배치 규칙은 `product.css`에 둔다. `WaterlineNav`와 `FilterMenu`의 동작은 수면 시안에서 가져왔고, `FilterMenu`는 제품 API와 URL에 저장할 값과 화면에 표시할 이름을 구분한다.

커뮤니티는 `/`에서 열리고, 도감 오른쪽 상단에 공식 도감과 유저 레시피 전환이 있다. 기존 선택값에 따라 `/api`에 요청한다. 수면 시안의 모의 데이터는 원본 시안에서 사용한다.

## 원본 사진 출처

아래 `src/assets` 파일은 시안에서 사용한 TheCocktailDB의 사진이다. 원본 JPG를 로컬에 저장해 사용한다. 저널과 도감은 API 응답에 사진이 있을 때 해당 사진을 사용하고, 조회 전이나 결과가 없을 때 원본 표지 사진을 사용한다.

- `reference-negroni.jpg` · 바 저널. [TheCocktailDB Negroni](https://www.thecocktaildb.com/drink/11003-negroni-cocktail)
- `reference-mojito.jpg` · 칵테일 도감. [TheCocktailDB Mojito](https://www.thecocktaildb.com/drink/11000-mojito-cocktail)
- `reference-dry-martini.jpg` · 로그인. [TheCocktailDB Dry Martini](https://www.thecocktaildb.com/drink/11005-dry-martini-cocktail)
