# Koktelo UI 비교 실험실

D-012 GPT 조형 시안3개: http://127.0.0.1:3002/art.html — G1 비율의 모빌, G2 이름의 감광판, G3 접힌 수행면. 같은 독립 빌드가 두 HTML 진입점을 만든다. 제품 확정안은 아니며 D-012에서 Claude 후보와 토론한다.

GPT A~D의 여섯 요소를 실제로 조작하는 독립 페이지다. Claude 작업 중인 스타일 가이드/ElementsLab과 분리했다.

- 두 후보 비교: 섹션·즐겨찾기·저장·테마 상태 공유.
- 한 후보: 섹션 렌즈와 스위치 손잡이에 공용 GlassNav/GlassLens 적용.
- 품질·동작 감소, 성공/실패/재시도, 원안 이미지 dialog와 초점 복귀.
- 데이터는 화면 안의 시연 상태이며 API/실제 사용자 저장이 아니다.
- 원안 네 장은 프로젝트 `output/imagegen/` 파일을 참조한다.

프로젝트 루트에서 독립 빌드:

```powershell
node frontend/scripts/build-ui-compare.mjs
```

`frontend/`에서 비교 사이트 실행:

```powershell
node node_modules/vite/bin/vite.js preview --outDir ../output/ui-compare/dist --host 127.0.0.1 --port 3002 --strictPort
```

로컬 주소: http://127.0.0.1:3002/

정적 산출물은 저장소 루트의 `output/ui-compare/dist/`에 둔다. `src/` 안에 빌드하면 전체 ESLint가 생성 JS를 검사하므로 사용하지 않는다.

디자인 재평가(2026-11-19): A~D는 상태·재질 비교 표본으로 보존하며, 독창성을 입증한 최종 디자인 후보로 보지 않는다. 콘텐츠와의 관계 및 전환 구조를 먼저 설계하는 새 제안 기준은 `docs/collab/debates/assets/D-011/gpt-reference-study.md`에 기록했다.

개발 중에는 기존 Vite 서버의 `/src/features/dev/gpt-compare/index.html`에서 HMR 사용 가능. 주 앱 라우터/진입점/의존성은 변경하지 않았다. 스타일은 비교용 잠정안이며 제품 기본 토큰을 확정하거나 변경하지 않는다. 사용자가 로컬 사이트만 사용하기로 선택했으므로 외부 업로드/배포는 진행하지 않는다.
