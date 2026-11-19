import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const root = path.join(frontend, 'src/features/dev/gpt-compare')
// 생성 JS가 frontend 전체 ESLint 대상에 섞이지 않도록 소스 트리 밖에 출력한다.
const outDir = path.resolve(frontend, '../output/ui-compare/dist')
await build({
  configFile: path.join(frontend, 'vite.config.ts'),
  root,
  base: './',
  build: {
    outDir,
    emptyOutDir: true,
    rollupOptions: {
      input: { index: path.join(root, 'index.html'), art: path.join(root, 'art.html') },
    },
  },
})
