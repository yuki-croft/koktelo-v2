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
  DynamicScheme,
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

/**
 * D-009 비교 후보 "조용한 바탕" (토론 중) — `<html data-surface="warm|gray">`.
 * 강조색(primary · tertiary)은 확정 스킴 그대로 두고, 바탕을 만드는 중립 팔레트와 secondary의 채도만 낮춘다.
 * 확정 Fidelity는 중립 채도가 시드의 1/8(약 9)이라 바탕 · 패널 · 선택 칸이 모두 살구색을 띤다.
 *   warm  따뜻한 종이: 채도 1 (톤 98 바탕은 #fef8f6로 거의 그대로, 패널 · 선택 칸에서 차이가 난다)
 *   gray  무채색: 채도 0 (사진 외 색이 전부 사라지는 극단 — 비교 기준)
 */
const QUIET = {
  warm: { neutral: 1, neutralVariant: 3, secondary: 8 },
  gray: { neutral: 0, neutralVariant: 0, secondary: 0 },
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
  if (name in QUIET) return quietScheme(QUIET[name], isDark)
  const SchemeClass = CANDIDATES[name]
  return new SchemeClass(seedHct, isDark, 0)
}

function quietScheme(chroma, isDark) {
  const base = scheme(PROVISIONAL, isDark)
  const hue = base.neutralPalette.hue
  return new DynamicScheme({
    sourceColorHct: seedHct,
    variant: base.variant,
    contrastLevel: 0,
    isDark,
    primaryPalette: base.primaryPalette,
    secondaryPalette: TonalPalette.fromHueAndChroma(base.secondaryPalette.hue, chroma.secondary),
    tertiaryPalette: base.tertiaryPalette,
    neutralPalette: TonalPalette.fromHueAndChroma(hue, chroma.neutral),
    neutralVariantPalette: TonalPalette.fromHueAndChroma(hue, chroma.neutralVariant),
  })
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

// ---- 글래스 재질별 틴트 불투명도 (D-004) ----
// 글래스 위 글자가 '가장 나쁜 배경'(검정 · 흰색 둘 다) 위에서도 4.5:1을 넘는 최소 틴트를 계산하고,
// 재질마다 정한 하한(보이는 느낌)과 비교해 큰 값을 쓴다. 브라우저 합성처럼 감마 sRGB에서 섞는다.
const GLASS_MARGIN = 0.04
const GLASS = {
  nav: {
    label: '탐색(bar · dock)',
    tint: (c, dark) => (dark ? c.surfaceContainer : c.surfaceBright),
    text: (c) => c.onSurface,
    floor: 0.5,
  },
  sheet: {
    label: '시트',
    tint: (c, dark) => (dark ? c.surfaceContainerHigh : c.surfaceBright),
    text: (c) => c.onSurface,
    floor: 0.8,
  },
  // 아이콘 전용 — 비텍스트 대비 3:1 (WCAG 1.4.11). 글자가 든 칩은 글래스가 아니라 불투명 배지 (D-004)
  control: {
    label: '사진 위 아이콘 컨트롤(3:1)',
    tint: (c, d, f) => f.light,
    text: (c, d, f) => f.onLight,
    target: 3,
    floor: 0.4,
  },
  action: {
    label: '주 행동(FAB)',
    tint: (c) => c.primaryContainer,
    text: (c) => c.onPrimaryContainer,
    floor: 0.55,
  },
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const wcag = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const over = (tint, bg, a) => tint.map((t, i) => a * t + (1 - a) * bg[i])

function minGlassAlpha(tintHex, textHex, target = 4.5) {
  const tint = rgb(tintHex)
  const text = lum(rgb(textHex))
  for (let step = 0; step <= 100; step += 1) {
    const a = step / 100
    const worst = Math.min(
      wcag(lum(over(tint, [0, 0, 0], a)), text),
      wcag(lum(over(tint, [255, 255, 255], a)), text),
    )
    if (worst >= target) return a
  }
  return 1
}

function fixedColors(name) {
  const neutral = scheme(name, false).neutralPalette
  return { light: hexFromArgb(neutral.tone(98)), onLight: hexFromArgb(neutral.tone(10)) }
}

function glassAlphas(name, isDark) {
  const c = roleColors(scheme(name, isDark))
  const f = fixedColors(name)
  const out = {}
  for (const [key, m] of Object.entries(GLASS)) {
    const min = minGlassAlpha(m.tint(c, isDark, f), m.text(c, isDark, f), m.target)
    out[key] = { min, applied: Math.min(1, Math.max(min + GLASS_MARGIN, m.floor)) }
  }
  return out
}

function glassVars(name, isDark) {
  const f = fixedColors(name)
  const vars = { '--kt-fixed-light': f.light, '--kt-fixed-on-light': f.onLight }
  for (const [key, { applied }] of Object.entries(glassAlphas(name, isDark))) {
    vars[`--kt-glass-alpha-${key}`] = `${Math.round(applied * 100)}%`
  }
  return vars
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
      ...glassVars(PROVISIONAL, false),
      ...extendedColors('light'),
    }),
    block(':root[data-theme="dark"]', {
      'color-scheme': 'dark',
      ...cssVars(PROVISIONAL, true),
      ...glassVars(PROVISIONAL, true),
      ...extendedColors('dark'),
    }),
  ]
  for (const name of Object.keys(CANDIDATES)) {
    if (name === PROVISIONAL) continue
    parts.push(`/* 비교 후보: ${name} (D-001 결론 후 삭제) */`)
    parts.push(
      block(`:root[data-scheme="${name}"]`, { ...cssVars(name, false), ...glassVars(name, false) }),
    )
    parts.push(
      block(`:root[data-scheme="${name}"][data-theme="dark"]`, {
        ...cssVars(name, true),
        ...glassVars(name, true),
      }),
    )
  }
  // 바탕만 바꾸는 후보라 data-scheme(스킴 전체)과 별개 속성. 어두운 테마 블록이 뒤에 와야 이긴다
  for (const [name, chroma] of Object.entries(QUIET)) {
    parts.push(`/* D-009 비교 후보: 조용한 바탕 ${name} ${JSON.stringify(chroma)} (토론 중) */`)
    parts.push(
      block(`:root[data-surface="${name}"]`, {
        ...cssVars(name, false),
        ...glassVars(name, false),
      }),
    )
    parts.push(
      block(`:root[data-surface="${name}"][data-theme="dark"]`, {
        ...cssVars(name, true),
        ...glassVars(name, true),
      }),
    )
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
  for (const name of [...Object.keys(CANDIDATES), ...Object.keys(QUIET)]) {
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
  rows.push(
    '\n글래스 재질별 틴트 — 최소 = 검정 · 흰 배경 둘 다에서 글자 4.5:1(아이콘 전용은 3:1)을 넘는 불투명도, 적용 = max(최소 + 4%p, 재질 하한)\n',
  )
  const names = [...Object.keys(CANDIDATES), ...Object.keys(QUIET)]
  rows.push(`| 재질 | 하한 | ${names.flatMap((n) => [`${n} light`, `${n} dark`]).join(' | ')} |`)
  rows.push(`|---|---|${names.flatMap(() => ['---', '---']).join('|')}|`)
  for (const [key, m] of Object.entries(GLASS)) {
    const cells = names.flatMap((n) =>
      [false, true].map((d) => {
        const g = glassAlphas(n, d)[key]
        return `${Math.round(g.min * 100)} → ${Math.round(g.applied * 100)}%`
      }),
    )
    rows.push(`| ${m.label} | ${Math.round(m.floor * 100)}% | ${cells.join(' | ')} |`)
  }
  return rows.join('\n')
}

if (process.argv.includes('--report')) {
  console.log(report())
} else {
  const out = join(dirname(fileURLToPath(import.meta.url)), 'color.css')
  writeFileSync(out, buildCss())
  console.log(`color.css 생성: ${out}`)
  const springOut = join(dirname(fileURLToPath(import.meta.url)), 'spring.css')
  writeFileSync(springOut, await buildSpringCss())
  console.log(`spring.css 생성: ${springOut}`)
}

/**
 * 스프링 이징 — motion/spring.ts의 M3 스프링을 CSS linear()로 (D-006 잠정).
 * 이 이징은 거리와 무관한 0→1 전환용이다. 위치를 이어받아야 하는 이동(렌즈)은 JS가 같은 스프링으로 키프레임을 만든다.
 */
async function buildSpringCss() {
  const { SPRINGS, springEasing } = await import('../motion/spring.ts')
  const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
  const lines = [
    '/* 생성 파일 — 직접 수정 금지. npm run tokens (src/design-system/tokens/generate.mjs ← motion/spring.ts) */',
    '/* M3 Expressive · Standard 스프링을 CSS linear()로. 짝: --kt-motion-spring-<이름> + -duration */',
    ':root {',
  ]
  for (const [name, spring] of Object.entries(SPRINGS)) {
    const { easing, duration } = springEasing(spring)
    lines.push(`  /* stiffness ${spring.stiffness} · damping ${spring.damping} */`)
    lines.push(`  --kt-motion-spring-${kebab(name)}: ${easing};`)
    lines.push(`  --kt-motion-spring-${kebab(name)}-duration: ${duration}ms;`)
  }
  lines.push('}', '')
  return lines.join('\n')
}
