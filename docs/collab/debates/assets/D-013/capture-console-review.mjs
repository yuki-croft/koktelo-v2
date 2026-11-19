// node review.mjs <profile> <outdir> — 콘솔 개편 확인: 옆 패널(설명 · 평가 · 조정), 후보 값 측정, 좁은 콘솔, 양식 알림, 회귀
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [, , profile, out] = process.argv
const PORT = 9363
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); await sleep(250) } catch { await sleep(250) } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(JSON.stringify(m.params.args.map((a) => a.value ?? a.description)).slice(0, 200)) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.error('EVAL', JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value }
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78 }); writeFileSync(`${out}/${name}`, Buffer.from(r.result.data, 'base64')) }
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
const go = async (q, wait = 4000) => { await send('Page.navigate', { url: `http://localhost:3100/compare.html${q}` }); await sleep(wait) }
const frames = `[...document.querySelectorAll('iframe')]`
const state = () => ev(`(()=>${frames}.map(f=>({theme:f.contentDocument.documentElement.dataset.labTheme, scheme:f.contentDocument.documentElement.dataset.theme, hash:f.contentWindow.location.hash, marker:f.contentWindow.__marker})))()`)
const layout = () => ev(`(()=>{const r=(s)=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};return {bar:r('.c-bar'),stage:r('.c-stage'),side:r('.c-side'),frame:r('.c-frame-box'),overflowX:document.documentElement.scrollWidth>innerWidth}})()`)

await send('Runtime.enable')
await size(1440, 900)

// 1. 설명 패널(기본) — 넓은 화면
await go('?t=claude-gallery&w=1280&scheme=light&q=liquid&path=/')
console.log('1 info', JSON.stringify(await layout()), await ev('location.search'))
await shot('review-info-1440.jpg')

// 2. 디자인 조정 — 후보 값이 실제 값으로 보이는지 (gallery: 모서리 0, 최대 1080)
await go('?t=claude-gallery&w=1280&scheme=light&q=liquid&path=/&panel=adjust')
console.log('2 adjust outputs', JSON.stringify(await ev(`[...document.querySelectorAll('.c-knob-value')].map(o=>o.textContent)`)), JSON.stringify(await ev(`[...document.querySelectorAll('.c-knob input')].map(i=>i.value)`)), await ev(`document.querySelector('.c-knob .c-seg button').textContent`))
// 손잡이 움직이기 → 배지 · 프레임 반영
await ev(`(()=>{const i=document.querySelector('.c-knob input');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'12');i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`); await sleep(800)
console.log('2 tweak', JSON.stringify(await ev(`({badges:[...document.querySelectorAll('.c-badge')].map(b=>b.textContent), frameVar: document.querySelector('iframe').contentDocument.documentElement.style.getPropertyValue('--k-radius-photo'), out: document.querySelector('.c-knob-value').textContent, css: document.querySelector('.c-code pre').textContent})`)))
await shot('review-adjust-1440.jpg')
// 후보를 score로 바꾸면 측정값도 바뀌는지 (score 최대 1120)
await ev(`[...document.querySelectorAll('.c-theme')].find(b=>b.textContent.includes('지시문')).click(); true`); await sleep(1500)
console.log('2 measured after switch', JSON.stringify(await ev(`[...document.querySelectorAll('.c-knob-value')].map(o=>o.textContent)`)))

// 3. 평가 — 나란히 390, 두 후보
await go('?t=claude-score&t2=claude-lens&mode=pair&w=390&scheme=light&q=liquid&path=/&panel=eval')
await ev(`localStorage.clear(); true`)
await go('?t=claude-score&t2=claude-lens&mode=pair&w=390&scheme=light&q=liquid&path=/&panel=eval')
await ev(`(()=>{const g=[...document.querySelectorAll('[aria-label="지시문 악보 · 길 찾기"] button')].find(b=>b.textContent==='약함');g.click();const h=[...document.querySelectorAll('[aria-label="유리 구슬 · 도전적인가"] button')].find(b=>b.textContent==='좋음');h.click();return true})()`); await sleep(300)
await ev(`(()=>{const ta=document.querySelector('.c-eval-note textarea');const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;set.call(ta,'악보 은유 | 낯섦');ta.dispatchEvent(new Event('input',{bubbles:true}));return true})()`); await sleep(400)
console.log('3 eval md', JSON.stringify(await ev(`document.querySelector('.c-eval .c-code pre').textContent`)))
await shot('review-eval-pair-390.jpg')
await go('?t=claude-score&t2=claude-lens&mode=pair&w=390&scheme=light&q=liquid&path=/&panel=eval', 3000)
console.log('3 persisted', JSON.stringify(await ev(`[...document.querySelectorAll('.c-eval [aria-pressed="true"]')].map(b=>b.closest('[role=group]').getAttribute('aria-label')+'='+b.textContent)`)))
// 키보드: 입력 칸에서 숫자는 무시
await ev(`document.querySelector('.c-eval-note textarea').focus(); true`)
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: '1', code: 'Digit1', text: '1', windowsVirtualKeyCode: 49 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: '1', code: 'Digit1', windowsVirtualKeyCode: 49 }); await sleep(500)
console.log('3 typing 1 keeps A', JSON.stringify((await state()).map((s) => s.theme)))
// Esc 닫기
await ev(`document.activeElement.blur(); true`)
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await sleep(500)
console.log('3 esc closes', JSON.stringify(await layout()))
await ev(`localStorage.clear(); true`)

// 4. 회귀 — 후보 전환은 새로고침 없이, 경로 따라가기
await go('?t=claude-score&t2=claude-lens&mode=pair&w=390&scheme=light&q=liquid&path=/&panel=off')
await ev(`${frames}.forEach((f,i)=>f.contentWindow.__marker='m'+i); true`)
await ev(`document.querySelector('[aria-label="후보 A"] .c-theme').click(); true`); await sleep(1200)
await ev(`(()=>{const d=document.querySelector('iframe').contentDocument; const a=[...d.querySelectorAll('a')].find(x=>x.getAttribute('href')==='#/cocktails'); a.click(); return !!a})()`); await sleep(1500)
console.log('4 regression', JSON.stringify(await state()))

// 5. 양식 알림 — 글쓰기 보내기
await go('?t=base&w=390&scheme=light&q=liquid&path=/community/write&panel=off')
await ev(`(()=>{const d=document.querySelector('iframe').contentDocument;d.querySelector('form.k-form button[type=submit]').click();return true})()`); await sleep(500)
console.log('5 demo note', JSON.stringify(await ev(`(()=>{const d=document.querySelector('iframe').contentDocument;return [...d.querySelectorAll('.k-demo-note')].map(n=>n.textContent)})()`)), await ev(`document.querySelector('iframe').contentWindow.location.hash`))
await shot('review-write-note.jpg')

// 6. 좁은 콘솔 (내장 창 정도) — 패널 기본 닫힘, 무대 높이
await size(600, 800)
await go('?t=claude-lens&w=390&scheme=dark&q=liquid&path=/')
console.log('6 narrow', JSON.stringify(await layout()), await ev('location.search'))
await shot('review-narrow-600.jpg')
await ev(`[...document.querySelectorAll('.c-panel-btn')].find(b=>b.textContent.includes('조정')).click(); true`); await sleep(1000)
console.log('6 narrow + adjust', JSON.stringify(await layout()))
await shot('review-narrow-600-adjust.jpg')

console.log('errors', JSON.stringify(errors))
ws.close(); proc.kill(); process.exit(0)
