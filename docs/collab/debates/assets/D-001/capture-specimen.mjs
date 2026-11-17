// D-001 #4 · #5 · #6 근거 재현: /dev/style?only=specimen 을 폭 · 비교안별로 찍고 줄 수 · 넘침 · 글꼴 전송량을 잰다.
// 사용: frontend 개발 서버(3000)를 띄운 뒤
//   node capture-specimen.mjs <출력폴더> <임시프로필폴더>
// 헤드리스 Edge(Chromium)를 별도 임시 프로필로 띄운다 — 사용자 브라우저 프로필은 건드리지 않는다.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , outDir, profile, base = 'http://localhost:3000'] = process.argv
mkdirSync(join(outDir, 'composite'), { recursive: true })
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9334
const proc = spawn(
  EDGE,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'],
  { stdio: 'ignore' },
)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let targets = []
for (let i = 0; i < 40 && !targets.some((t) => t.type === 'page'); i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
  } catch {
    await sleep(250)
  }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m)
    pending.delete(m.id)
  }
})
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id
    pending.set(i, r)
    ws.send(JSON.stringify({ id: i, method, params }))
  })
const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 400))
  return res.result?.result?.value
}

const VIEWPORTS = [
  { name: '360', width: 360, height: 800, scale: 1 },
  { name: '768', width: 768, height: 1024, scale: 1 },
  { name: '1280', width: 1280, height: 900, scale: 1 },
  // 1280×900 창을 200% 확대한 것과 같은 배치 = CSS 640×450 · 배율 2 (WCAG 1.4.4)
  { name: '1280z200', width: 640, height: 450, scale: 2 },
]
const VARIANTS = [
  { name: 'A', label: 'A 잠정안', attrs: {} },
  { name: '4B', label: '#4 B 시스템 글꼴', attrs: { 'data-font': 'system' } },
  { name: '5B', label: '#5 B M3 원값', attrs: { 'data-typeset': 'm3' } },
  { name: '6B', label: '#6 B 키움(카드 16)', attrs: { 'data-shape': 'round' } },
  { name: '6C', label: '#6 C 큰 사진 카드만 large', attrs: { 'data-shape': 'photo-large' } },
]
const PAGE = `${base}/dev/style?only=specimen`

const MEASURE = (attrs) => `(async () => {
  for (const [k, val] of Object.entries(${JSON.stringify(attrs)})) document.documentElement.setAttribute(k, val)
  await document.fonts.ready
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
  await new Promise((r) => setTimeout(r, 500))
  const root = document.querySelector('[data-specimen]')
  const r = root.getBoundingClientRect()
  // 단어 중간 줄바꿈: 줄이 바뀌는 지점의 앞 · 뒤 글자가 모두 글자 · 숫자면 (예: "은은|한")
  const wordChar = /[\\p{L}\\p{N}]/u
  const range = document.createRange()
  const midWordBreaks = (el) => {
    let count = 0
    let prevTop = null
    let prev = ''
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent
      for (let i = 0; i < t.length; i++) {
        range.setStart(n, i)
        range.setEnd(n, i + 1)
        const rect = range.getClientRects()[0]
        if (!rect) continue
        const top = Math.round(rect.top)
        if (prevTop !== null && top > prevTop + 2 && wordChar.test(prev) && wordChar.test(t[i])) count++
        prevTop = top
        prev = t[i]
      }
    }
    return count
  }
  const measures = [...root.querySelectorAll('[data-measure]')].map((el) => {
    const cs = getComputedStyle(el)
    return {
      name: el.dataset.measure,
      lines: Math.round(el.getBoundingClientRect().height / parseFloat(cs.lineHeight)),
      midWordBreaks: midWordBreaks(el),
      overflow: el.scrollWidth > el.clientWidth + 1,
      weight: cs.fontWeight,
      size: cs.fontSize,
      lineHeight: cs.lineHeight,
    }
  })
  const fonts = performance.getEntriesByType('resource').filter((e) => e.name.includes('.woff2'))
  return {
    rect: { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height },
    pageOverflowX: document.documentElement.scrollWidth > innerWidth,
    measures,
    fontFiles: fonts.length,
    fontKB: Math.round(fonts.reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0) / 1024),
    family: getComputedStyle(root.querySelector('h3')).fontFamily.split(',')[0].trim(),
  }
})()`

await send('Page.enable')
await send('Network.enable')
await send('Network.setCacheDisabled', { cacheDisabled: true })
await send('Page.navigate', { url: PAGE })
await sleep(2000)
await evaluate(
  `localStorage.setItem('kt.theme', 'light'); localStorage.setItem('kt.quality', 'standard'); localStorage.removeItem('kt.scheme'); true`,
)

const results = []
const shots = {}
for (const vp of VIEWPORTS) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: vp.scale,
    mobile: false,
  })
  for (const v of VARIANTS) {
    await send('Page.navigate', { url: PAGE })
    await sleep(1800)
    const info = await evaluate(MEASURE(v.attrs))
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { ...info.rect, scale: 1 },
      captureBeyondViewport: true,
    })
    writeFileSync(join(outDir, `${vp.name}-${v.name}.png`), Buffer.from(shot.result.data, 'base64'))
    shots[`${vp.name}-${v.name}`] = shot.result.data
    const { rect, ...rest } = info
    results.push({ viewport: vp.name, variant: v.name, height: Math.round(rect.height), ...rest })
    console.log(vp.name, v.name, 'h', Math.round(rect.height), 'fonts', info.fontFiles, `${info.fontKB}KB`, 'overflowX', info.pageOverflowX, info.family)
  }
}
writeFileSync(join(outDir, 'measure.json'), JSON.stringify(results, null, 2))

// 나란히 비교 이미지 (같은 폭 · 같은 데이터)
const COMPOSITES = [
  { file: 'd001-4-font-360', vp: '360', variants: ['A', '4B'] },
  { file: 'd001-4-font-1280', vp: '1280', variants: ['A', '4B'] },
  { file: 'd001-5-typeset-360', vp: '360', variants: ['A', '5B'] },
  { file: 'd001-5-typeset-1280', vp: '1280', variants: ['A', '5B'] },
  { file: 'd001-5-typeset-1280z200', vp: '1280z200', variants: ['A', '5B'] },
  { file: 'd001-6-shape-360', vp: '360', variants: ['A', '6B', '6C'] },
  { file: 'd001-6-shape-768', vp: '768', variants: ['A', '6B', '6C'] },
]
const frameId = (await send('Page.getFrameTree')).result.frameTree.frame.id
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false })
for (const c of COMPOSITES) {
  const where = c.vp === '1280z200' ? '1280 창 200% 확대' : `${c.vp}px`
  const cols = c.variants
    .map((vn) => {
      const label = VARIANTS.find((v) => v.name === vn).label
      return `<figure><figcaption>${label} · ${where}</figcaption><img src="data:image/png;base64,${shots[`${c.vp}-${vn}`]}"></figure>`
    })
    .join('')
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#e9e7e4;font:600 15px/1.4 'Malgun Gothic',system-ui}main{display:flex;gap:20px;padding:20px;align-items:flex-start;width:max-content}figure{margin:0;display:grid;gap:8px}img{display:block;outline:1px solid #b9b4ae}</style><main>${cols}</main>`
  await send('Page.setDocumentContent', { frameId, html })
  await sleep(400)
  const size = await evaluate(`(async () => {
    await Promise.all([...document.images].map((i) => i.decode()))
    document.querySelectorAll('img').forEach((i) => { i.style.width = i.naturalWidth + 'px' })
    const m = document.querySelector('main').getBoundingClientRect()
    return { width: Math.ceil(m.width), height: Math.ceil(m.height) }
  })()`)
  const shot = await send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 82,
    clip: { x: 0, y: 0, ...size, scale: 1 },
    captureBeyondViewport: true,
  })
  writeFileSync(join(outDir, 'composite', `${c.file}.jpg`), Buffer.from(shot.result.data, 'base64'))
  console.log('composite', c.file, `${size.width}×${size.height}`)
}
ws.close()
proc.kill()
