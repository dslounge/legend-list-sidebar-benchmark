import { memo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Agent, Item } from './data.ts'
import { options } from './options.ts'
import { useRowStyles } from './rowStyles.ts'
import { counts, useStore } from './store.ts'

const WorkIcon = memo(function WorkIcon({ color }: { color: string }) {
  const s = useRowStyles()
  return <View style={[s.icon, { borderColor: color }]}><View style={[s.iconDot, { backgroundColor: color }]} /></View>
})

const Activity = memo(function Activity({ working }: { working: boolean }) {
  const s = useRowStyles()
  const dot = working ? s.dot : s.dotIdle
  return <View style={s.dots}><View style={dot} /><View style={dot} /><View style={dot} /></View>
})

const Changes = memo(function Changes({ changed, untracked }: { changed: number; untracked: number }) {
  const s = useRowStyles()
  return (
    <>
      <View style={s.changed}><View style={s.actionShape} /><Text style={s.count}>{changed}</Text></View>
      <View style={s.untracked}><View style={s.actionShape} /><Text style={s.count}>{untracked}</Text></View>
    </>
  )
})

const PullRequest = memo(function PullRequest({ number }: { number?: number }) {
  const s = useRowStyles()
  if (!number) return null
  return <View style={s.pr}><View style={s.actionShape} /><Text style={s.count}>{number}</Text></View>
})

const Action = memo(function Action({ label }: { label: string }) {
  const s = useRowStyles()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} style={s.action}><View style={s.actionShape} /></Pressable>
})

const AgentRow = memo(function AgentRow({ agent, color, onSelect }: {
  agent: Agent; color: string; onSelect: (id: string) => void
}) {
  const s = useRowStyles()
  counts.rows++
  const selected = useStore((state) => state.selected === agent.id)
  return (
    <Pressable
      accessibilityRole="button"
      nativeID={`agent-${agent.id}`}
      onPress={() => onSelect(agent.id)}
      style={[options.dynamic ? s.rowDynamic : s.row, selected && s.rowSelected]}
    >
      <View style={s.line}>
        <WorkIcon color={color} />
        <Text style={selected ? s.titleSelected : s.title} numberOfLines={options.dynamic ? undefined : 1}>{agent.title}</Text>
        <View style={s.lineEnd}><Activity working={agent.working} /><Text style={s.age}>{agent.age}</Text></View>
      </View>
      <View style={s.line}>
        <Text style={s.branch} numberOfLines={1}>{agent.branch}</Text>
        <Changes changed={agent.changed} untracked={agent.untracked} />
        <PullRequest number={agent.pr} />
        <View style={s.lineEnd}><Action label="Pin" /><Action label="More" /></View>
      </View>
    </Pressable>
  )
})

const card = StyleSheet.create({
  heading: { height: 28, justifyContent: 'flex-end', paddingHorizontal: 4 },
  headingText: { color: '#8a91a5', fontSize: 11, fontFamily: 'system-ui, sans-serif' },
  gap: { paddingTop: 8 },
  header: { height: 37, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 },
  headerText: { color: '#e4e7ef', fontSize: 13, fontWeight: '600', fontFamily: 'system-ui, sans-serif' },
  headerCount: { marginLeft: 'auto', color: '#737a8e', fontSize: 11, fontFamily: 'system-ui, sans-serif' },
  headerIcon: { width: 16, height: 16, borderRadius: 4 },
  // A project is one card. In a flat list every item draws its own slice of it.
  slice: { backgroundColor: '#1a1d24', borderColor: '#2a2e38', borderLeftWidth: 1, borderRightWidth: 1 },
  first: { borderTopWidth: 1, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 },
})

export const ItemView = memo(function ItemView({ item, onSelect }: { item: Item; onSelect: (id: string) => void }) {
  const s = useRowStyles()
  if (item.type === 'heading') return <View style={card.heading}><Text style={card.headingText}>{item.text}</Text></View>
  if (item.type === 'header') {
    return (
      <View style={card.gap}>
        <View style={[card.slice, card.first, card.header]}>
          <View style={[card.headerIcon, { backgroundColor: item.color }]} />
          <Text style={card.headerText}>{item.project}</Text>
          <Text style={card.headerCount}>{item.count}</Text>
        </View>
      </View>
    )
  }
  return (
    <View style={[card.slice, item.last && card.last]}>
      {item.divider && <View style={s.divider} />}
      {item.agents.length > 1 && (
        <View style={s.clusterHead}><View style={s.clusterShape} /><Text style={s.clusterTitle}>{item.agents[0].branch}</Text></View>
      )}
      {item.agents.map((agent) => <AgentRow key={agent.id} agent={agent} color={item.color} onSelect={onSelect} />)}
    </View>
  )
})
