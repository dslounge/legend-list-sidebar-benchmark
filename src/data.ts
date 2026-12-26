import { options } from './options.ts'

/** Synthetic sidebar data. The same seed always gives the same list. */
export interface Agent {
  id: string
  title: string
  branch: string
  changed: number
  untracked: number
  age: string
  working: boolean
  pr?: number
}

export type Item =
  | { type: 'heading'; key: string; text: string }
  | { type: 'header'; key: string; project: string; count: number; color: string }
  | { type: 'row'; key: string; agents: Agent[]; last: boolean; divider: boolean; color: string }

function random(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const WORDS = 'add fix move tidy speed cache login search menu chart export upload queue color table filter retry label panel mobile'.split(' ')
const COLORS = ['#7aa2f7', '#9ece6a', '#e0af68', '#f7768e', '#bb9af7', '#7dcfff']

export function createItems(rows: number): Item[] {
  const rnd = random(7)
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)]
  const words = (n: number) => Array.from({ length: n }, () => pick(WORDS)).join(' ')
  const items: Item[] = [{ type: 'heading', key: 'projects', text: 'Projects' }]
  let made = 0
  for (let p = 0; made < rows; p++) {
    const count = Math.min(rows - made, 1 + Math.floor(rnd() * 9))
    const color = COLORS[p % COLORS.length]
    items.push({ type: 'header', key: `p${p}`, project: `project-${p + 1}`, count, color })
    let previousCluster = false
    for (let i = 0; i < count; i++) {
      // About one row in twelve is a worktree with several agents, so it is taller.
      const size = rnd() < 0.08 ? 2 + Math.floor(rnd() * 2) : 1
      const agents = Array.from({ length: size }, (_, k): Agent => ({
        id: `${made}-${k}`,
        title: words(options.dynamic ? 3 + Math.floor(rnd() * 22) : 4),
        branch: words(3).replaceAll(' ', '-'),
        changed: Math.floor(rnd() * 20),
        untracked: Math.floor(rnd() * 5),
        age: `${1 + Math.floor(rnd() * 59)}m`,
        working: rnd() < 0.1,
        pr: rnd() < 0.5 ? 100 + Math.floor(rnd() * 900) : undefined,
      }))
      const cluster = size > 1
      items.push({
        type: 'row', key: `r${made}`, agents, color,
        last: i === count - 1,
        divider: i > 0 && (cluster || previousCluster),
      })
      previousCluster = cluster
      made++
    }
  }
  return items
}

export const HEIGHT = { heading: 28, header: 45, row: 44, clusterHead: 36 }

/** Exact, unless the text may wrap. */
export function heightOf(item: Item): number {
  if (item.type === 'heading') return HEIGHT.heading
  if (item.type === 'header') return HEIGHT.header
  const n = item.agents.length
  const content = n === 1 ? HEIGHT.row : HEIGHT.clusterHead + HEIGHT.row * n
  return content + (item.divider ? 1 : 0) + (item.last ? 1 : 0)
}

export function itemType(item: Item): string {
  return item.type === 'row' ? `row${item.agents.length}` : item.type
}
