// D-001 E10 재현: /dev/style의 "compact 폭(360px)" 틀에서 display-large · display-small "오늘의 칵테일"이 몇 줄로 렌더되는지 잰다.
// 사용: frontend 개발 서버(3000)를 띄운 뒤  node measure-e10.mjs <임시프로필폴더> > measure-e10.json
// 헤드리스 Edge(Chromium) · 별도 임시 프로필. 결과는 표준 출력(JSON).
import { spawn } from 'node:child_process'

const [, , profile, base = 'http://localhost:3000'] = process.argv
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9335
const proc = spawn(
  EDGE,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1280,900', 'about:blank'],
  { stdio: 'ignore' },
)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets = []
for (let i = 0; i < 40 && !targets.some((t) => t.type === 'page'); i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
  } catch {
    await sleep(250)
  }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m)
    pending.delete(m.id)
  }
})
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id
    pending.set(i, r)
    ws.send(JSON.stringify({ id: i, method, params }))
  })

const out = {}
for (const variant of ['A', 'm3']) {
  await send('Page.navigate', { url: `${base}/dev/style` })
  await sleep(2500)
  const res = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      if (${JSON.stringify(variant)} === 'm3') document.documentElement.setAttribute('data-typeset', 'm3')
      await document.fonts.ready
      await new Promise((r) => setTimeout(r, 300))
      const pick = (cls) => [...document.querySelectorAll('.' + cls)].find((el) => el.parentElement.clientWidth <= 360)
      return Object.fromEntries(['kt-type-display-large', 'kt-type-display-small'].map((cls) => {
        const el = pick(cls)
        const cs = getComputedStyle(el)
        // 한글 1자 평균 너비: 같은 클래스 · 같은 부모에 공백 없는 한글 20자를 잠깐 넣어 잰다
        const probe = document.createElement('span')
        probe.className = cls
        probe.style.cssText = 'position:absolute;white-space:nowrap;visibility:hidden'
        probe.textContent = '가나다라마바사아자차카타파하엘더플라워진토'
        el.parentElement.appendChild(probe)
        const hangulAdvance = probe.getBoundingClientRect().width / [...probe.textContent].length // 21자 (GPT M-9 지적으로 20 → 실제 길이)
        probe.remove()
        const frameInner = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2
        return [cls, {
          text: el.textContent,
          frameInner,
          textWidth: Math.round(el.getBoundingClientRect().width),
          overflow: el.scrollWidth > el.clientWidth + 1,
          lines: Math.round(el.getBoundingClientRect().height / parseFloat(cs.lineHeight)),
          size: cs.fontSize,
          letterSpacing: cs.letterSpacing,
          hangulAdvance: Math.round(hangulAdvance * 10) / 10,
          hangulPerLine: Math.floor(frameInner / hangulAdvance),
          weight: cs.fontWeight,
          wordBreak: cs.wordBreak,
        }]
      }))
    })()`,
  })
  out[variant] = res.result?.result?.value ?? res.result
}
console.log(JSON.stringify(out, null, 2))
ws.close()
proc.kill()
