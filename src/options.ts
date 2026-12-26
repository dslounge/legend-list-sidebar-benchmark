/** Everything a run can vary, read from the address bar. */
const q = new URLSearchParams(location.search)
const num = (key: string, fallback: number) => (q.has(key) ? Number(q.get(key)) : fallback)
const flag = (key: string, fallback = false) => (q.has(key) ? q.get(key) !== '0' : fallback)

export type ListKind = 'map' | 'batches' | 'flatlist' | 'legend' | 'flash'

export const options = {
  list: (q.get('list') ?? 'legend') as ListKind,
  /** Number of sidebar rows, without headers. */
  rows: num('rows', 132),
  /** 'known': the list is told every height. 'measured': it has to find out. */
  heights: (q.get('heights') ?? 'known') as 'known' | 'measured',
  /** Row text wraps to one to four lines, so heights can't be calculated up front. */
  dynamic: flag('dynamic'),
  /** false: every component builds its own copy of the row's style sheet. */
  sharedStyles: flag('sharedStyles', true),
  /** false: the click handler is a new function after every click. */
  stableClick: flag('stableClick', true),
  /** Pixels rendered beyond the visible part, on each side. */
  draw: num('draw', 250),
  // LegendList
  recycle: flag('recycle'),
  immediate: flag('immediate'),
  // FlatList
  window: num('window', 3),
  /** Enough to fill the window at once. */
  initial: num('initial', 24),
  /** Start by itself, for looking at the page by hand. */
  auto: flag('auto', true),
}
