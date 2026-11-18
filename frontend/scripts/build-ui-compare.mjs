import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const root = path.join(frontend, 'src/features/dev/gpt-compare')
// Vite가 비우는 출력은 이 실험실의 고정 dist 디렉터리로만 제한한다.
await build({
  configFile: path.join(frontend, 'vite.config.ts'),
  root,
  base: './',
  build: { outDir: path.join(root, 'dist'), emptyOutDir: true },
})
