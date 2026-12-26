import { useCallback, useMemo } from 'react'
import { FlatList } from 'react-native'
import { heightOf, type Item } from '../data.ts'
import { options } from '../options.ts'
import { ItemView } from '../Row.tsx'
import { keyOf, type ListProps } from './props.ts'

export function FlatListSidebar({ items, onSelect }: ListProps) {
  const offsets = useMemo(() => {
    let at = 0
    return items.map((item) => { const start = at; at += heightOf(item); return start })
  }, [items])
  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({ index, offset: offsets[index], length: heightOf(items[index]) }),
    [items, offsets],
  )
  const renderItem = useCallback(({ item }: { item: Item }) => <ItemView item={item} onSelect={onSelect} />, [onSelect])
  return (
    <FlatList
      style={{ flex: 1 }}
      data={items}
      renderItem={renderItem}
      keyExtractor={keyOf}
      initialNumToRender={options.initial}
      windowSize={options.window}
      getItemLayout={options.heights === 'known' ? getItemLayout : undefined}
    />
  )
}
