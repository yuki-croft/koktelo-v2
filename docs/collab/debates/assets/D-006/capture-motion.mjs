// D-006 근거 재현: /dev/style 글래스 실험대 "모션" 장면을 헤드리스 Edge(별도 임시 프로필)로 띄우고
// Web Animations를 멈춘 채 시간을 옮겨 가며(결정적) 내비 렌즈 · 스위치 손잡이 프레임과 품질 × 테마 정지 화면을 찍는다.
// 사용: cd frontend && npm run dev (3000) 후  node capture-motion.mjs <출력폴더> <임시프로필폴더>
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , outDir, profile, base = 'http://localhost:3000'] = process.argv
mkdirSync(outDir, { recursive: true })
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9336
const proc = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets = []
for (let i = 0; i < 40 && !targets.some((t) => t.type === 'page'); i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
const logs = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
  if (m.method === 'Runtime.consoleAPICalled') logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`)
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 500))
  return res.result?.result?.value
}
const shot = async (clip) => (await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 }, captureBeyondViewport: true })).result.data

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1000, deviceScaleFactor: 1, mobile: false })

async function open(quality, theme) {
  await send('Page.navigate', { url: `${base}/dev/style` })
  await sleep(1500)
  await evaluate(`localStorage.setItem('kt.quality', '${quality}'); localStorage.setItem('kt.theme', '${theme}'); true`)
  await send('Page.navigate', { url: `${base}/dev/style` })
  await sleep(2500)
  return evaluate(`(async () => {
    const scene = document.querySelector('[data-scene]')
    scene.scrollIntoView({ block: 'center' })
    await Promise.all([...scene.querySelectorAll('img')].map((i) => i.decode().catch(() => {})))
    await new Promise((r) => setTimeout(r, 600))
    const r = scene.getBoundingClientRect()
    return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height,
      quality: document.documentElement.dataset.quality,
      glass: scene.querySelectorAll('[data-variant]').length, refract: scene.querySelectorAll('[data-refract]').length }
  })()`)
}

// 클릭 → 모든 애니메이션 멈춤 → 시간별로 찍기
async function sequence(name, clickSelector, clipOf, times) {
  const frames = []
  await evaluate(`(async () => { document.querySelector(${JSON.stringify(clickSelector)}).click(); await new Promise((r) => setTimeout(r, 0)); document.getAnimations().forEach((a) => a.pause()); return document.getAnimations().length })()`)
  for (const t of times) {
    await evaluate(`(async () => {
      document.getAnimations().forEach((a) => { a.currentTime = ${t} })
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      return true
    })()`)
    const info = await evaluate(`(() => {
      const fe = [...document.querySelectorAll('feDisplacementMap')].map((f) => f.getAttribute('scale')).join('/')
      const lens = [...document.querySelectorAll('[data-scene] span[aria-hidden][style*="transform"]')].map((l) => getComputedStyle(l).transform).join(' | ')
      return fe + ' ' + lens
    })()`)
    frames.push({ t, data: await shot(clipOf), info })
  }
  await evaluate(`(() => { document.getAnimations().forEach((a) => a.finish()); return true })()`)
  await sleep(300)
  return { name, frames }
}

async function strip(file, title, frames, cols) {
  const frameId = (await send('Page.getFrameTree')).result.frameTree.frame.id
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#1d1b1a;color:#eee;font:600 13px/1.3 'Malgun Gothic',system-ui}main{padding:12px;width:max-content}h1{font-size:14px;margin:0 0 10px}div.g{display:grid;grid-template-columns:repeat(${cols},auto);gap:8px}figure{margin:0}figcaption{margin-bottom:4px}img{display:block}</style><main><h1>${title}</h1><div class="g">${frames.map((f) => `<figure><figcaption>${f.label ?? `${f.t}ms`}</figcaption><img src="data:image/png;base64,${f.data}"></figure>`).join('')}</div></main>`
  await send('Page.setDocumentContent', { frameId, html })
  await sleep(300)
  const size = await evaluate(`(async () => { await Promise.all([...document.images].map((i) => i.decode())); const m = document.querySelector('main').getBoundingClientRect(); return { width: Math.ceil(m.width), height: Math.ceil(m.height) } })()`)
  const res = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: 0, y: 0, ...size, scale: 1 }, captureBeyondViewport: true })
  writeFileSync(join(outDir, file), Buffer.from(res.result.data, 'base64'))
  console.log('strip', file, `${size.width}×${size.height}`)
}

// 1) liquid · light: 내비 렌즈 이동 (홈 → 내 정보) · 스위치
const scene = await open('liquid', 'light')
console.log('scene', JSON.stringify(scene))
const dockClip = await evaluate(`(() => { const r = document.querySelector('[data-scene] nav').getBoundingClientRect(); return { x: r.x + scrollX - 12, y: r.y + scrollY - 14, width: r.width + 24, height: r.height + 28 } })()`)
const T = [0, 33, 67, 100, 133, 167, 200, 250, 300, 400]
const nav = await sequence('nav', '[data-scene] nav button:nth-of-type(5)', dockClip, T)
nav.frames.forEach((f) => console.log('nav', f.t, f.info))

const navBack = await sequence('nav2', '[data-scene] nav button:nth-of-type(2)', dockClip, [0, 50, 100, 150, 200, 300])

const switchClip = await evaluate(`(() => { const r = document.querySelector('[role=switch]').getBoundingClientRect(); return { x: r.x + scrollX - 20, y: r.y + scrollY - 20, width: r.width + 40, height: r.height + 40 } })()`)
const sw = await sequence('switch', '[role=switch]', switchClip, [0, 33, 67, 100, 133, 167, 233, 400])
sw.frames.forEach((f) => console.log('switch', f.t, f.info))

// 2) 품질 × 테마 정지 화면
const rest = []
for (const [q, th] of [['liquid', 'light'], ['liquid', 'dark'], ['standard', 'light'], ['standard', 'dark'], ['lite', 'light'], ['lite', 'dark']]) {
  const s = await open(q, th)
  rest.push({ label: `${q} · ${th} · 글래스 ${s.glass} · 굴절 ${s.refract}`, data: await shot({ x: s.x, y: s.y, width: s.width, height: s.height }) })
  console.log('rest', q, th, s.quality, s.glass, s.refract)
}
await strip('nav-lens-liquid-light.jpg', '내비 렌즈 이동 · liquid · 라이트 (홈 → 내 정보, Web Animations 시간 고정 프레임)', nav.frames, 2)
await strip('nav-lens-liquid-light-back.jpg', '내비 렌즈 이동 · liquid · 라이트 (내 정보 → 도감)', navBack.frames, 2)
await strip('switch-thumb-liquid-light.jpg', '스위치 손잡이 · liquid · 라이트 (라이트 → 다크)', sw.frames, 4)
await strip('motion-scene-quality-theme.jpg', '모션 장면 정지 화면 · 품질 × 테마', rest, 2)

console.log('console:', logs.filter((l) => !l.includes('[vite]') && !l.includes('MSW')).slice(0, 20).join('\n'))
ws.close()
proc.kill()
