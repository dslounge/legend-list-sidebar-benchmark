// usage: node bench/profile.mjs     needs `npm run build` first
// Where the time of the first draw goes, by file, with the processor slowed down 4 times. Average of 6 loads, in ms.
// The lists below each line: [ms since the start, number of rows on the page].
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const s = await preview({ preview: { port: 4931, host: '127.0.0.1' }, logLevel: 'error' })
const b = await chromium.launch({ channel: 'chromium' })
for (const [n,q] of [['flatlist','list=flatlist'],['legend','list=legend&recycle=1&immediate=1'],['legend0','list=legend&recycle=1&immediate=1&draw=0'],['flash','list=flash']]) {
  const agg={}, steps=[]; let N=6
  for (let i=0;i<=N;i++) {
    const p = await b.newPage({ viewport:{width:1280,height:954}, deviceScaleFactor:2 }); await p.goto(`http://127.0.0.1:4931/?${q}&rows=528&heights=known&auto=0`); await p.waitForFunction(()=>window.__bench); await p.waitForTimeout(300)
    const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate',{rate:4}); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval',{interval:200}); await c.send('Profiler.start')
    const log = await p.evaluate(()=>new Promise(r=>{const L=[],t0=performance.now();new MutationObserver(()=>{const k=document.querySelectorAll('[id^="agent-"]').length;L.push([Math.round(performance.now()-t0),k])}).observe(document.getElementById('sidebar'),{childList:true,subtree:true});setTimeout(window.__bench.show);setTimeout(()=>r({L,c:{...window.__bench.counts}}),700)}))
    const {profile} = await c.send('Profiler.stop'); await p.close(); if(!i) continue
    const by=new Map(profile.nodes.map(x=>[x.id,x])); const dt=profile.timeDeltas
    profile.samples.forEach((id,k)=>{const f=by.get(id).callFrame; const u=f.url.split('/').pop().replace(/-[\w-]{8}\.js.*/,'')||f.functionName; agg[u]=(agg[u]??0)+dt[k]/1000/N})
    steps.push(JSON.stringify(log.L)+' rowDraws '+log.c.rows)
  }
  console.log(n, Object.entries(agg).filter(([k,v])=>v>1&&k!=='(idle)').sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${v.toFixed(0)}`).join(' | ')); console.log('  ', steps.slice(0,3).join('\n   '))
}
await b.close(); s.httpServer.close(); process.exit(0)
