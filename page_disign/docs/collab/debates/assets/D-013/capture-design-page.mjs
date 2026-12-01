// node site-review.mjs <profile> <outdir> — 디자인 실험 사이트: 사이트 안 디자인 페이지에서 고르면 사이트 전체가 바뀌고 남는가
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [, , profile, out] = process.argv
const PORT = 9365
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
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
const full = async (name) => {
  const h = await ev('document.documentElement.scrollHeight')
  const w = await ev('innerWidth')
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: Math.min(h, 7000), deviceScaleFactor: 1, mobile: w < 600 }); await sleep(600)
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(`${out}/${name}`, Buffer.from(r.result.data, 'base64'))
  await size(w, 900); await sleep(300)
}
const now = () => ev(`({theme: document.documentElement.dataset.labTheme, scheme: document.documentElement.dataset.theme, hash: location.hash, search: location.search})`)
const checks = () => ev(`(()=>{const small=[...document.querySelectorAll('a,button,input,select,textarea,summary,[role=tab]')].filter(e=>{const b=e.getBoundingClientRect();if(!b.width||!b.height)return false;const cs=getComputedStyle(e);if(cs.visibility==='hidden')return false;if(e.type==='range')return b.height<24;return b.height<44&&!(e.closest('p,li,dd')&&cs.display==='inline')}).map(e=>(e.textContent||e.getAttribute('aria-label')||e.tagName).trim().slice(0,18)+':'+Math.round(e.getBoundingClientRect().height));return {over:document.documentElement.scrollWidth>innerWidth, small:small.slice(0,6), nav:[...document.querySelectorAll('a[href="#/design"]')].length}})()`)
await send('Runtime.enable')
await size(1280, 900)

// 1. 처음 방문: 주소에 아무것도 없이 → 기준선, 내비에 "디자인"
await send('Page.navigate', { url: 'http://localhost:3100/' }); await sleep(3500)
console.log('1 first visit', JSON.stringify(await now()), JSON.stringify(await checks()))
// 2. 내비의 디자인 링크로 디자인 페이지
await ev(`document.querySelector('a[href="#/design"]').click(); true`); await sleep(1200)
console.log('2 design page', JSON.stringify(await now()), await ev(`document.querySelector('.k-page-title')?.textContent`), JSON.stringify(await ev(`[...document.querySelectorAll('.k-design-knob output')].map(o=>o.textContent)`)))
await full('design-base-1280.jpg')
// 3. 진열장 고르기 → 사이트 전체 바뀜, 주소 갱신
await ev(`[...document.querySelectorAll('.k-design-item')].find(li=>li.textContent.includes('진열장')).querySelector('button').click(); true`); await sleep(1500)
console.log('3 picked gallery', JSON.stringify(await now()), await ev('document.activeElement.textContent'), await ev(`document.querySelector('[role=status].k-demo-note')?.textContent`), JSON.stringify(await ev(`[...document.querySelectorAll('.k-design-knob output')].map(o=>o.textContent)`)))
await full('design-gallery-1280.jpg')
// 4. 둘러보기 → 도감, 상세 (디자인 유지)
await ev(`[...document.querySelectorAll('.k-design-tour a')].find(a=>a.textContent==='도감').click(); true`); await sleep(1200)
console.log('4 tour cocktails', JSON.stringify(await now()), await ev(`!!document.querySelector('.g-site')`))
// 5. 새로고침 · 주소 없이 다시 열기 → 저장된 디자인
await send('Page.navigate', { url: 'http://localhost:3100/#/community' }); await sleep(3000)
console.log('5 reopen bare', JSON.stringify(await now()), await ev(`!!document.querySelector('.g-site')`))
// 6. 다크 + 악보로, 그다음 다크가 남는지
await send('Page.navigate', { url: 'http://localhost:3100/#/design' }); await sleep(2500)
await ev(`[...document.querySelectorAll('[aria-label="라이트 · 다크"] button')][1].click(); true`); await sleep(800)
await ev(`[...document.querySelectorAll('.k-design-item')].find(li=>li.textContent.includes('지시문')).querySelector('button').click(); true`); await sleep(1500)
console.log('6 dark+score', JSON.stringify(await now()))
// 7. 값 조정 → 다른 페이지에도
await ev(`(()=>{const i=document.querySelector('.k-design-knob input');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'20');i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`); await sleep(600)
await ev(`location.hash='#/cocktails'; true`); await sleep(1200)
console.log('7 tweak carries', await ev(`getComputedStyle(document.querySelector('.k-photo')).borderTopLeftRadius`), JSON.stringify(await now()))
// 8. 각 디자인 × 폭: 디자인 페이지 넘침 · 44px · 내비에 디자인 링크
for (const theme of ['base', 'claude-gallery', 'claude-score', 'claude-lens']) {
  for (const w of [320, 390, 1280]) {
    await size(w, 900)
    await send('Page.navigate', { url: `http://localhost:3100/?theme=${theme}&scheme=light&q=liquid#/design` }); await sleep(2600)
    console.log('8', theme, w, JSON.stringify(await checks()))
    if (w === 390) await full(`design-${theme}-390.jpg`)
    await send('Page.navigate', { url: `http://localhost:3100/?theme=${theme}&scheme=light&q=liquid#/` }); await sleep(2200)
    console.log('8 home', theme, w, JSON.stringify(await checks()))
  }
}
// 9. 나란히 비교 도구가 여전히 사이트를 띄우고 바꾸는지
await size(1440, 900)
await send('Page.navigate', { url: 'http://localhost:3100/compare.html?t=claude-score&t2=claude-lens&mode=pair&w=390&panel=off' }); await sleep(4500)
await ev(`[...document.querySelectorAll('iframe')].forEach((f,i)=>f.contentWindow.__m='m'+i); true`)
await ev(`document.querySelector('[aria-label="후보 A"] .c-theme').click(); true`); await sleep(1500)
console.log('9 compare', JSON.stringify(await ev(`[...document.querySelectorAll('iframe')].map(f=>({src:f.getAttribute('src').slice(0,40),theme:f.contentDocument.documentElement.dataset.labTheme,m:f.contentWindow.__m}))`)))
// 비교 칸 안의 변경이 사이트 저장값을 덮지 않았는지
await send('Page.navigate', { url: 'http://localhost:3100/#/' }); await sleep(2500)
console.log('9 stored not overwritten by frames', JSON.stringify(await now()))
console.log('errors', JSON.stringify(errors))
ws.close(); proc.kill(); process.exit(0)
