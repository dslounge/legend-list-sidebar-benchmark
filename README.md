# Sidebar benchmark: FlatList, LegendList and FlashList on the web

A private React Native Web app has a sidebar with a few hundred agent sessions, grouped into project cards. Loading it froze the page, so we tried several list components. In that app FlatList looked slightly faster than LegendList, which surprised us. This repo rebuilds the situation with made-up data to find out why.

**The short answer:** the lists are equally fast here in normal use, and each has one clear strength. LegendList never shows an empty area after a jump. FlatList fills the window sooner on a slow processor and works less while scrolling. Our first explanation, that we had set LegendList up wrong, turned out to be wrong.

## Findings

Medians of 5 loads in Chromium 161 on an Apple M4. [All results](results/report.md) also show the spread.

| 528 rows, normal speed | Every row on the page | FlatList | LegendList | FlashList |
|---|---|---|---|---|
| Window full of rows | 85 ms | 21 ms | 34 ms | 16 ms |
| Page thread busy per click | 33 ms | 9 ms | 5 ms | 7 ms |
| Page thread busy while scrolling 18,000 px | 360 ms | 303 ms | 374 ms | 408 ms |
| Right rows visible after a jump | 15 ms | 26 ms | 15 ms | 35 ms |
| Empty pixels right after a jump (window: 954) | 0 | 888 | **0** | 900 |
| Elements in the sidebar | 16,392 | 927 | 698 | 696 |
| JavaScript memory | 45 MB | 9 MB | 8 MB | 9 MB |

The load times of the three lists are too close to rank them: LegendList's middle half reaches from 17 to 37 ms, and the same setup took 21 and 23 ms in other suites. None of them drops more than one frame while scrolling.

| 528 rows, processor slowed down 4 times | FlatList | LegendList | FlashList |
|---|---|---|---|
| Window full of rows | **45 ms** | 71 ms | 80 ms |
| Longest freeze while loading | about 50 ms | 67 ms | 70 ms |
| Page thread busy during the whole load | 100 ms | 111 ms | 115 ms |
| Page thread busy while scrolling | **819 ms** | 1,232 ms | 1,254 ms |
| Right rows visible after a jump | 31 ms | 32 ms | 89 ms |

1. **All three remove the problem.** The sidebar's first version (`original`: every row mounted, a style sheet per component, a new click handler every time) freezes for 369 ms with 528 rows. Any list component brings that below 50 ms.
2. **LegendList is the only one without empty frames after a jump.** FlatList and FlashList show an almost empty window for at least one frame when you drag the scrollbar. LegendList draws the new rows before the browser paints.
3. **LegendList doesn't need to know the heights.** With text that wraps to different heights (`dynamic`), it is as fast as before. Without `getItemLayout`, FlatList guesses its length, and the end moves away while you scroll.
4. **FlatList is ahead only when the rows are expensive or the processor is slow.** That matches the app, whose rows are heavier than these: its longest freeze with 528 rows was 89 ms with FlatList and 129 ms with LegendList.

## Why FlatList is ahead on a slow processor

LegendList puts *fewer* rows on the page in its first step: 16, and FlatList 22. The extra time isn't spent on rows. `node bench/profile.mjs` shows two things that FlatList doesn't have, at 4 times slowdown:

- about 20 ms in LegendList's own code,
- about 10 to 13 ms in `getBoundingClientRect`.

`node bench/measure-calls.mjs` counts those calls. LegendList measures every row container, **also when `getFixedItemSize` returns the height of every row:**

| Calls of `getBoundingClientRect` | FlatList | LegendList, fixed heights | LegendList, measured heights |
|---|---|---|---|
| While loading | 0 | 29 | 29 |
| While scrolling down 9,000 px | 0 | 175 | 175 |

The function that uses the result (`applyItemSize`) does stop early when the fixed size is already known, but by then the browser has done the measuring. The size across the list may still be needed, so this can be on purpose. Skipping it for vertical lists with fixed heights looks like the most promising change. We haven't tried it, so we don't know how much it would save.

[#613 "Web: 3.x container measurement forces more style recalcs than 3.0.0-beta.44 during long scrolls"](https://github.com/LegendApp/legend-list/issues/613) describes something similar for long chats.

## Assumptions we got wrong

- **"Our LegendList had recycling off, so the comparison was unfair."** We expected `recycleItems` to help. It makes no difference that we can measure at normal speed. Slowed down 4 times, scrolling even took a little longer with it (1,232 and 1,118 ms). A recycled row here gets all new texts, so React has nearly everything to do again.
- **"LegendList draws more rows at first."** It draws fewer.
- **"FlatList scrolls with less work because the lists keep different amounts of rows ready."** With the same area kept ready for all three (`buffer`), the order stays the same, though the gap to LegendList is small with 250 pixels (352 and 383 ms).
- **"FlatList was measured fairly."** Not at first. It started with 16 rows, which don't fill the window. It uses 24 now, and the old setting is in the results as `flatlist, 16 first rows`.
- **"The numbers of the first run were right."** The whole set ran twice. Three measurements were wrong in the first run: long tasks weren't recorded, "window full" didn't exist, and the last row was looked for too impatiently.

## Limits

- One computer, one browser, no phones, and nothing native. LegendList is made for React Native too, and this says nothing about it there.
- Rows are simpler than in the real app, and the data is made up.
- Other programs were running (load average about 10 on 10 cores). Variants take turns, so this hits all of them, but differences of a few milliseconds mean nothing.
- LegendList adds about 58 KB of compressed JavaScript in this build, FlashList about 33 KB, and FlatList comes with React Native Web.

## Running it

```sh
npm install
npx playwright install chromium
npm run build
node bench/run.mjs smoke        # a quick try
node bench/run.mjs sidebar      # any suite in bench/variants.mjs, with an optional number of rounds
node bench/report.mjs           # tables from results/*.json
npm run dev                     # look at it: http://localhost:5173/?list=legend&recycle=1&rows=528
```

| Suite | Question |
|---|---|
| `sidebar` | How do all versions compare with 132 and 528 rows? |
| `slow` | And with a processor that is 4 times slower? |
| `first` | Does the area outside the window explain LegendList's first draw? |
| `buffer` | What if all lists keep the same area ready? |
| `options` | Which LegendList options matter? |
| `dynamic` | What if nobody knows the heights? |
| `long` | 5,000 rows |

Every load does the same: the rows arrive at once, four clicks, a fast scroll down and up, five jumps, and a check that the last row can be reached. `Page thread busy` counts only the time the page's own thread worked, so it's the steadiest number. `src/lists/` has the setup of each list. If one of them could be set up better, we'd like to know.

Versions: `@legendapp/list` 3.10.0, `@shopify/flash-list` 2.3.3, `react-native-web` 0.21.2, React 19.2.3.
