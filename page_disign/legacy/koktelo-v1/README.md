# Koktelo v1 (참고용 원본)

웹프론트엔드실습 프로젝트 원본 소스. **읽기 전용** — 수정하지 않는다.

- 용도: v2 이식 기준(`docs/V1_PARITY.md`, T-0003), 동작 · 문구 참고
- 제외한 파일: `.env`(Gemini API 키), `package-lock.json`, `pnpm-lock.yaml`, 에디터 워크스페이스 파일
- 이 폴더는 빌드 · 실행 대상이 아니다. 루트 워크스페이스에 포함하지 않는다.

v1 구조 요약: React 18 + Vite + React Router 6, `src/api/`(cocktail · meal · gemini), `src/context/AuthContext`(localStorage 인증), `src/pages/`(Home · Encyclopedia · Recommend · Favorites · Login · Signup).
