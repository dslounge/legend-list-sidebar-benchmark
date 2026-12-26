import { FlashList } from '@shopify/flash-list'
import { useCallback } from 'react'
import { View } from 'react-native'
import { type Item, itemType } from '../data.ts'
import { options } from '../options.ts'
import { ItemView } from '../Row.tsx'
import { keyOf, type ListProps } from './props.ts'

/** FlashList 2 always measures its rows and always recycles them. */
export function FlashListSidebar({ items, onSelect }: ListProps) {
  const renderItem = useCallback(({ item }: { item: Item }) => <ItemView item={item} onSelect={onSelect} />, [onSelect])
  return (
    <View style={{ flex: 1 }}>
      <FlashList data={items} renderItem={renderItem} keyExtractor={keyOf} getItemType={itemType} drawDistance={options.draw} />
    </View>
  )
}
