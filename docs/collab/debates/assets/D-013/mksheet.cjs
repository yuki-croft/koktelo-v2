// node mksheet.cjs <dir> <width> <page> <out.html> [crop px]
const fs=require('fs');const [, , dir, w, page, out, crop='2600']=process.argv
const shots=JSON.parse(fs.readFileSync(dir+'/shots.json','utf8')).filter(s=>s.w===w&&s.page===page)
const html=`<!doctype html><meta charset=utf-8><style>body{margin:0;background:#888;font:14px sans-serif;display:flex;gap:16px;padding:16px;align-items:flex-start}figure{margin:0;width:${w}px}figcaption{color:#fff;padding:4px 0}div{height:${crop}px;overflow:hidden;background:#fff}img{display:block;width:${w}px}</style>`+shots.map(s=>`<figure><figcaption>${s.theme} ${s.page}</figcaption><div><img src="${s.name}"></div></figure>`).join('')
fs.writeFileSync(dir+'/'+out,html)
