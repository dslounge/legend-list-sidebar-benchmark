// usage: node bench/run.mjs SUITE [ROUNDS]     needs `npm run build` first
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { cpus, loadavg, platform, release } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { chromium } from '@playwright/test'
import { SUITES, VARIANTS } from './variants.mjs'

const [name = 'smoke', roundsArg] = process.argv.slice(2)
const suite = SUITES[name]
if (!suite) throw new Error(`Unknown suite "${name}". Use one of: ${Object.keys(SUITES).join(', ')}`)
if (!existsSync('dist/index.html')) throw new Error('Run `npm run build` first.')
const rounds = Number(roundsArg ?? suite.rounds)

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const server = createServer((req, res) => {
  const path = normalize(new URL(req.url, 'http://x').pathname)
  const file = join('dist', path === '/' ? 'index.html' : path)
  if (!existsSync(file)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({ channel: 'chromium', headless: true })
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

// Runs in the page. Records what a person could notice, frame by frame.
function probe() {
  const P = (window.__probe = { long: [], frames: [], blank: [], shown: [], on: false, checkBlank: false })
  new PerformanceObserver((l) => { for (const e of l.getEntries()) P.long.push(e.duration) }).observe({ type: 'longtask' })
  P.scroller = () => {
    let e = document.querySelector('[id^="agent-"]')
    while (e && !(/auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 300)) e = e.parentElement
    return e
  }
  // How many pixels of the sidebar show nothing, and which rows are in it? The gap between two projects is 8 pixels.
  P.look = () => {
    const s = P.scroller()
    if (!s) return { empty: 0, rows: '' }
    const rows = []
    const box = s.getBoundingClientRect()
    const x = box.left + box.width / 2
    let empty = 0
    for (let y = box.top + 6; y < box.bottom - 6; y += 12) {
      const e = document.elementFromPoint(x, y)
      let inside = false
      // Only things that a row or a header draws are deeper than the wrappers of a list.
      for (let n = e; n && n !== s; n = n.parentElement) if (getComputedStyle(n).backgroundColor !== 'rgba(0, 0, 0, 0)') { inside = true; break }
      if (!inside) empty += 12
      rows.push(e?.closest('[id^="agent-"]')?.id ?? '')
    }
    return { empty, rows: rows.join() }
  }
  P.start = () => { P.long = []; P.frames = []; P.blank = []; P.shown = []; P.t0 = performance.now(); P.on = true; requestAnimationFrame(tick) }
  P.stop = () => { P.on = false }
  const tick = () => {
    if (!P.on) return
    const now = performance.now()
    P.frames.push(now)
    // A list may hide its rows until it knows their places, so a row counts when it isn't transparent.
    const all = document.querySelectorAll('[id^="agent-"]')
    P.shown.push([now - P.t0, all[0]?.checkVisibility({ checkOpacity: true }) ? all.length : 0])
    if (P.checkBlank) P.blank.push({ at: now - P.t0, ...P.look() })
    requestAnimationFrame(tick)
  }
}

async function measure(variant, rows) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 954 }, deviceScaleFactor: 2 })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(probe)
  const cdp = await context.newCDPSession(page)
  // threadTicks counts the time the page's thread really worked, so other programs disturb it less.
  await cdp.send('Performance.enable', { timeDomain: 'threadTicks' })
  const work = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics')
    const get = (key) => metrics.find((m) => m.name === key).value
    return { cpu: get('TaskDuration') * 1000, script: get('ScriptDuration') * 1000, layout: (get('LayoutDuration') + get('RecalcStyleDuration')) * 1000 }
  }
  const during = async (act, settle) => {
    const before = await work()
    const counted = await page.evaluate(() => { window.__probe.start(); return { ...window.__bench.counts } })
    await act()
    await (typeof settle === 'number' ? pause(settle) : settle())
    const seen = await page.evaluate((c) => {
      const P = window.__probe; P.stop()
      const gaps = P.frames.slice(1).map((t, i) => t - P.frames[i])
      return {
        longest: Math.max(0, ...P.long), gap: Math.max(...gaps), late: gaps.filter((g) => g > 25).length, frames: gaps.length,
        shown: P.shown, blank: P.blank, rowDraws: window.__bench.counts.rows - c.rows, sheets: window.__bench.counts.sheets - c.sheets,
      }
    }, counted)
    const after = await work()
    return { ...seen, cpu: after.cpu - before.cpu, script: after.script - before.script, layout: after.layout - before.layout }
  }

  // Until no row was added or removed for 400 ms. Adding rows in batches takes much longer than the rest.
  const settled = () => page.evaluate(async () => {
    const count = () => document.querySelectorAll('[id^="agent-"]').length
    for (let last = -1, same = 0; same < 4;) { await new Promise((r) => setTimeout(r, 100)); const now = count(); same = now === last ? same + 1 : 0; last = now }
  })

  const query = new URLSearchParams({ rows, auto: 0, ...suite.query, ...VARIANTS[variant] })
  await page.goto(`${base}?${query}`)
  await page.waitForFunction(() => window.__bench)
  await pause(300)
  if (suite.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: suite.cpu })

  const out = { variant, rows, load1: loadavg()[0] }

  // 1. The rows arrive, all at once, as an answer from the server would.
  out.load = await during(() => page.evaluate(() => { setTimeout(window.__bench.show) }), settled)
  // The rows that fill the window. Before they are all there, the lower part of it is empty.
  const visible = await page.evaluate(() => [...document.querySelectorAll('[id^="agent-"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }).length)
  const since = (count) => out.load.shown.find(([, n]) => n >= count)?.[0] ?? null
  Object.assign(out.load, { first: since(1), full: since(visible), visible, shown: undefined })
  out.dom = await page.evaluate(() => document.getElementById('sidebar').querySelectorAll('*').length)
  out.mounted = await page.evaluate(() => document.querySelectorAll('[id^="agent-"]').length)

  // 2. Four clicks on rows that are visible.
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id^="agent-"]')]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight - 60 }).slice(0, 8).map((e) => e.id))
  await page.click(`[id="${ids[0]}"]`, { position: { x: 60, y: 10 } })
  await pause(300)
  out.clicks = []
  for (const id of [ids[3], ids[1], ids[5], ids[2]]) {
    out.clicks.push(await during(() => page.click(`[id="${id}"]`, { position: { x: 60, y: 10 } }), 200))
    const selected = await page.evaluate(() => document.body.innerText.match(/Selected: (\S+)/)?.[1])
    if (`agent-${selected}` !== id) errors.push(`clicked ${id}, but ${selected} is selected`)
  }

  // 3. Scrolling down and up again, as a fast flick would.
  const box = await page.evaluate(() => { const r = window.__probe.scroller().getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  const flick = async () => { for (const yDistance of [-9000, 9000]) await cdp.send('Input.synthesizeScrollGesture', { ...box, yDistance, speed: 6000, gestureSourceType: 'mouse' }) }
  out.scroll = await during(flick, 300)

  // 4. Dragging the scrollbar: jump to five places and wait until the rows are there. Looking for empty
  //    places costs time itself, so nothing else is measured here.
  out.jumps = []
  for (const part of [0.5, 0.95, 0.2, 0.7, 0]) {
    await page.evaluate(() => { window.__probe.checkBlank = true })
    const jump = await during(() => page.evaluate((p) => { const s = window.__probe.scroller(); s.scrollTop = p * (s.scrollHeight - s.clientHeight) }, part), 350)
    // Some pixels always belong to no row: the gaps between projects. What is left at the end is taken as those.
    const end = jump.blank.at(-1)
    const rest = end.empty
    out.jumps.push({
      filled: rest > 150 ? null : jump.blank.find((frame) => frame.rows === end.rows).at,
      worst: Math.max(...jump.blank.map((frame) => frame.empty)) - rest, rest,
    })
  }
  await page.evaluate(() => { window.__probe.checkBlank = false })

  // 5. Can you get to the very last row?
  out.lastRow = await page.evaluate(async () => {
    const s = window.__probe.scroller()
    for (let i = 0, same = 0; i < 100 && same < 6; i++) { const end = s.scrollHeight; s.scrollTop = end; await new Promise((r) => setTimeout(r, 80)); same = s.scrollHeight === end ? same + 1 : 0 }
    const seen = [...document.querySelectorAll('[id^="agent-"]')].map((e) => Number(e.id.split('-')[1]))
    return Math.max(...seen)
  })

  await cdp.send('HeapProfiler.enable')
  await cdp.send('HeapProfiler.collectGarbage')
  out.heap = (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576
  out.errors = errors
  await context.close()
  return out
}

const started = new Date().toISOString()
const results = []
await measure(suite.variants[0], suite.rows[0]) // warms up the browser, not counted
for (const rows of suite.rows) {
  for (let round = 0; round < rounds; round++) {
    // The order moves on with every round, so no variant always runs after the same one.
    for (let i = 0; i < suite.variants.length; i++) {
      const variant = suite.variants[(i + round) % suite.variants.length]
      const result = await measure(variant, rows)
      for (const part of [result.load, result.scroll, ...result.clicks]) { delete part.shown; delete part.blank }
      if (result.errors.length) console.error(variant, rows, result.errors)
      results.push(result)
    }
    console.log(`${name}: ${rows} rows, round ${round + 1} of ${rounds}`)
  }
}
mkdirSync('results', { recursive: true })
writeFileSync(`results/${name}.json`, JSON.stringify({
  suite: name, started, rounds, cpu: suite.cpu, query: suite.query,
  machine: { cpu: cpus()[0].model, cores: cpus().length, system: `${platform()} ${release()}` },
  browser: browser.version(), results,
}))
await browser.close()
server.close()
