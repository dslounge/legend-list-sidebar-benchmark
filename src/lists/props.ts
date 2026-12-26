import type { Item } from '../data.ts'

export interface ListProps { items: Item[]; onSelect: (id: string) => void }
export const keyOf = (item: Item) => item.key
