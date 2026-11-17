// D-004 근거 재현: 헤드리스 Edge(별도 임시 프로필)로 /dev/style 글래스 장면을 찍는다.
// 사용: (frontend 개발 서버 3000) node capture.mjs <출력폴더> <임시프로필폴더> "상세:liquid:light:fidelity" "상세:liquid:light:fidelity:diag" ...
// 케이스 = 장면 라벨 앞글자:품질:테마:스킴[:diag(틴트·블러 0 — 굴절만 보기)|order(굴절→블러 순서 비교)]
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , outDir, profile, ...cases] = process.argv
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9333
const proc = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1280,900', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let targets
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.some((t) => t.type === 'page')) break } catch {}
  await sleep(250)
}
const page = targets.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value

await send('Page.enable')
await send('Page.navigate', { url: 'http://localhost:3000/dev/style' })
await sleep(2500)

for (const c of cases) {
  const [scene, quality, theme, scheme, diag] = c.split(':')
  await evaluate(`localStorage.setItem('kt.quality', '${quality}'); localStorage.setItem('kt.theme', '${theme}'); localStorage.setItem('kt.scheme', '${scheme}'); location.reload(); true`)
  await sleep(2500)
  const info = await evaluate(`(async () => {
    const radio = [...document.querySelectorAll('input[type=radio]')].find((r) => r.nextElementSibling?.textContent?.startsWith(${JSON.stringify(scene)}))
    radio?.click()
    document.querySelector('[data-scene]').scrollIntoView({ block: 'end' })
    await new Promise((r) => setTimeout(r, 1500))
    if (${diag === "diag"}) document.querySelectorAll('[data-variant]').forEach((e) => { e.style.setProperty('--kt-glass-alpha', '0%'); e.style.setProperty('--kt-glass-blur', '0px') })
    if (${diag === "order"}) document.querySelectorAll('[data-refract]').forEach((e) => { e.style.backdropFilter = 'var(--kt-glass-filter) blur(var(--kt-glass-blur)) saturate(var(--kt-glass-saturate))' })
    await new Promise((r) => setTimeout(r, 300))
    const sceneEl = document.querySelector('[data-scene]')
    const rect = sceneEl.getBoundingClientRect()
    return {
      rect: { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height },
      quality: document.documentElement.dataset.quality,
      glass: [...sceneEl.querySelectorAll('[data-variant]')].map((e) => e.dataset.variant + (e.dataset.refract ? '+굴절' : '')),
      filters: document.querySelectorAll('body > svg filter').length,
      bf: [...sceneEl.querySelectorAll('[data-refract]')].map((e) => getComputedStyle(e).backdropFilter),
      parts: [...sceneEl.querySelectorAll('[data-variant]')].map((e) => { const r = e.getBoundingClientRect(); return { v: e.dataset.variant, x: r.x + scrollX - 16, y: r.y + scrollY - 16, width: r.width + 32, height: r.height + 32 } }),
    }
  })()`)
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { ...info.rect, scale: 1 }, captureBeyondViewport: true })
  const file = join(outDir, `${c.replaceAll(':', '-')}.png`)
  writeFileSync(file, Buffer.from(shot.result.data, 'base64'))
  for (const [n, p] of info.parts.entries()) {
    const z = await send('Page.captureScreenshot', { format: 'png', clip: { x: p.x, y: p.y, width: p.width, height: p.height, scale: 3 }, captureBeyondViewport: true })
    writeFileSync(join(outDir, `${c.replaceAll(':', '-')}-${n}-${p.v}.png`), Buffer.from(z.result.data, 'base64'))
  }
  console.log(c, JSON.stringify({ quality: info.quality, glass: info.glass, filters: info.filters, bf: info.bf }))
}
ws.close()
proc.kill()
