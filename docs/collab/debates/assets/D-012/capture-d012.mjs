// node capture-d012.mjs <width> <light|dark> <절대경로 프로필>  — D-012 현대미술 방향 Claude 후보 C1~C4 촬영 (headless Edge, dev 서버 3000)
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [, , w, theme, profile] = process.argv
const url = "http://localhost:3000/dev/style?only=art"
const PORT = 9350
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
await ev(`localStorage.setItem('kt.theme','${theme}'); localStorage.setItem('kt.quality','liquid'); true`)
await send('Page.navigate', { url }); await sleep(3000)
await ev(`(()=>{for(const e of document.querySelectorAll('*')){const c=getComputedStyle(e);if(/(auto|scroll)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+200){e.style.setProperty('overflow','visible','important');e.style.setProperty('height','auto','important');e.style.setProperty('max-height','none','important')}}document.documentElement.dataset.surface='warm';return true})()`)
const info = await ev(`(async()=>{const s=document.querySelector('#sg-art'); for(const im of s.querySelectorAll('img')){im.loading='eager'; await im.decode().catch(()=>{})} await new Promise(q=>setTimeout(q,2500));
 const over=[...s.querySelectorAll('article')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.dataset.art);
 // C3: 구슬을 오렌지 껍질로, C2: 3초 재생 후 멈춤 상태 기록
 s.querySelector('[data-art=c3] ul button').click();
 const ph=s.querySelector('[data-art=c2] [aria-label="수행 시작"]'); ph&&ph.click(); await new Promise(q=>setTimeout(q,3200)); const ps=s.querySelector('[data-art=c2] [aria-label="멈춤"]'); ps&&ps.click();
 await new Promise(q=>setTimeout(q,900));
 const small=[...s.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.height<40||r.width<24}).map(b=>b.textContent.trim().slice(0,12)||b.getAttribute('aria-label'));
 return {over, small, glass:s.querySelectorAll('[data-variant]').length, refract:s.querySelectorAll('[data-refract]').length, note:s.querySelector('[data-art=c3] [data-on]')?.textContent, step:s.querySelector('[data-art=c2] li[aria-current]')?.textContent}})()`)
console.log(w, theme, JSON.stringify(info))
const rect = await ev(`(()=>{const r=document.querySelector('#sg-art').getBoundingClientRect(); return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height}})()`)
const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78, captureBeyondViewport: true, clip: { ...rect, scale: 1 } })
writeFileSync(`art-${w}-${theme}.jpg`, Buffer.from(r.result.data, 'base64'))
ws.close(); proc.kill()
