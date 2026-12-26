// usage: node bench/measure-calls.mjs     needs `npm run build` first
// How often does a list call getBoundingClientRect and ResizeObserver.observe, and from where?
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const s = await preview({ preview: { port: 4932, host: '127.0.0.1' }, logLevel: 'error' })
const b = await chromium.launch({ channel: 'chromium' })
for (const [n,q] of [['flatlist','list=flatlist&heights=known'],['legend fixed','list=legend&recycle=1&heights=known'],['legend measured','list=legend&recycle=1&heights=measured'],['flash','list=flash']]) {
  const p = await b.newPage({ viewport:{width:1280,height:954} })
  await p.addInitScript(()=>{const o=Element.prototype.getBoundingClientRect;window.R={n:0,by:{}};Element.prototype.getBoundingClientRect=function(){R.n++;const l=new Error().stack.split('\n')[2].trim().replace(/^at /,'').replace(/http.*\//,'');R.by[l]=(R.by[l]??0)+1;return o.call(this)}; const RO=window.ResizeObserver; window.ROn=0; const ob=RO.prototype.observe; RO.prototype.observe=function(...a){window.ROn++;return ob.apply(this,a)}})
  await p.goto(`http://127.0.0.1:4932/?${q}&rows=528&auto=0`); await p.waitForFunction(()=>window.__bench); await p.waitForTimeout(200)
  await p.evaluate(()=>{R.n=0;R.by={};ROn=0;window.__bench.show()}); await p.waitForTimeout(700)
  const load = await p.evaluate(()=>({n:R.n,by:R.by,ro:ROn}))
  await p.evaluate(()=>{R.n=0;R.by={};ROn=0}); await p.mouse.move(170,400); for(let i=0;i<30;i++){await p.mouse.wheel(0,300);await p.waitForTimeout(16)} await p.waitForTimeout(300)
  console.log(n,'LOAD',JSON.stringify(load),'SCROLL',JSON.stringify(await p.evaluate(()=>({n:R.n,by:R.by,ro:ROn})))); await p.close()
}
await b.close(); s.httpServer.close(); process.exit(0)
