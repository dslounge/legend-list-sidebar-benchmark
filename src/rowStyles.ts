import { useMemo } from 'react'
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native'
import { options } from './options.ts'
import { counts } from './store.ts'

const text = (size: number, color: string, extra: TextStyle = {}): TextStyle => ({
  fontFamily: 'system-ui, sans-serif', fontSize: size, lineHeight: size + 5, color, ...extra,
})
const chip = (color: string): ViewStyle => ({
  height: 16, paddingHorizontal: 4, borderRadius: 3, borderWidth: 1, borderColor: `${color}55`,
  backgroundColor: `${color}1a`, flexDirection: 'row', alignItems: 'center', gap: 3,
})

/** One sheet for everything inside a row, about as large as the one in the real app. */
function createRowStyles() {
  counts.sheets++
  return StyleSheet.create({
    row: { height: 44, paddingHorizontal: 10, justifyContent: 'center', gap: 2, position: 'relative' },
    rowDynamic: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 4, justifyContent: 'center', gap: 2 },
    rowSelected: { backgroundColor: '#2b3245' },
    line: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
    lineEnd: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 },
    title: text(13, '#d5d9e4', { flexShrink: 1, fontWeight: '500' }),
    titleSelected: text(13, '#ffffff', { flexShrink: 1, fontWeight: '600' }),
    branch: text(11, '#8a91a5', { flexShrink: 1 }),
    age: text(11, '#737a8e'),
    count: text(10, '#a7adbd'),
    icon: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    iconDot: { width: 5, height: 5, borderRadius: 3 },
    dots: { flexDirection: 'row', gap: 2, alignItems: 'center' },
    dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#7aa2f7' },
    dotIdle: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#454b5c' },
    changed: chip('#e0af68'),
    untracked: chip('#7dcfff'),
    pr: chip('#9ece6a'),
    action: { width: 18, height: 18, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
    actionShape: { width: 8, height: 8, borderRadius: 2, borderWidth: 1, borderColor: '#5a6176' },
    clusterHead: { height: 36, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
    clusterTitle: text(12, '#b7bdcc', { fontWeight: '600' }),
    clusterShape: { width: 10, height: 10, borderRadius: 2, borderWidth: 1, borderColor: '#8a91a5' },
    divider: { height: 1, backgroundColor: '#2a2e38' },
    // Not used by every row, just as in a real sheet that several layouts share.
    hover: { backgroundColor: '#20242e', borderColor: '#333949', borderWidth: 1 },
    pressed: { backgroundColor: '#262b37', transform: [{ scale: 0.995 }] },
    unread: { position: 'absolute', left: 3, top: 19, width: 5, height: 5, borderRadius: 3, backgroundColor: '#f7768e' },
    warning: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: '#f7768e22', borderWidth: 1, borderColor: '#f7768e66' },
    warningText: text(11, '#f7768e', { fontWeight: '600', letterSpacing: 0.2 }),
    progressTrack: { height: 3, borderRadius: 2, backgroundColor: '#2a2e38', overflow: 'hidden', flexGrow: 1 },
    progressFill: { height: 3, borderRadius: 2, backgroundColor: '#7aa2f7', width: '40%' },
  })
}

const shared = options.sharedStyles ? createRowStyles() : null

export function useRowStyles() {
  // The slow way looks harmless: useMemo keeps the sheet, but only for this one component.
  // The option never changes while the page is open, so the order of hooks is stable.
  return shared ?? useMemo(createRowStyles, [])
}
