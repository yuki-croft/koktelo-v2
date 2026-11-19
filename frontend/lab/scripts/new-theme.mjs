// 새 구조 후보 뼈대 만들기 (ADR-018)
//   npm run lab:new -- gpt-mobile "비율의 모빌"
// 만드는 것: src/themes/<id>/{Shell.tsx, index.ts, theme.css} + registry.ts에 한 줄 추가
// 이미 있는 폴더는 덮어쓰지 않는다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , id, name = id] = process.argv
const lab = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

if (!id || !/^(claude|gpt)-[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
  console.error('사용법: npm run lab:new -- <claude|gpt>-<영문 소문자 이름> "<후보 이름>"')
  process.exit(1)
}

const dir = path.join(lab, 'src/themes', id)
if (existsSync(dir)) {
  console.error(`이미 있습니다: ${path.relative(lab, dir)}`)
  process.exit(1)
}

const author = id.startsWith('gpt-') ? 'gpt' : 'claude'
const pascal = id
  .split('-')
  .map((part) => part[0].toUpperCase() + part.slice(1))
  .join('')
const camel = pascal[0].toLowerCase() + pascal.slice(1)
const prefix = id.split('-').slice(1).join('').slice(0, 3)

mkdirSync(dir, { recursive: true })

writeFileSync(
  path.join(dir, 'Shell.tsx'),
  `import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { NAV } from '../../site/nav'

/**
 * ${name} — 사이트 골격. 내비 위치 · 머리 · 바닥 · 본문 폭을 여기서 정한다.
 * 유리가 필요하면 @ds/glass의 Glass · GlassNav만 쓴다 (backdrop-filter 직접 금지).
 */
export function ${pascal}Shell({ children }: { children: ReactNode }) {
  return (
    <div className="${prefix}-site">
      <header className="${prefix}-head">
        <Link className="${prefix}-mark" to="/">
          콕텔로
        </Link>
        <nav className="${prefix}-nav" aria-label="주 메뉴">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="${prefix}-link">
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main>{children}</main>
    </div>
  )
}
`,
)

writeFileSync(
  path.join(dir, 'theme.css'),
  `/* ${name} (${id}) — 모든 규칙은 이 블록 안에서만 (다른 후보로 새지 않게) */
:root[data-lab-theme='${id}'] {
  /* 기본 화면이 쓰는 조절 값 — 디자인 조정 패널에서 고른 값을 여기에 붙여 넣는다 */
  --k-radius-photo: var(--md-sys-shape-corner-medium);
  --k-gap: clamp(48px, 7vw, 88px);
  --k-max: 1200px;

  & .${prefix}-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 24px;
    max-width: var(--k-max);
    margin-inline: auto;
    padding: 8px var(--k-gutter);
  }

  & .${prefix}-mark,
  & .${prefix}-link {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    text-decoration: none;
  }

  & .${prefix}-mark {
    font: var(--kt-font-title-large);
  }

  & .${prefix}-nav {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }

  & .${prefix}-link {
    font: var(--kt-font-label-large);
    color: var(--md-sys-color-on-surface-variant);
  }

  & .${prefix}-link[aria-current='page'] {
    color: var(--md-sys-color-on-surface);
  }

  /* 기본 화면 다시 그리기 예: & .k-card-name { … } — 고정 클래스 목록은 src/site/kit.tsx · screens/ */
}
`,
)

writeFileSync(
  path.join(dir, 'index.ts'),
  `import type { LabTheme } from '../../site/theme'
import { ${pascal}Shell } from './Shell'
import './theme.css'

export const ${camel}: LabTheme = {
  id: '${id}',
  name: '${name.replace(/'/g, "\\'")}',
  author: '${author}',
  origin: '(채우기) 출처 원리 — 작가 · 운동 · 디자인 원리 한 줄',
  structure: '(채우기) 기준선과 구조가 어떻게 다른가 — 내비 위치 · 홈 순서 · 목록 · 상세',
  nav: '(채우기) 골격 한 줄 — 내비가 어디에 어떤 모양으로',
  // 페이지 구조 — 디자인 페이지 "구조 바꿔 보기"에서 골라 "구조 복사"한 조각을 붙인다 (site/layout.ts 선택지)
  layout: {},
  glass: '(채우기) 리퀴드 글래스를 어디에 쓰나, 뺐다면 이유',
  removed: '(채우기) 덜어낸 것',
  risk: '(채우기) 실패 조건',
  Shell: ${pascal}Shell,
  // 구조를 통째로 바꿀 화면만: screens: { home: MyHome, detail: MyDetail },
}
`,
)

const registryPath = path.join(lab, 'src/themes/registry.ts')
let registry = readFileSync(registryPath, 'utf8')
const lastImport = [...registry.matchAll(/^import .*$/gm)].pop()
if (!lastImport || lastImport.index === undefined) throw new Error('registry.ts의 import를 찾지 못했습니다')
const insertAt = lastImport.index + lastImport[0].length
registry = `${registry.slice(0, insertAt)}\nimport { ${camel} } from './${id}'${registry.slice(insertAt)}`
registry = registry.replace(/export const THEMES: LabTheme\[\] = \[([^\]]*)\]/, (_, list) => `export const THEMES: LabTheme[] = [${list.trim()}, ${camel}]`)
writeFileSync(registryPath, registry)

console.log(`만들었습니다: src/themes/${id}/ (Shell.tsx · index.ts · theme.css) + registry.ts 등록`)
console.log(`확인: npm run lab → 후보 버튼 "${name}"`)
