// node tabs-verify.mjs <width> <profile> — D-009 고정 탭 P1 재현 시나리오 (GPT M-2 E8)
import { spawn } from 'node:child_process'
const [, , w, profile] = process.argv
const url = 'http://localhost:3000/dev/style'
const PORT = 9344
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { await sleep(250) } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value }
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: 800, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url }); await sleep(1500)
await ev(`localStorage.setItem('kt.theme','light'); localStorage.setItem('kt.quality','liquid'); true`)
await send('Page.navigate', { url }); await sleep(2500)
await ev(`(async()=>{const r=document.documentElement; r.dataset.surface='warm'; r.dataset.refine='quiet'; [...document.querySelectorAll('label')].find(l=>l.textContent.includes('D-009 제안 · 상세')).querySelector('input').click(); await new Promise(q=>setTimeout(q,800)); document.querySelector('[data-scene="tabs"]').scrollIntoView(); await new Promise(q=>setTimeout(q,400)); return true})()`)
const H = `const sc=document.querySelector('[data-scene="tabs"]'); const s=sc.firstElementChild; const nav=sc.querySelector('nav'); const btn=(l)=>[...nav.querySelectorAll('button')].find(b=>b.textContent===l); const cur=()=>nav.querySelector('[aria-current]')?.textContent; const wait=(ms)=>new Promise(q=>setTimeout(q,ms)); const state=()=>{const rt=s.getBoundingClientRect().top; return {active:cur(), scroll:Math.round(s.scrollTop*10)/10, max:s.scrollHeight-s.clientHeight, navBottom:Math.round(nav.getBoundingClientRect().bottom-rt), heads:[...s.querySelectorAll('[data-section] > h3')].map(h=>Math.round(h.getBoundingClientRect().top-rt))}};`
const run = async (name, body) => console.log(name, JSON.stringify(await ev(`(async()=>{${H} ${body}})()`)))
await run('A 클릭 리뷰', `s.scrollTop=0; await wait(300); const seen=[]; const mo=new MutationObserver(()=>{const c=cur(); if(seen.at(-1)!==c) seen.push(c)}); mo.observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']}); btn('리뷰').click(); await wait(1800); mo.disconnect(); return {seen, ...state()}`)
for (const l of ['재료', '만드는 법', '맛', '리뷰']) await run(`B 클릭 ${l}`, `btn('${l}').click(); await wait(1600); return state()`)
await run('C 키보드 Enter 맛', `s.scrollTop=0; await wait(300); btn('맛').focus(); btn('맛').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); btn('맛').click(); await wait(1600); return {focus: document.activeElement?.textContent, ...state()}`)
await run('D 빠른 재선택 리뷰→만드는 법', `s.scrollTop=0; await wait(300); btn('리뷰').click(); await wait(120); btn('만드는 법').click(); await wait(1800); return state()`)
// E 사용자 중단: 리뷰로 이동 중 휠로 위로
await ev(`(async()=>{${H} s.scrollTop=0; await new Promise(q=>setTimeout(q,300)); btn('리뷰').click(); return true})()`)
await sleep(150)
const box = await ev(`(()=>{const r=document.querySelector('[data-scene="tabs"]').getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height*0.7}})()`)
await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: box.x, y: box.y, deltaX: 0, deltaY: -300 })
await sleep(1800)
await run('E 이동 중 휠 중단', `return state()`)
await run('F 손 스크롤 각 위치', `const out=[]; for (const y of [0, 250, 450, 700, 900, 99999]) { s.scrollTop=y; await wait(250); const st=state(); out.push([st.scroll, st.active]) } return out`)
ws.close(); proc.kill()
