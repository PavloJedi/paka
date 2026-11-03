import { expect, test } from 'vitest'
import { reconcileUsedItemIDs } from '../src/services/listRandomizer'
import { loadLists, makeHistoryEntry, makeItem, makeList, orderedHistory, orderedItems, saveLists, sortedByPosition } from '../src/services/lists'
import { uuid } from '../src/services/random'
import { memoryStore } from '../src/services/storage'

test('store reopens lists with preferences usage and snapshots', () => {
  const store = memoryStore()
  const [firstID, secondID, thirdID] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]
  const list = makeList('Weekend plans', {
    position: 4,
    selectedCount: 37,
    countSelection: 0,
    customCountText: '37',
    allowsRepetition: true,
    usedItemIDs: [thirdID, firstID],
    items: [makeItem('Third', 2, thirdID), makeItem('First', 0, firstID), makeItem('Second', 1, secondID)],
  })
  list.history = [makeHistoryEntry(['First', 'Second'], 1_000_000), makeHistoryEntry(['Third'], 2_000_000)]
  saveLists(store, [list])

  const lists = sortedByPosition(loadLists(store))
  const restored = lists[0]
  expect(lists).toHaveLength(1)
  expect(restored.name).toBe('Weekend plans')
  expect(restored.position).toBe(4)
  expect(restored.selectedCount).toBe(37)
  expect(restored.countSelection).toBe(0)
  expect(restored.customCountText).toBe('37')
  expect(restored.allowsRepetition).toBe(true)
  expect(new Set(restored.usedItemIDs)).toEqual(new Set([firstID, thirdID]))
  expect(orderedItems(restored).map((item) => item.text)).toEqual(['First', 'Second', 'Third'])
  expect(orderedItems(restored).map((item) => item.position)).toEqual([0, 1, 2])
  expect(orderedHistory(restored).map((entry) => entry.values)).toEqual([['Third'], ['First', 'Second']])
  expect(restored.items).toHaveLength(3)
  expect(restored.history).toHaveLength(2)
})

test('store persists edits and cascades after fresh load', () => {
  const store = memoryStore()
  const keptID = crypto.randomUUID()
  const deletedID = crypto.randomUUID()
  const list = makeList('Before rename', {
    selectedCount: 2,
    usedItemIDs: [keptID],
    items: [makeItem('Before edit', 0, keptID), makeItem('Delete me', 1, deletedID)],
  })
  list.history = [makeHistoryEntry(['Before edit'])]
  saveLists(store, [list])

  const editing = loadLists(store)[0]
  editing.name = 'After rename'
  editing.items.find((item) => item.id === keptID)!.text = 'After edit'
  editing.items = editing.items.filter((item) => item.id !== deletedID)
  reconcileUsedItemIDs(editing)
  saveLists(store, [editing])

  const reloaded = loadLists(store)[0]
  expect(reloaded.name).toBe('After rename')
  expect(orderedItems(reloaded).map((item) => item.text)).toEqual(['After edit'])
  expect(reloaded.usedItemIDs).toEqual([keptID])
  expect(reloaded.history[0].values).toEqual(['Before edit'])

  saveLists(store, loadLists(store).filter((entry) => entry.id !== reloaded.id))
  expect(loadLists(store)).toEqual([])
})

test('store persists reordered lists and items', () => {
  const store = memoryStore()
  saveLists(store, [
    makeList('First', { position: 0, items: [makeItem('One', 0), makeItem('Two', 1)] }),
    makeList('Second', { position: 1 }),
  ])

  const lists = loadLists(store)
  const first = lists.find((list) => list.name === 'First')!
  const second = lists.find((list) => list.name === 'Second')!
  first.position = 1
  second.position = 0
  const items = orderedItems(first)
  items[0].position = 1
  items[1].position = 0
  saveLists(store, lists)

  const reloaded = sortedByPosition(loadLists(store))
  expect(reloaded.map((list) => list.name)).toEqual(['Second', 'First'])
  expect(orderedItems(reloaded[1]).map((item) => item.text)).toEqual(['Two', 'One'])
})

test('corrupt lists storage starts empty', () => {
  const store = memoryStore()
  store.setItem('lists.v1', '{oops')
  expect(loadLists(store)).toEqual([])
})

test('uuid works without crypto.randomUUID', () => {
  const original = crypto.randomUUID
  Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true })
  try {
    const ids = new Set(Array.from({ length: 50 }, () => uuid()))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(makeList('Food').id).not.toBe(makeItem('Pizza', 0).id)
  } finally {
    Object.defineProperty(crypto, 'randomUUID', { value: original, configurable: true })
  }
})
