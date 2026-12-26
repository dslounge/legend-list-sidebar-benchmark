// Every variant is one address. Names are used in the results.
const known = { heights: 'known' }
export const VARIANTS = {
  // What the sidebar did at first: no list component, own style sheets everywhere, a new click handler every time.
  original: { list: 'map', sharedStyles: 0, stableClick: 0 },
  map: { list: 'map' },
  batches: { list: 'batches' },
  flatlist: { list: 'flatlist', ...known },
  // Too few to fill the window, so the rest follows in a second step.
  'flatlist, 16 first rows': { list: 'flatlist', ...known, initial: 16 },
  // LegendList the way the first comparison had set it up.
  'legend (first try)': { list: 'legend', ...known, recycle: 0, immediate: 1 },
  legend: { list: 'legend', ...known, recycle: 1, immediate: 1 },
  flash: { list: 'flash' },
  // The same area kept ready outside the visible part for all three. FlatList counts in screens, the others in pixels.
  'flatlist, 250 px': { list: 'flatlist', ...known, window: 1.53 },
  'legend, one screen': { list: 'legend', ...known, recycle: 1, immediate: 1, draw: 938 },
  'flash, one screen': { list: 'flash', draw: 938 },
  // Nothing kept ready outside the visible part, to see what the first draw consists of.
  'legend, no buffer': { list: 'legend', ...known, recycle: 1, immediate: 1, draw: 0 },
  // Heights that only the browser knows.
  'flatlist, measured': { list: 'flatlist', heights: 'measured' },
  'legend, measured': { list: 'legend', heights: 'measured', recycle: 1 },
  // One option at a time.
  'legend, no options': { list: 'legend', heights: 'measured', recycle: 0, immediate: 0 },
  'legend, not immediate': { list: 'legend', ...known, recycle: 1, immediate: 0 },
}

// rounds: page loads per variant. cpu: slowdown of the processor, as in the browser's developer tools.
export const SUITES = {
  smoke: { rounds: 1, cpu: 1, rows: [528], variants: ['original', 'flatlist', 'legend', 'flash'] },
  sidebar: { rounds: 5, cpu: 1, rows: [132, 528], variants: ['original', 'map', 'batches', 'flatlist', 'legend (first try)', 'legend', 'flash'] },
  slow: { rounds: 5, cpu: 4, rows: [528], variants: ['batches', 'flatlist, 16 first rows', 'flatlist', 'legend (first try)', 'legend', 'flash'] },
  first: { rounds: 5, cpu: 4, rows: [528], variants: ['flatlist', 'legend', 'legend, no buffer'] },
  long: { rounds: 5, cpu: 1, rows: [5000], variants: ['flatlist', 'legend', 'flash'] },
  dynamic: { rounds: 5, cpu: 1, rows: [528], query: { dynamic: 1 }, variants: ['flatlist, measured', 'legend, measured', 'flash'] },
  buffer: { rounds: 5, cpu: 1, rows: [528], variants: ['flatlist, 250 px', 'legend', 'flash', 'flatlist', 'legend, one screen', 'flash, one screen'] },
  options: { rounds: 5, cpu: 1, rows: [528], variants: ['legend, no options', 'legend, measured', 'legend, not immediate', 'legend (first try)', 'legend'] },
}
