import { type RandomIndex, randomIndex, timestamp } from './random'
import { type SavedList, type SavedListItem, makeHistoryEntry, orderedHistory } from './lists'

export const MAXIMUM_COUNT = 100
export const MAXIMUM_HISTORY_ENTRIES = 20

export type GenerationErrorKind =
  | { kind: 'emptyList' }
  | { kind: 'tooMany'; requested: number; available: number }
  | { kind: 'exhausted'; remaining: number }

export class ListGenerationError extends Error {
  constructor(readonly reason: GenerationErrorKind) {
    super(describe(reason))
  }
}

function describe(reason: GenerationErrorKind): string {
  switch (reason.kind) {
    case 'emptyList':
      return 'Add at least one item before generating.'
    case 'tooMany':
      return `You requested ${reason.requested} items, but this list can provide ${reason.available}.`
    case 'exhausted':
      if (reason.remaining === 0) return 'Every item has already been used. Reset this list to start over.'
      return `Only ${reason.remaining} unused ${reason.remaining === 1 ? 'item remains' : 'items remain'}. Reset this list or choose a smaller count.`
  }
}

export interface Generation {
  itemIDs: string[]
  values: string[]
}

const union = (first: string[], second: string[]) => [...new Set([...first, ...second])]

export function generateFromItems(
  items: SavedListItem[],
  count: number,
  allowsRepetition: boolean,
  usedItemIDs: Set<string>,
  random: RandomIndex = randomIndex,
): Generation {
  const usableItems = items.filter((item) => item.text.trim() !== '').sort((a, b) => a.position - b.position)

  if (usableItems.length === 0) throw new ListGenerationError({ kind: 'emptyList' })
  if (!(count >= 1 && count <= MAXIMUM_COUNT)) {
    throw new ListGenerationError({ kind: 'tooMany', requested: count, available: MAXIMUM_COUNT })
  }

  const selected: SavedListItem[] = []
  if (allowsRepetition) {
    for (let index = 0; index < count; index++) selected.push(usableItems[random(usableItems.length)])
    return { itemIDs: selected.map((item) => item.id), values: selected.map((item) => item.text) }
  }

  if (count > usableItems.length) {
    throw new ListGenerationError({ kind: 'tooMany', requested: count, available: usableItems.length })
  }

  const available = usableItems.filter((item) => !usedItemIDs.has(item.id))
  if (available.length === 0) throw new ListGenerationError({ kind: 'exhausted', remaining: 0 })
  if (count > available.length) throw new ListGenerationError({ kind: 'exhausted', remaining: available.length })

  for (let index = 0; index < count; index++) selected.push(available.splice(random(available.length), 1)[0])
  return { itemIDs: selected.map((item) => item.id), values: selected.map((item) => item.text) }
}

export function generateForList(list: SavedList, random: RandomIndex = randomIndex): Generation {
  reconcileUsedItemIDs(list)
  const generation = generateFromItems(list.items, list.selectedCount, list.allowsRepetition, new Set(list.usedItemIDs), random)
  list.usedItemIDs = union(list.usedItemIDs, generation.itemIDs)
  list.history.push(makeHistoryEntry(generation.values))
  trimHistory(list)
  list.updatedAt = timestamp()
  return generation
}

export function generateForLists(lists: SavedList[], count: number, random: RandomIndex = randomIndex): Generation {
  if (lists.length === 0) throw new ListGenerationError({ kind: 'emptyList' })
  for (const list of lists) reconcileUsedItemIDs(list)

  const combinedItems = lists.flatMap((list) => list.items)
  const usedIDs = new Set(lists.flatMap((list) => list.usedItemIDs))
  const allowsRepetition = lists.every((list) => list.allowsRepetition)
  const generation = generateFromItems(combinedItems, count, allowsRepetition, usedIDs, random)

  const selectedIDs = new Set(generation.itemIDs)
  for (const list of lists) {
    const drawnHere = list.items.filter((item) => selectedIDs.has(item.id)).map((item) => item.id)
    if (drawnHere.length === 0) continue
    const listItemIDs = new Set(list.items.map((item) => item.id))
    const attributedValues = generation.values.filter((_, index) => listItemIDs.has(generation.itemIDs[index]))
    list.usedItemIDs = union(list.usedItemIDs, drawnHere)
    list.history.push(makeHistoryEntry(attributedValues))
    trimHistory(list)
    list.updatedAt = timestamp()
  }
  return generation
}

export function resetUsed(list: SavedList): void {
  list.usedItemIDs = []
  list.updatedAt = timestamp()
}

export function clearHistory(list: SavedList): void {
  list.history = []
  list.updatedAt = timestamp()
}

export function reconcileUsedItemIDs(list: SavedList): void {
  const itemIDs = new Set(list.items.map((item) => item.id))
  list.usedItemIDs = [...new Set(list.usedItemIDs)].filter((id) => itemIDs.has(id))
}

export function trimHistory(list: SavedList): void {
  const overflow = orderedHistory(list).slice(MAXIMUM_HISTORY_ENTRIES)
  if (overflow.length === 0) return
  const overflowIDs = new Set(overflow.map((entry) => entry.id))
  list.history = list.history.filter((entry) => !overflowIDs.has(entry.id))
}
