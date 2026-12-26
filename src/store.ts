import { useSyncExternalStore } from 'react'
import type { Item } from './data.ts'

/** A tiny store that behaves like Redux here: updates through it can't be split up by React. */
interface State { items: Item[]; selected: string | null }
let state: State = { items: [], selected: null }
const listeners = new Set<() => void>()

export const store = {
  get: () => state,
  set(next: Partial<State>) {
    state = { ...state, ...next }
    for (const listener of listeners) listener()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => select(state))
}

/** Counters that the measuring script reads. */
export const counts = { rows: 0, sheets: 0 }
