// node capture-d011.mjs <width> <light|dark> <절대경로 프로필>  — D-011 세부 요소 후보 A~E 촬영 (headless Edge, dev 서버 3000)
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [, , w, theme, profile] = process.argv
const url = 'http://localhost:3000/dev/style'
const PORT = 9345
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); await sleep(250) } catch { await sleep(250) } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value }
const H = 900
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: H, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url }); await sleep(1500)
await ev(`localStorage.setItem('kt.theme','${theme}'); localStorage.setItem('kt.quality','liquid'); localStorage.removeItem('kt.scheme'); true`)
await send('Page.navigate', { url }); await sleep(2500)
await ev(`(()=>{for(const e of document.querySelectorAll('*')){if(e.closest('[data-scene]'))continue;const c=getComputedStyle(e);if(/(auto|scroll)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+200){e.style.setProperty('overflow','visible','important');e.style.setProperty('height','auto','important');e.style.setProperty('max-height','none','important')}}document.documentElement.dataset.surface='warm';return true})()`)
const report = []
for (const [i, name] of ['ink', 'jelly', 'tactile', 'kinetic', 'light'].entries()) {
  const info = await ev(`(async()=>{const lab=document.querySelector('[data-elements-lab]'); const radios=[...lab.querySelectorAll('fieldset input[type=radio]')]; radios[${i}].click(); await new Promise(q=>setTimeout(q,300)); for(const im of lab.querySelectorAll('img')){im.loading='eager'; await im.decode().catch(()=>{})} await new Promise(q=>setTimeout(q,2600)); const b=lab.querySelector('[data-lang]'); const over=[...b.querySelectorAll('section')].filter(s=>s.scrollWidth>s.clientWidth+1).map(s=>s.querySelector('h4').textContent); const small=[...b.querySelectorAll('button,label')].filter(e=>{const r=e.getBoundingClientRect();return r.height<36||r.width<36}).map(e=>e.textContent.trim().slice(0,10)); const mark=b.querySelector('[class*=tabMark]'); return {lang:b.dataset.lang, over, small, mark: mark?getComputedStyle(mark).width:'(GlassNav)', glass:b.querySelectorAll('[data-variant]').length, refract:b.querySelectorAll('[data-refract]').length}})()`)
  report.push(info)
  const rect = await ev(`(()=>{const r=document.querySelector('[data-elements-lab] [data-lang]').getBoundingClientRect(); return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height}})()`)
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: true, clip: { ...rect, scale: 1 } })
  writeFileSync(`d011-${w}-${theme}-${name}.jpg`, Buffer.from(r.result.data, 'base64'))
}
console.log(JSON.stringify(report))
ws.close(); proc.kill()
