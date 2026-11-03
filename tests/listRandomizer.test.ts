import { expect, test } from 'vitest'
import {
  MAXIMUM_HISTORY_ENTRIES,
  clearHistory,
  generateForList,
  generateForLists,
  generateFromItems,
  reconcileUsedItemIDs,
  resetUsed,
} from '../src/services/listRandomizer'
import { makeHistoryEntry, makeItem, makeList } from '../src/services/lists'

const makeItems = (values: string[]) =>
  values.map((value, index) => makeItem(value, index, `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`))
const reason = (value: object) => expect.objectContaining({ reason: value })

test('generates single and multiple items', () => {
  const items = makeItems(['A', 'B', 'C'])
  const one = generateFromItems(items, 1, false, new Set(), () => 0)
  const many = generateFromItems(items, 3, false, new Set(), () => 0)
  expect(one.values).toEqual(['A'])
  expect(many.values).toEqual(['A', 'B', 'C'])
  expect(new Set(many.itemIDs).size).toBe(3)
})

test('rejects empty and too large requests', () => {
  expect(() => generateFromItems([], 1, false, new Set())).toThrow(reason({ kind: 'emptyList' }))
  expect(() => generateFromItems(makeItems(['A']), 101, true, new Set())).toThrow(
    reason({ kind: 'tooMany', requested: 101, available: 100 }),
  )
})

test('no repeat persists until reset', () => {
  const list = makeList('Choices', { items: makeItems(['A', 'B']) })
  const first = generateForList(list)
  const second = generateForList(list)
  expect(first.itemIDs.some((id) => second.itemIDs.includes(id))).toBe(false)
  expect(() => generateForList(list)).toThrow(reason({ kind: 'exhausted', remaining: 0 }))
  resetUsed(list)
  expect(generateForList(list).values).toHaveLength(1)
})

test('reports remaining items when current request cannot fit', () => {
  const items = makeItems(['A', 'B', 'C'])
  expect(() => generateFromItems(items, 2, false, new Set(items.slice(0, 2).map((item) => item.id)))).toThrow(
    reason({ kind: 'exhausted', remaining: 1 }),
  )
})

test('repeated draws are remembered and edits keep identity', () => {
  const items = makeItems(['Old', 'Other'])
  const list = makeList('Choices', { allowsRepetition: true, items })
  generateForList(list)
  expect(list.usedItemIDs.length).toBeGreaterThan(0)
  const usedID = list.usedItemIDs[0]
  const usedItem = items.find((item) => item.id === usedID)!
  usedItem.text = 'Renamed'
  list.allowsRepetition = false
  expect(generateForList(list).itemIDs.every((id) => id !== usedID)).toBe(true)
})

test('deleting used item reconciles IDs', () => {
  const items = makeItems(['A', 'B'])
  const list = makeList('Choices', { usedItemIDs: [items[0].id], items })
  list.items = list.items.filter((item) => item.id !== items[0].id)
  reconcileUsedItemIDs(list)
  expect(list.usedItemIDs).toEqual([])
})

test('singleton can generate repeated batch without duplicate used IDs', () => {
  const item = makeItems(['Only'])[0]
  const list = makeList('One', { selectedCount: 3, allowsRepetition: true, items: [item] })
  const generation = generateForList(list)
  expect(generation.values).toEqual(['Only', 'Only', 'Only'])
  expect(list.usedItemIDs).toEqual([item.id])
})

test('selects up to available unique items and keeps duplicate labels distinct', () => {
  const generation = generateFromItems(makeItems(['Same', 'Same', 'Other']), 3, false, new Set(), () => 0)
  expect(generation.values).toEqual(['Same', 'Same', 'Other'])
  expect(new Set(generation.itemIDs).size).toBe(3)
  expect(generation.itemIDs[0]).not.toBe(generation.itemIDs[1])
})

test('rejects zero and negative counts', () => {
  const items = makeItems(['A'])
  expect(() => generateFromItems(items, 0, true, new Set())).toThrow(reason({ kind: 'tooMany', requested: 0, available: 100 }))
  expect(() => generateFromItems(items, -1, true, new Set())).toThrow(reason({ kind: 'tooMany', requested: -1, available: 100 }))
})

test('failed generation does not change used IDs or history', () => {
  const item = makeItems(['A'])[0]
  const list = makeList('One', { selectedCount: 2, items: [item] })
  list.history.push(makeHistoryEntry(['Earlier']))
  const originalUsedIDs = [...list.usedItemIDs]
  const originalHistory = list.history.map((entry) => entry.id)
  expect(() => generateForList(list)).toThrow(reason({ kind: 'tooMany', requested: 2, available: 1 }))
  expect(list.usedItemIDs).toEqual(originalUsedIDs)
  expect(list.history.map((entry) => entry.id)).toEqual(originalHistory)
})

test('selected lists draw from combined pool and remember the owning list', () => {
  const firstItem = makeItem('A', 0)
  const secondItem = makeItem('B', 0)
  const first = makeList('First', { items: [firstItem] })
  const second = makeList('Second', { items: [secondItem] })
  const generation = generateForLists([first, second], 2)
  expect(new Set(generation.values)).toEqual(new Set(['A', 'B']))
  expect(first.usedItemIDs).toEqual([firstItem.id])
  expect(second.usedItemIDs).toEqual([secondItem.id])
  expect(first.history[0]?.values).toEqual(['A'])
  expect(second.history[0]?.values).toEqual(['B'])
})

test('combined no repeat honors used IDs across selected lists', () => {
  const firstItem = makeItem('A', 0)
  const secondItem = makeItem('B', 0)
  const first = makeList('First', { usedItemIDs: [firstItem.id], items: [firstItem] })
  const second = makeList('Second', { items: [secondItem] })
  const generation = generateForLists([first, second], 1)
  expect(generation.itemIDs).toEqual([secondItem.id])
  expect(first.usedItemIDs).toEqual([firstItem.id])
  expect(second.usedItemIDs).toEqual([secondItem.id])
})

test('trims and clears history keeping snapshots', () => {
  const list = makeList('History', { allowsRepetition: true, items: makeItems(['A']) })
  for (let index = 0; index <= MAXIMUM_HISTORY_ENTRIES; index++) generateForList(list)
  expect(list.history).toHaveLength(MAXIMUM_HISTORY_ENTRIES)
  const snapshot = list.history[0]
  const snapshotValues = [...snapshot.values]
  list.items[0].text = 'Renamed'
  expect(snapshot.values).toEqual(snapshotValues)
  clearHistory(list)
  expect(list.history).toEqual([])
})

test('trimming keeps the newest entries', () => {
  const list = makeList('History', { allowsRepetition: true, items: makeItems(['A']) })
  for (let index = 0; index < 25; index++) generateForList(list)
  const kept = list.history.map((entry) => entry.generatedAt)
  expect(Math.min(...kept)).toBeGreaterThan(0)
  expect(list.history).toHaveLength(20)
  expect(kept).toEqual([...kept].sort((a, b) => a - b))
})
