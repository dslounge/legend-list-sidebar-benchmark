// usage: node bench/report.mjs [SUITE...]     prints tables from results/*.json
import { existsSync, readFileSync } from 'node:fs'
import { SUITES } from './variants.mjs'

const sorted = (v) => v.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b)
const at = (v, p) => { const s = sorted(v); if (!s.length) return NaN; const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo) }
const show = (v, digits = 0) => { if (!sorted(v).length) return '–'; const f = (x) => x.toFixed(digits); return `${f(at(v, 0.5))} (${f(at(v, 0.25))} to ${f(at(v, 0.75))})` }

const ROWS = [
  ['**Load:** page thread busy, ms', (r) => [r.load.cpu]],
  ['Load: longest freeze, ms', (r) => [r.load.longest]],
  ['Load: longest gap between frames, ms', (r) => [r.load.gap]],
  ['Load: first row visible, ms', (r) => [r.load.first]],
  ['Load: window full of rows, ms', (r) => [r.load.full]],
  ['Load: style sheets built', (r) => [r.load.sheets]],
  ['**Click:** page thread busy, ms', (r) => r.clicks.map((c) => c.cpu), 1],
  ['Click: longest gap between frames, ms', (r) => r.clicks.map((c) => c.gap)],
  ['Click: rows drawn', (r) => r.clicks.map((c) => c.rowDraws)],
  ['**Scroll:** page thread busy, ms', (r) => [r.scroll.cpu]],
  ['Scroll: longest gap between frames, ms', (r) => [r.scroll.gap]],
  ['Scroll: frames later than 25 ms', (r) => [r.scroll.late]],
  ['Scroll: rows drawn', (r) => [r.scroll.rowDraws]],
  ['**Jump:** until the right rows are there, ms', (r) => r.jumps.map((j) => j.filled)],
  ['Jump: most empty pixels in a frame', (r) => r.jumps.map((j) => j.worst)],
  ['Jump: still empty after 350 ms, of 5', (r) => [r.jumps.filter((j) => j.filled === null).length]],
  ['Last row reached', (r) => [r.lastRow]],
  ['Elements in the sidebar', (r) => [r.dom]],
  ['JavaScript memory, MB', (r) => [r.heap], 1],
]

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SUITES).filter((n) => n !== 'smoke')) {
  if (!existsSync(`results/${name}.json`)) continue
  const data = JSON.parse(readFileSync(`results/${name}.json`, 'utf8'))
  console.log(`\n## ${name}\n\n${data.rounds} loads per list, processor slowed down ${data.cpu} times, Chromium ${data.browser}, ${data.machine.cpu}. Load average ${show(data.results.map((r) => r.load1), 1)}. Medians, with the middle half of the values in parentheses.`)
  for (const rows of [...new Set(data.results.map((r) => r.rows))]) {
    const variants = [...new Set(data.results.map((r) => r.variant))].sort((a, b) => SUITES[name].variants.indexOf(a) - SUITES[name].variants.indexOf(b))
    console.log(`\n### ${rows} rows\n\n| | ${variants.join(' | ')} |\n|---|${variants.map(() => '---|').join('')}`)
    for (const [label, get, digits] of ROWS) console.log(`| ${label} | ${variants.map((v) => show(data.results.filter((r) => r.variant === v && r.rows === rows).flatMap(get), digits)).join(' | ')} |`)
  }
  const errors = data.results.flatMap((r) => r.errors)
  if (errors.length) console.log(`\n${errors.length} errors, for example: ${errors[0]}`)
}
