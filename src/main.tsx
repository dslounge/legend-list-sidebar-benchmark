import { type ComponentType, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { Text, View } from 'react-native'
import { createItems } from './data.ts'
import type { ListProps } from './lists/props.ts'
import { type ListKind, options } from './options.ts'
import { counts, store, useStore } from './store.ts'

// Only the list under test is downloaded, so the others can't influence its memory or start.
const load: Record<ListKind, () => Promise<ComponentType<ListProps>>> = {
  map: async () => { const { PlainList } = await import('./lists/PlainList.tsx'); return (p) => <PlainList {...p} batches={false} /> },
  batches: async () => { const { PlainList } = await import('./lists/PlainList.tsx'); return (p) => <PlainList {...p} batches /> },
  flatlist: async () => (await import('./lists/FlatListSidebar.tsx')).FlatListSidebar,
  legend: async () => (await import('./lists/LegendListSidebar.tsx')).LegendListSidebar,
  flash: async () => (await import('./lists/FlashListSidebar.tsx')).FlashListSidebar,
}

function App({ List }: { List: ComponentType<ListProps> }) {
  const items = useStore((s) => s.items)
  const selected = useStore((s) => s.selected)
  const onSelect = useCallback((id: string) => store.set({ selected: id }), options.stableClick ? [] : [selected])
  return (
    <>
      <View style={{ width: 340, height: '100%', padding: 8 }} nativeID="sidebar">
        {items.length > 0 && <List items={items} onSelect={onSelect} />}
      </View>
      <View style={{ flex: 1, padding: 24 }}>
        <Text style={{ color: '#d5d9e4' }}>{selected ? `Selected: ${selected}` : `${options.list}, ${options.rows} rows`}</Text>
      </View>
    </>
  )
}

const items = createItems(options.rows)
const List = await load[options.list]()
createRoot(document.getElementById('root')!).render(<App List={List} />)

/** What bench/run.mjs uses. The list stays empty until show() is called. */
const bench = { counts, items: items.length, show: () => store.set({ items }) }
Object.assign(window, { __bench: bench })
if (options.auto) requestAnimationFrame(bench.show)
