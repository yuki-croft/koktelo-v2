# Koktelo UI 비교 실험실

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
node node_modules/vite/bin/vite.js preview --outDir src/features/dev/gpt-compare/dist --host 127.0.0.1 --port 3002 --strictPort
```

로컬 주소: http://127.0.0.1:3002/

개발 중에는 기존 Vite 서버의 `/src/features/dev/gpt-compare/index.html`에서 HMR 사용 가능. 주 앱 라우터/진입점/의존성은 변경하지 않았다. 스타일은 비교용 잠정안이며 제품 기본 토큰을 확정하거나 변경하지 않는다. 배포 가능한 정적 빌드는 생성되지만 외부 업로드는 자동 승인 검토에서 거부돼 사용자 승인 전까지 진행하지 않는다.
