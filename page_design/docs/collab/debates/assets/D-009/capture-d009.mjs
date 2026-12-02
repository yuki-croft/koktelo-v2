// node d009.mjs <width> <theme> <profile>  — D-009 비교 캡처 (표본 3안 + 고정 탭 장면)
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [, , w, theme, profile] = process.argv
const url = 'http://localhost:3000/dev/style'
const PORT = 9343
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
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
await ev(`(()=>{for(const e of document.querySelectorAll('*')){if(e.closest('[data-scene]'))continue;const c=getComputedStyle(e);if(/(auto|scroll)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+200){e.style.setProperty('overflow','visible','important');e.style.setProperty('height','auto','important');e.style.setProperty('max-height','none','important')}}return true})()`)
await ev(`(async()=>{for(const i of document.images){i.loading='eager'};await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));return true})()`)
const shot = async (sel, name) => {
  const rect = await ev(`(async()=>{const e=document.querySelector(${JSON.stringify(sel)}); await new Promise(q=>setTimeout(q,200)); const r=e.getBoundingClientRect(); return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height};})()`)
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: true, clip: { ...rect, scale: 1 } })
  writeFileSync(`${name}.jpg`, Buffer.from(r.result.data, 'base64')); console.log(name, JSON.stringify(rect))
}
const set = (surface, refine) => ev(`(async()=>{const r=document.documentElement; if('${surface}'==='fidelity') r.removeAttribute('data-surface'); else r.dataset.surface='${surface}'; if('${refine}'==='current') r.removeAttribute('data-refine'); else r.dataset.refine='${refine}'; await new Promise(q=>setTimeout(q,400)); return true})()`)
for (const [s, rf] of [['fidelity', 'current'], ['warm', 'quiet'], ['gray', 'quiet']]) {
  await set(s, rf)
  await shot('[data-specimen]', `d009-spec-${w}-${theme}-${s}`)
}
// 고정 탭 장면 (따뜻한 종이 + 제안)
await set('warm', 'quiet')
await ev(`(async()=>{[...document.querySelectorAll('label')].find(l=>l.textContent.includes('D-009 제안 · 상세')).querySelector('input').click(); await new Promise(q=>setTimeout(q,800)); const s=document.querySelector('[data-scene="tabs"]').firstElementChild; for (const i of s.querySelectorAll('img')) await i.decode().catch(()=>{}); return true})()`)
await shot('[data-scene="tabs"]', `d009-tabs-${w}-${theme}-0`)
await ev(`(async()=>{document.querySelector('[data-scene="tabs"]').firstElementChild.scrollTop=430; await new Promise(q=>setTimeout(q,600)); return true})()`)
await shot('[data-scene="tabs"]', `d009-tabs-${w}-${theme}-1`)
const seq = await ev(`(async()=>{const sc=document.querySelector('[data-scene="tabs"]'); const nav=sc.querySelector('nav'); const s=sc.firstElementChild; const seen=[nav.querySelector('[aria-current]')?.textContent]; const mo=new MutationObserver(()=>{const c=nav.querySelector('[aria-current]')?.textContent; if(seen.at(-1)!==c) seen.push(c)}); mo.observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']}); [...nav.querySelectorAll('button')].find(b=>b.textContent==='리뷰').click(); await new Promise(q=>setTimeout(q,1600)); const top1=s.scrollTop; s.scrollTop=520; await new Promise(q=>setTimeout(q,600)); mo.disconnect(); return {seen, afterClick: Math.round(top1), afterManual: nav.querySelector('[aria-current]')?.textContent, refract: sc.querySelectorAll('[data-refract]').length, glass: sc.querySelectorAll('[data-variant]').length}})()`)
console.log(JSON.stringify(seq))
await ev(`(async()=>{const s=document.querySelector('[data-scene="tabs"]').firstElementChild; s.scrollTop=860; await new Promise(q=>setTimeout(q,600)); return true})()`)
await shot('[data-scene="tabs"]', `d009-tabs-${w}-${theme}-2`)
ws.close(); proc.kill()
