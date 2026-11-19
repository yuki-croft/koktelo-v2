// node sheet.mjs <html-file> <out.jpg> <width> <profile> [quality]
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [, , file, out, w, profile, q = '72'] = process.argv
const PORT = 9347
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); await sleep(250) } catch { await sleep(250) } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: 800, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: pathToFileURL(file).href }); await sleep(2000)
const r0 = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })
const h = r0.result.result.value
const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: +q, captureBeyondViewport: true, clip: { x: 0, y: 0, width: +w, height: h, scale: +(process.env.SCALE ?? 1) } })
writeFileSync(out, Buffer.from(r.result.data, 'base64')); console.log(out, w, h); ws.close(); proc.kill()
