import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * 콕텔로 디자인 비교 사이트 (ADR-018) — 제품 앱(frontend/src)과 별도로 뜨는 시험 사이트.
 *   index.html    디자인 실험 사이트: 콕텔로 화면 UI (기능 없음). 사이트 안 "디자인" 페이지(#/design)에서
 *                 디자인 패턴을 고르면 사이트 전체가 바뀐다.
 *   compare.html  나란히 비교 도구: 두 디자인을 같은 페이지 · 폭으로 나란히 (사이트를 iframe으로 띄운다)
 * 의존성은 frontend/node_modules를 그대로 쓰고, 디자인 시스템은 @ds로 가져온다.
 */
const here = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: here,
  plugins: [react()],
  resolve: { alias: { '@ds': path.resolve(here, '../src/design-system') } },
  server: { port: 3100, strictPort: true },
  preview: { port: 3101 },
  build: {
    outDir: path.resolve(here, '../../output/lab/dist'),
    emptyOutDir: true,
    rollupOptions: { input: { index: path.join(here, 'index.html'), compare: path.join(here, 'compare.html') } },
  },
})
