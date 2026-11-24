import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * 콕텔로 사이트 — 수면 디자인 (ADR-019). 디자인 실험 사이트(frontend/lab)를 대신한다.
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
    outDir: path.resolve(here, '../../output/site/dist'),
    emptyOutDir: true,
  },
})
