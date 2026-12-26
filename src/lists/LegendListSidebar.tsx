import { LegendList } from '@legendapp/list/react-native'
import { useCallback } from 'react'
import { HEIGHT, heightOf, type Item, itemType } from '../data.ts'
import { options } from '../options.ts'
import { ItemView } from '../Row.tsx'
import { keyOf, type ListProps } from './props.ts'

export function LegendListSidebar({ items, onSelect }: ListProps) {
  const renderItem = useCallback(({ item }: { item: Item }) => <ItemView item={item} onSelect={onSelect} />, [onSelect])
  return (
    <LegendList
      style={{ flex: 1 }}
      data={items}
      renderItem={renderItem}
      keyExtractor={keyOf}
      getItemType={itemType}
      estimatedItemSize={HEIGHT.row}
      getFixedItemSize={options.heights === 'known' ? heightOf : undefined}
      drawDistance={options.draw}
      recycleItems={options.recycle}
      showImmediately={options.immediate}
    />
  )
}
