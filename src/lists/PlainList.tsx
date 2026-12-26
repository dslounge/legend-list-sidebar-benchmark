import { useEffect, useState } from 'react'
import { ScrollView } from 'react-native'
import { ItemView } from '../Row.tsx'
import type { ListProps } from './props.ts'

const FIRST = 14
const STEP = 14

/** Every row is mounted, either in one go or in small pieces, one per frame. No virtualization. */
export function PlainList({ items, onSelect, batches }: ListProps & { batches: boolean }) {
  const [limit, setLimit] = useState(FIRST)
  const shown = batches ? Math.min(limit, items.length) : items.length
  useEffect(() => {
    if (!batches || shown >= items.length) return
    let frame = 0
    // Let the first rows reach the screen before doing more work.
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(() => setLimit((n) => n + STEP))
    }, limit === FIRST ? 220 : 0)
    return () => { clearTimeout(timer); cancelAnimationFrame(frame) }
  }, [batches, items.length, limit, shown])
  return (
    <ScrollView style={{ flex: 1 }}>
      {items.slice(0, shown).map((item) => <ItemView key={item.key} item={item} onSelect={onSelect} />)}
    </ScrollView>
  )
}
