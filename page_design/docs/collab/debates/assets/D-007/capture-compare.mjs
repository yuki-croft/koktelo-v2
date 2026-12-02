// D-006 #3 렌즈 강도 A/B · D-004 독 가장자리 · Dense 시트 비교 촬영 (헤드리스 Edge, 애니메이션 시간 고정)
//   node compare-shots.mjs <출력폴더> <임시프로필> [base]
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , outDir, profile, base = 'http://localhost:3000'] = process.argv
mkdirSync(outDir, { recursive: true })
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9338
const proc = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets = []
for (let i = 0; i < 120 && !targets.some((t) => t.type === 'page'); i++) {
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
const shot = async (clip, scale = 1) => (await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale }, captureBeyondViewport: true })).result.data
const viewport = (width, height = 1000) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })

await send('Page.enable')
await send('Runtime.enable')

async function open(quality, theme, sceneLabel, picks = []) {
  await send('Page.navigate', { url: `${base}/dev/style` })
  await sleep(1200)
  await evaluate(`localStorage.setItem('kt.quality', '${quality}'); localStorage.setItem('kt.theme', '${theme}'); true`)
  await send('Page.navigate', { url: `${base}/dev/style` })
  await sleep(2200)
  for (const text of [sceneLabel, ...picks]) await pick(text)
  return evaluate(`(async () => {
    const scene = document.querySelector('[data-scene]')
    scene.scrollIntoView({ block: 'center' })
    await Promise.all([...scene.querySelectorAll('img')].map((i) => i.decode().catch(() => {})))
    await new Promise((r) => setTimeout(r, 700))
    const r = scene.getBoundingClientRect()
    return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height,
      quality: document.documentElement.dataset.quality, theme: document.documentElement.dataset.theme,
      trial: scene.dataset.glassTrial ?? '', feel: scene.dataset.feel,
      glass: scene.querySelectorAll('[data-variant]').length, refract: scene.querySelectorAll('[data-refract]').length }
  })()`)
}

async function pick(text) {
  const ok = await evaluate(`(async () => {
    const label = [...document.querySelectorAll('label')].find((l) => l.textContent.trim().startsWith(${JSON.stringify(text)}))
    if (!label) return false
    label.querySelector('input').click()
    await new Promise((r) => setTimeout(r, 50))
    return true
  })()`)
  if (!ok) throw new Error(`label not found: ${text}`)
}

const lensInfo = `(() => {
  const lens = document.querySelector('[data-scene] nav span[aria-hidden][style*="transform"]')
  const m = new DOMMatrix(getComputedStyle(lens).transform)
  const fe = [...document.querySelectorAll('feDisplacementMap')].map((f) => f.getAttribute('scale'))
  return 'x ' + m.e.toFixed(0) + ' · 가로 ×' + m.a.toFixed(3) + ' · 세로 ×' + m.d.toFixed(3) + ' · 굴절 ' + fe.join('/')
})()`

const pauseAll = `(async () => { await new Promise((r) => setTimeout(r, 0)); document.getAnimations().forEach((a) => a.pause()); return document.getAnimations().length })()`
const seek = (t) => `(async () => { document.getAnimations().forEach((a) => { a.currentTime = ${t} }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return true })()`
const finishAll = `(() => { document.getAnimations().forEach((a) => a.finish()); return true })()`
const navButton = (n) => `document.querySelector('[data-scene] nav button:nth-of-type(${n})')`

async function frames(clip, times, label) {
  const out = []
  for (const t of times) {
    await evaluate(seek(t))
    out.push({ label: `${label} · ${t}ms`, info: await evaluate(lensInfo), data: await shot(clip, 2) })
  }
  return out
}

async function strip(file, title, items, cols) {
  const frameId = (await send('Page.getFrameTree')).result.frameTree.frame.id
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#1d1b1a;color:#eee;font:600 13px/1.35 'Malgun Gothic',system-ui}main{padding:12px;width:max-content}h1{font-size:15px;margin:0 0 10px}div.g{display:grid;grid-template-columns:repeat(${cols},auto);gap:10px 8px}figure{margin:0}figcaption{margin-bottom:4px;max-width:520px}small{display:block;font-weight:400;color:#bbb}img{display:block}</style><main><h1>${title}</h1><div class="g">${items.map((f) => `<figure><figcaption>${f.label}${f.info ? `<small>${f.info}</small>` : ''}</figcaption><img src="data:image/png;base64,${f.data}" ${f.w ? `width="${f.w}"` : ''}></figure>`).join('')}</div></main>`
  await send('Page.setDocumentContent', { frameId, html })
  await sleep(300)
  const size = await evaluate(`(async () => { await Promise.all([...document.images].map((i) => i.decode())); const m = document.querySelector('main').getBoundingClientRect(); return { width: Math.ceil(m.width), height: Math.ceil(m.height) } })()`)
  const res = await send('Page.captureScreenshot', { format: 'jpeg', quality: (process.env.Q ? +process.env.Q : 80), clip: { x: 0, y: 0, ...size, scale: 1 }, captureBeyondViewport: true })
  writeFileSync(join(outDir, file), Buffer.from(res.result.data, 'base64'))
  console.log('strip', file, `${size.width}×${size.height}`, Math.round(res.result.data.length * 0.75 / 1024) + 'KB')
}

// ── D-006 #3: 렌즈 강도 A(calm) / B(vivid) — 같은 순서 · 같은 시각 ──
const lensItems = []
await viewport(900)
for (const [feelLabel, feelName] of process.env.ONLY === 'd007' ? [] : [['A 늘어남 18%', 'A 18%/20'], ['B 늘어남 28%', 'B 28%/24']]) {
  const s = await open('liquid', 'light', '모션 ·', [feelLabel])
  console.log('lens scene', JSON.stringify(s))
  const r = await evaluate(`(() => { const r = document.querySelector('[data-scene] nav').getBoundingClientRect(); return { x: r.x + scrollX - 10, y: r.y + scrollY - 12, width: r.width + 20, height: r.height + 24 } })()`)
  const T = [67, 133, 233]
  // 1) 한 칸: 홈 → 도감
  await evaluate(`(() => { ${navButton(2)}.click(); return true })()`); await evaluate(pauseAll)
  lensItems.push(...await frames(r, T, `${feelName} · 한 칸`)); await evaluate(finishAll); await sleep(250)
  // 2) 네 칸: 홈 → 내 정보 (먼저 홈으로)
  await evaluate(`(() => { ${navButton(1)}.click(); return true })()`); await sleep(50); await evaluate(finishAll); await sleep(250)
  await evaluate(`(() => { ${navButton(5)}.click(); return true })()`); await evaluate(pauseAll)
  lensItems.push(...await frames(r, T, `${feelName} · 네 칸`)); await evaluate(finishAll); await sleep(250)
  // 3) 역방향 연속: 내 정보 → 홈, 100ms에 다시 내 정보
  await evaluate(`(() => { ${navButton(1)}.click(); return true })()`); await evaluate(pauseAll); await evaluate(seek(100))
  await evaluate(`(() => { ${navButton(5)}.click(); return true })()`); await evaluate(pauseAll)
  lensItems.push(...await frames(r, T, `${feelName} · 역방향 연속(100ms에 되돌림)`)); await evaluate(finishAll); await sleep(250)
  // 4) 누름 → 놓으며 이동: 내 정보에서 추천을 200ms 누르고 있다가 놓음
  const c = await evaluate(`(() => { const b = ${navButton(3)}.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c.x, y: c.y })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c.x, y: c.y, button: 'left', clickCount: 1 })
  await evaluate(pauseAll); await evaluate(seek(200))
  lensItems.push({ label: `${feelName} · 누르고 있음(200ms)`, info: await evaluate(lensInfo), data: await shot(r, 2) })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c.x, y: c.y, button: 'left', clickCount: 1 })
  await evaluate(pauseAll)
  lensItems.push(...(await frames(r, [67, 133], `${feelName} · 놓으며 이동`)))
  await evaluate(finishAll); await sleep(250)
}
lensItems.forEach((f) => console.log(f.label, '|', f.info))
if (process.env.ONLY === 'lens') {
  await strip('d006-lens-feel-ab.jpg', 'D-006 #3 렌즈 강도 A(18%/20, 잠정) · B(28%/24) — liquid · 라이트 · 900px · 2배 · 시간 고정 프레임', lensItems, 3)
  ws.close(); proc.kill(); process.exit(0)
}

// ── D-004: 독 가장자리 현재 / 약하게 — 360px 홈 장면, 라이트 · 다크 ──
const dockItems = []
await viewport(360, 900)
for (const theme of process.env.ONLY === 'd007' ? [] : ['light', 'dark']) {
  for (const [edgeLabel, name] of [['현재 (베벨', '현재 (베벨 · 뜬 그림자)'], ['약하게', '약하게 (윗선만 · 가까운 그림자)']]) {
    const s = await open('liquid', theme, '홈 ·', [edgeLabel])
    const d = await evaluate(`(() => { const r = document.querySelector('[data-scene] nav').getBoundingClientRect(); return { x: r.x + scrollX - 10, y: r.y + scrollY - 14, width: r.width + 20, height: r.height + 28 } })()`)
    dockItems.push({ label: `${theme} · ${name}`, info: `장면 ${Math.round(s.width)}px · 글래스 ${s.glass} · 굴절 ${s.refract} · ${s.trial || '현재'}`, data: await shot({ x: s.x, y: s.y, width: s.width, height: s.height }) })
    dockItems.push({ label: `${theme} · ${name} — 독 2배`, info: '', data: await shot(d, 2) })
  }
}

// ── D-004: Dense 시트 32px / 12px / Solid — 같은 사진 · 같은 80% 틴트 · 같은 문장 ──
const sheetItems = []
await viewport(360, 900)
for (const theme of process.env.ONLY === 'd007' ? [] : ['light', 'dark']) {
  for (const [label, name] of [['Dense 80% · 블러 32px', '32px (현재)'], ['Dense 80% · 블러 12px', '12px'], ['Solid', 'Solid']]) {
    const s = await open('liquid', theme, '시트 ·', [label])
    const t = await evaluate(`(() => { const r = document.querySelector('[data-scene] [data-variant=sheet]').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height } })()`)
    sheetItems.push({ label: `${theme} · ${name}`, info: s.trial || 'sheet-blur-32', data: await shot({ x: s.x, y: s.y, width: s.width, height: s.height }) })
    sheetItems.push({ label: `${theme} · ${name} — 시트 2배`, info: '', data: await shot(t, 2), w: Math.round(t.width * 1.4) })
  }
}

// ── D-007: 카드 표현 A 상자 없음 / B 사진 위 글자 / C 편집형 목록 · 묶음 A 선 / B 여백 — 360px ──
const cardItems = []
const groupItems = []
await viewport(360, 1400)
for (const theme of ['light', 'dark']) {
  await open('liquid', theme, '모션 ·')
  for (const [label, name] of [['A 상자 없음', 'A 상자 없음 (잠정)'], ['B 사진 위 글자', 'B 사진 위 글자'], ['C 편집형 목록', 'C 편집형 목록']]) {
    await pick(label)
    const m = await evaluate(`(async () => { const el = document.querySelector('[data-specimen] [class*=specimenMain]'); el.scrollIntoView(); await Promise.all([...el.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); await new Promise((r) => setTimeout(r, 300)); const r = el.getBoundingClientRect(); return { x: r.x + scrollX - 8, y: r.y + scrollY - 8, width: r.width + 16, height: r.height + 16, over: document.documentElement.scrollWidth - innerWidth } })()`)
    cardItems.push({ label: `${theme} · ${name}`, info: `가로 넘침 ${m.over}px`, data: await shot(m) })
  }
  await pick('A 상자 없음')
  for (const [label, name] of [['A 위 가는 선', 'A 위 가는 선 (잠정)'], ['B 여백만', 'B 여백만']]) {
    await pick(label)
    const m = await evaluate(`(async () => { const el = document.querySelector('[data-specimen] [class*=specimenSide]'); el.scrollIntoView(); await new Promise((r) => setTimeout(r, 300)); const r = el.getBoundingClientRect(); return { x: r.x + scrollX - 8, y: r.y + scrollY - 8, width: r.width + 16, height: r.height + 16 } })()`)
    groupItems.push({ label: `${theme} · ${name}`, info: '', data: await shot(m) })
  }
}
await strip('d007-cards-360.jpg', 'D-007 #2 사진 카드 — A 상자 없음(잠정) · B 사진 위 글자 · C 편집형 목록 (360px · liquid · 같은 사진 · 같은 글)', cardItems, 3)
await strip('d007-groups-360.jpg', 'D-007 #3 정보 묶음 — A 위 가는 선(잠정) · B 여백만 (360px)', groupItems, 4)
if (process.env.ONLY === 'd007') { ws.close(); proc.kill(); process.exit(0) }

await strip('d006-lens-feel-ab.jpg', 'D-006 #3 렌즈 강도 A(18%/20, 잠정) · B(28%/24) — liquid · 라이트 · 900px · 2배 · 시간 고정 프레임', lensItems, 3)
await strip('d004-dock-edge-360.jpg', 'D-004 독 가장자리 — 현재 · 약하게 (360px 홈 장면, liquid, 틴트 · 크기 같음)', dockItems, 4)
await strip('d004-sheet-dense-360.jpg', 'D-004 시트 재질 — Dense 80% 블러 32 · 12px · Solid (360px, liquid, 같은 사진 · 문장)', sheetItems, 6)

console.log('console:', logs.filter((l) => !l.includes('[vite]') && !l.includes('MSW') && !l.includes('React DevTools')).slice(0, 20).join('\n'))
ws.close()
proc.kill()
