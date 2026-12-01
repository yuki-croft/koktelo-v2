// node lab.mjs <absolute-profile> <outdir> <widths csv> <scheme> [themes csv] [pages csv]
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const [, , profile, out, widthsCsv = '390,1280', scheme = 'light', themesCsv = 'base,claude-gallery,claude-score,claude-lens', pagesCsv = '/,/cocktails,/cocktails/negroni'] = process.argv
const PORT = 9360
const proc = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let t = []
for (let i = 0; i < 120 && !t.some((x) => x.type === 'page'); i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); await sleep(250) } catch { await sleep(250) } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200)) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value }
await send('Runtime.enable')
const shots = []
for (const w of widthsCsv.split(',')) {
  await send('Emulation.setDeviceMetricsOverride', { width: +w, height: 900, deviceScaleFactor: 1, mobile: +w < 600 })
  for (const theme of themesCsv.split(',')) for (const page of pagesCsv.split(',')) {
    errors.length = 0
    const url = `http://localhost:3100/index.html?theme=${theme}&scheme=${scheme}&q=liquid&frame=shot#${page}`
    await send('Page.navigate', { url: 'about:blank' }); await sleep(200)
    await send('Page.navigate', { url }); await sleep(2200)
    const info = await ev(`(async()=>{for(const im of document.querySelectorAll('img')){im.loading='eager'; await im.decode().catch(()=>{})} await new Promise(q=>setTimeout(q,600));
      const vis=(el)=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'}
      const small=[...document.querySelectorAll('a,button,input,select,textarea')].filter(vis).filter(b=>{const r=b.getBoundingClientRect();const after=getComputedStyle(b,'::after');const extra=after.content!=='none'&&after.position==='absolute';return (r.height<44&&!extra&&!(b.closest('p,li,dd,.k-post-meta,.g-label')&&b.tagName==='A'&&r.height>=20)) || r.width<24}).map(b=>(b.className+':'+(b.textContent.trim().slice(0,10)||b.getAttribute('aria-label'))).slice(0,50)).slice(0,8)
      return {h:document.documentElement.scrollHeight, over:document.documentElement.scrollWidth>innerWidth, glass:document.querySelectorAll('[data-variant]').length, refract:document.querySelectorAll('[data-refract]').length, small}})()`)
    const h = Math.min(info.h, 7000)
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, captureBeyondViewport: true, clip: { x: 0, y: 0, width: +w, height: h, scale: 1 } })
    const name = `${w}-${scheme}-${theme}-${page.replace(/\W+/g, '_') || 'home'}.jpg`
    writeFileSync(`${out}/${name}`, Buffer.from(r.result.data, 'base64'))
    shots.push({ w, theme, page, name, h })
    console.log(w, theme, page, JSON.stringify({ ...info, errors: [...new Set(errors)] }))
  }
}
writeFileSync(`${out}/shots.json`, JSON.stringify(shots))
ws.close(); proc.kill()
