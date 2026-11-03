import { timestamp, uuid } from './random'
import { type KeyValueStore, readJSON, writeJSON } from './storage'

export interface SavedListItem {
  id: string
  text: string
  position: number
}

export interface SavedListHistoryEntry {
  id: string
  values: string[]
  generatedAt: number
}

export interface SavedList {
  id: string
  name: string
  position: number
  selectedCount: number
  countSelection: number
  customCountText: string
  allowsRepetition: boolean
  usedItemIDs: string[]
  createdAt: number
  updatedAt: number
  items: SavedListItem[]
  history: SavedListHistoryEntry[]
}

export const LISTS_KEY = 'lists.v1'

export function makeItem(text: string, position: number, id: string = uuid()): SavedListItem {
  return { id, text, position }
}

export function makeHistoryEntry(values: string[], generatedAt: number = timestamp()): SavedListHistoryEntry {
  return { id: uuid(), values, generatedAt }
}

export function makeList(
  name: string,
  options: {
    position?: number
    selectedCount?: number
    countSelection?: number
    customCountText?: string
    allowsRepetition?: boolean
    usedItemIDs?: string[]
    items?: SavedListItem[]
  } = {},
): SavedList {
  const selectedCount = options.selectedCount ?? 1
  const countSelection = options.countSelection ?? ([1, 2, 3].includes(selectedCount) ? selectedCount : 0)
  const now = timestamp()
  return {
    id: uuid(),
    name,
    position: options.position ?? 0,
    selectedCount,
    countSelection,
    customCountText: options.customCountText ?? (countSelection === 0 ? String(selectedCount) : ''),
    allowsRepetition: options.allowsRepetition ?? false,
    usedItemIDs: options.usedItemIDs ?? [],
    createdAt: now,
    updatedAt: now,
    items: options.items ?? [],
    history: [],
  }
}

export const orderedItems = (list: SavedList): SavedListItem[] => [...list.items].sort((a, b) => a.position - b.position)

export const orderedHistory = (list: SavedList): SavedListHistoryEntry[] =>
  [...list.history].sort((a, b) => b.generatedAt - a.generatedAt)

export const sortedByPosition = (lists: SavedList[]): SavedList[] => [...lists].sort((a, b) => a.position - b.position)

export const cloneLists = (lists: SavedList[]): SavedList[] => structuredClone(lists)

const isLists = (value: unknown): value is SavedList[] => Array.isArray(value)

export function loadLists(store: KeyValueStore): SavedList[] {
  return readJSON(store, LISTS_KEY, isLists) ?? []
}

export function saveLists(store: KeyValueStore, lists: SavedList[]): void {
  writeJSON(store, LISTS_KEY, lists)
}

export const compareNames = (a: string, b: string): number => a.localeCompare(b, undefined, { sensitivity: 'accent' })
