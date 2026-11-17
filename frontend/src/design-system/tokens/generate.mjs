/**
 * M3 색 토큰 생성기 — 소유: Claude
 *   npm run tokens            → color.css 생성 (직접 수정 금지)
 *   npm run tokens -- --report → 후보 스킴별 대비 · 시드 보존 측정표 (토론 근거용, 마크다운)
 *
 * 토론 D-001 쟁점 1(색 체계)이 열려 있는 동안은 후보 스킴을 모두 생성한다.
 * 기본값(속성 없음)은 잠정안, `<html data-scheme="tonal-spot">` 처럼 바꿔 비교한다 (/dev/style).
 * 결론이 나면 CANDIDATES에서 채택안 하나만 남긴다.
 */
import { writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// mcu 0.4.0의 일부 파일이 확장자 없는 상대 import를 써서(번들러 전제) Node ESM에서 실패한다 → `.js`를 붙여 재시도
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      const relative = specifier.startsWith('./') || specifier.startsWith('../')
      if (error?.code === 'ERR_MODULE_NOT_FOUND' && relative && !specifier.endsWith('.js')) {
        return next(`${specifier}.js`, context)
      }
      throw error
    }
  },
})

const {
  argbFromHex,
  Contrast,
  hexFromArgb,
  Hct,
  MaterialDynamicColors,
  SchemeFidelity,
  SchemeTonalSpot,
  SchemeVibrant,
  TonalPalette,
} = await import('@material/material-color-utilities')

const SEED = '#FF791B' // v1 브랜드 오렌지 (D-001 쟁점 1)
const PROVISIONAL = 'fidelity'
const CANDIDATES = {
  fidelity: SchemeFidelity,
  'tonal-spot': SchemeTonalSpot,
  vibrant: SchemeVibrant,
}

// prettier-ignore
const ROLES = [
  'background', 'onBackground', 'surface', 'surfaceDim', 'surfaceBright',
  'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest', 'onSurface', 'surfaceVariant',
  'onSurfaceVariant', 'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface',
  'shadow', 'scrim', 'surfaceTint',
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'inversePrimary',
  'primaryFixed', 'primaryFixedDim', 'onPrimaryFixed', 'onPrimaryFixedVariant',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'secondaryFixed', 'secondaryFixedDim', 'onSecondaryFixed', 'onSecondaryFixedVariant',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'tertiaryFixed', 'tertiaryFixedDim', 'onTertiaryFixed', 'onTertiaryFixedVariant',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
]

/**
 * 프로젝트 확장 색 (HCT 색상각 · 채도). D-001 쟁점 2.
 * 역할 색은 color/on/container/on-container 4종, 그래픽 색은 color/container 2종.
 */
const EXTENDED = {
  expert: { hue: 300, chroma: 44, kind: 'role' }, // 전문가: 보라
  community: { hue: 190, chroma: 40, kind: 'role' }, // 커뮤니티: 청록
  official: { hue: 260, chroma: 30, kind: 'role' }, // 공식: 차분한 파랑
  rating: { hue: 80, chroma: 70, kind: 'graphic' }, // 별점: 호박색
  'flavor-sweet': { hue: 350, chroma: 56, kind: 'graphic' },
  'flavor-sour': { hue: 115, chroma: 60, kind: 'graphic' },
  'flavor-bitter': { hue: 60, chroma: 24, kind: 'graphic' },
  'flavor-strength': { hue: 25, chroma: 64, kind: 'graphic' },
  'flavor-fizz': { hue: 220, chroma: 44, kind: 'graphic' },
  'flavor-creamy': { hue: 75, chroma: 20, kind: 'graphic' },
  'flavor-fruity': { hue: 45, chroma: 64, kind: 'graphic' },
  'flavor-herbal': { hue: 145, chroma: 44, kind: 'graphic' },
}

// 톤: 역할 색은 M3 primary 규칙, 그래픽 색은 표면 대비 3:1 이상(WCAG 1.4.11)이 나오는 톤
const TONES = {
  light: { role: [40, 100, 90, 10], graphic: [50, 90] },
  dark: { role: [80, 20, 30, 90], graphic: [75, 30] },
}
const RATING_TONE = { light: 60, dark: 80 } // 별 채움: 노랑 계열은 톤 50에서 탁해져 60/80 사용

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
const dyn = new MaterialDynamicColors()
const seedHct = Hct.fromInt(argbFromHex(SEED))

function scheme(name, isDark) {
  const SchemeClass = CANDIDATES[name]
  return new SchemeClass(seedHct, isDark, 0)
}

function roleColors(s) {
  return Object.fromEntries(ROLES.map((r) => [r, hexFromArgb(dyn[r]().getArgb(s))]))
}

function extendedColors(mode) {
  const out = {}
  for (const [name, { hue, chroma, kind }] of Object.entries(EXTENDED)) {
    const p = TonalPalette.fromHueAndChroma(hue, chroma)
    if (kind === 'role') {
      const [c, on, cont, onCont] = TONES[mode].role
      out[`--kt-color-${name}`] = hexFromArgb(p.tone(c))
      out[`--kt-color-on-${name}`] = hexFromArgb(p.tone(on))
      out[`--kt-color-${name}-container`] = hexFromArgb(p.tone(cont))
      out[`--kt-color-on-${name}-container`] = hexFromArgb(p.tone(onCont))
    } else {
      const [c, cont] = TONES[mode].graphic
      const tone = name === 'rating' ? RATING_TONE[mode] : c
      out[`--kt-color-${name}`] = hexFromArgb(p.tone(tone))
      out[`--kt-color-${name}-container`] = hexFromArgb(p.tone(cont))
    }
  }
  return out
}

function block(selector, vars) {
  const lines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`)
  return `${selector} {\n${lines.join('\n')}\n}\n`
}

function cssVars(name, isDark) {
  const colors = roleColors(scheme(name, isDark))
  return Object.fromEntries(
    Object.entries(colors).map(([role, hex]) => [`--md-sys-color-${kebab(role)}`, hex]),
  )
}

function buildCss() {
  const parts = [
    `/* 생성 파일 — 직접 수정 금지. npm run tokens (src/design-system/tokens/generate.mjs) */`,
    `/* seed ${SEED} · 잠정 스킴 ${PROVISIONAL} · 후보 ${Object.keys(CANDIDATES).join(', ')} (D-001) */\n`,
    block(':root', {
      'color-scheme': 'light',
      ...cssVars(PROVISIONAL, false),
      ...extendedColors('light'),
    }),
    block(':root[data-theme="dark"]', {
      'color-scheme': 'dark',
      ...cssVars(PROVISIONAL, true),
      ...extendedColors('dark'),
    }),
  ]
  for (const name of Object.keys(CANDIDATES)) {
    if (name === PROVISIONAL) continue
    parts.push(`/* 비교 후보: ${name} (D-001 결론 후 삭제) */`)
    parts.push(block(`:root[data-scheme="${name}"]`, cssVars(name, false)))
    parts.push(block(`:root[data-scheme="${name}"][data-theme="dark"]`, cssVars(name, true)))
  }
  return parts.join('\n')
}

// ---- 측정표 (--report) ----
const tone = (hex) => Hct.fromInt(argbFromHex(hex)).tone
const ratio = (a, b) => Contrast.ratioOfTones(tone(a), tone(b)).toFixed(2)

function report() {
  const rows = []
  rows.push(
    `seed ${SEED} — HCT h${seedHct.hue.toFixed(0)} c${seedHct.chroma.toFixed(0)} t${seedHct.tone.toFixed(0)}\n`,
  )
  rows.push(
    '| 스킴 | 테마 | primary | on-primary 대비 | primary-container | on-container 대비 | 컨테이너↔시드 (Δ톤/Δ채도) | primary↔surface 대비 | surface 채도 |',
  )
  rows.push('|---|---|---|---|---|---|---|---|---|')
  for (const name of Object.keys(CANDIDATES)) {
    for (const isDark of [false, true]) {
      const c = roleColors(scheme(name, isDark))
      const cont = Hct.fromInt(argbFromHex(c.primaryContainer))
      const surf = Hct.fromInt(argbFromHex(c.surface))
      rows.push(
        `| ${name} | ${isDark ? 'dark' : 'light'} | ${c.primary} | ${ratio(c.onPrimary, c.primary)} | ${c.primaryContainer} | ${ratio(c.onPrimaryContainer, c.primaryContainer)} | ${(cont.tone - seedHct.tone).toFixed(0)} / ${(cont.chroma - seedHct.chroma).toFixed(0)} | ${ratio(c.primary, c.surface)} | ${surf.chroma.toFixed(1)} |`,
      )
    }
  }
  rows.push('\n확장 색 — 표면(surface) 대비 (그래픽 3:1 · 텍스트 4.5:1 기준)\n')
  rows.push('| 토큰 | light | 대비 | dark | 대비 |')
  rows.push('|---|---|---|---|---|')
  const surfL = roleColors(scheme(PROVISIONAL, false)).surface
  const surfD = roleColors(scheme(PROVISIONAL, true)).surface
  const extL = extendedColors('light')
  const extD = extendedColors('dark')
  for (const key of Object.keys(extL).filter(
    (k) => !k.includes('-on-') && !k.endsWith('-container'),
  )) {
    rows.push(
      `| ${key} | ${extL[key]} | ${ratio(extL[key], surfL)} | ${extD[key]} | ${ratio(extD[key], surfD)} |`,
    )
  }
  return rows.join('\n')
}

if (process.argv.includes('--report')) {
  console.log(report())
} else {
  const out = join(dirname(fileURLToPath(import.meta.url)), 'color.css')
  writeFileSync(out, buildCss())
  console.log(`color.css 생성: ${out}`)
}
