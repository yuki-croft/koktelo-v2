// 디자인 페이지에서 구조를 바꿔 보면 사이트가 바뀌고, 저장되고, 되돌릴 수 있는가
import { spawn } from 'node:child_process'
const [, , profile] = process.argv
const PORT = 9381
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
setTimeout(() => { console.log('TIMEOUT'); proc.kill(); process.exit(2) }, 180000).unref()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json() } catch { /* 기다림 */ } await sleep(250) }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const p = new Map()
const errors = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200))
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
const go = async (url) => { await send('Page.navigate', { url }); await sleep(1800) }
const check = (name, ok, extra = '') => console.log(ok ? 'OK  ' : 'FAIL', name, extra)

await go('http://localhost:3100/index.html?theme=claude-gallery#/design')
const table = await ev(`[...document.querySelectorAll('.k-design-structure-table tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,60))`)
console.log('구조 표', JSON.stringify(table))
check('구조 표 10줄 (골격 · 홈 · 상세 · 7페이지)', table?.length === 10)
const defaultMark = await ev(`[...document.querySelectorAll('[aria-label="커뮤니티 구조"] .k-chip')].map(b=>b.innerText+'|'+b.getAttribute('aria-pressed'))`)
console.log('커뮤니티 칩', JSON.stringify(defaultMark))
check('갤러리 커뮤니티 기본 = 나란히(split) 눌림', defaultMark?.some((s) => s.includes('디자인 기본|true')))

// 도감을 다른 구조로
await ev(`(()=>{const b=[...document.querySelectorAll('[aria-label="도감 구조"] .k-chip')].find(b=>b.getAttribute('aria-pressed')!=='true'); b.click(); return b.innerText})()`)
await sleep(800)
const href = await ev('location.href')
check('주소에 ly', href.includes('ly=cocktails.'), href)
const trying = await ev(`document.querySelector('.k-design-trying')?.innerText`)
check('표에 바꿔 보는 중', trying === '바꿔 보는 중')
const code = await ev(`document.querySelector('.k-design-code')?.innerText`)
check('구조 코드에 cocktails', code?.includes('cocktails'), JSON.stringify(code))
const lyCocktails = href.match(/cocktails\.(\w+)/)?.[1]

// 다른 페이지로 → 적용
await ev(`location.hash='#/cocktails'`)
await sleep(1000)
const applied = await ev(`document.querySelector('[data-screen="cocktails"],[data-layout]')?.getAttribute('data-layout')`)
check('도감에 적용', applied === lyCocktails, `${applied} vs ${lyCocktails}`)

// 맨 주소로 다시 열기 → 저장값
await go('about:blank')
await go('http://localhost:3100/index.html#/cocktails')
const persisted = await ev(`document.querySelector('[data-layout]')?.getAttribute('data-layout')`)
check('다시 열어도 유지', persisted === lyCocktails, persisted)

// 디자인 구조로 되돌리기
await ev(`location.hash='#/design'`)
await sleep(1000)
await ev(`[...document.querySelectorAll('button')].find(b=>b.innerText.includes('디자인 구조로')).click()`)
await sleep(800)
const after = await ev(`({href: location.href, dis: [...document.querySelectorAll('button')].find(b=>b.innerText.includes('디자인 구조로')).disabled, trying: !!document.querySelector('.k-design-trying')})`)
check('되돌리면 ly 없음 · 버튼 꺼짐 · 표 표시 없음', !after.href.includes('ly=') && after.dis && !after.trying, JSON.stringify(after))

// 디자인 바꾸면 그 디자인의 구조로
await ev(`[...document.querySelectorAll('[aria-label="커뮤니티 구조"] .k-chip')].find(b=>b.getAttribute('aria-pressed')!=='true').click()`)
await sleep(800)
await ev(`[...document.querySelectorAll('.k-design-item')].find(li=>li.innerText.includes('지시문 악보')).querySelector('button').click()`)
await sleep(1200)
const href2 = await ev('location.href')
await ev(`location.hash='#/community'`)
await sleep(1000)
const ly2 = await ev(`document.querySelector('[data-layout]')?.getAttribute('data-layout')`)
check('디자인 바꾸면 그 디자인 구조 (악보 = 게시판별 열)', href2.includes('theme=claude-score') && !href2.includes('ly=') && ly2 === 'columns', `${href2} ${ly2}`)
check('예외 없음', errors.length === 0, JSON.stringify(errors))
ws.close()
proc.kill()
