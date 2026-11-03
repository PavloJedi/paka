import { useReducer, useSyncExternalStore } from 'react'
import { DisplayedResults } from './services/displayedResults'
import { type SavedList, cloneLists, loadLists, saveLists } from './services/lists'
import { NumberRandomizerService } from './services/numberRandomizer'
import { browserStore, readString, writeString } from './services/storage'
import { type Appearance, type RGBColor, ThemeSettings } from './services/theme'

export const store = browserStore()

interface Observable<T> {
  get: () => T
  set: (value: T) => void
  subscribe: (listener: () => void) => () => void
}

function observable<T>(initial: T, persist: (value: T) => void = () => {}): Observable<T> {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set: (next) => {
      value = next
      persist(next)
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

function stored<T>(key: string, fallback: T, decode: (text: string) => T | null, encode: (value: T) => string) {
  const text = readString(store, key)
  const initial = text === null ? fallback : decode(text) ?? fallback
  return observable(initial, (value) => writeString(store, key, encode(value)))
}

const storedString = (key: string, fallback: string) => stored(key, fallback, (text) => text, (value) => value)
const storedInt = (key: string, fallback: number) =>
  stored(key, fallback, (text) => (/^-?\d+$/.test(text) ? Number(text) : null), String)
const storedBool = (key: string, fallback: boolean) =>
  stored(key, fallback, (text) => (text === 'true' ? true : text === 'false' ? false : null), String)

export function useObservable<T>(source: Observable<T>): [T, (value: T) => void] {
  return [useSyncExternalStore(source.subscribe, source.get), source.set]
}

export const numberMinimum = storedString('numberRandomizer.minimum', '1')
export const numberMaximum = storedString('numberRandomizer.maximum', '100')
export const numberCount = storedInt('numberRandomizer.count', 1)
export const numberCustomCount = storedString('numberRandomizer.customCount', '')
export const numberAllowRepetition = storedBool('numberRandomizer.allowRepetition', true)

export const listSelectedIDs = storedString('list.selectedIDs', '')
export const listSelectionConfigured = storedBool('list.selectionConfigured', false)
export const listGeneratedCount = storedInt('list.generatedCount', 0)

export const lists = observable<SavedList[]>(loadLists(store), (value) => saveLists(store, value))

export const numberService = new NumberRandomizerService(store)
export const numberResults = new DisplayedResults('numberRandomizer.displayedResults', store)
export const listResults = new DisplayedResults('list.displayedResults', store)
export const yesNoResults = new DisplayedResults('yesno.displayedResults', store)

const theme = new ThemeSettings(store)
const themeVersion = observable(0)

export const themeActions = {
  setAppearance: (value: Appearance) => {
    theme.setAppearance(value)
    themeVersion.set(themeVersion.get() + 1)
  },
  setAccentName: (value: string) => {
    theme.setAccentName(value)
    themeVersion.set(themeVersion.get() + 1)
  },
  setCustomRGB: (value: RGBColor) => {
    theme.setCustomRGB(value)
    themeVersion.set(themeVersion.get() + 1)
  },
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
const systemDark = observable(darkQuery.matches)
darkQuery.addEventListener('change', (event) => systemDark.set(event.matches))

export function useTheme() {
  useSyncExternalStore(themeVersion.subscribe, themeVersion.get)
  const [prefersDark] = useObservable(systemDark)
  const dark = theme.appearance === 'dark' || (theme.appearance === 'system' && prefersDark)
  return { theme, dark }
}

export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const useRefresh = () => useReducer((value: number) => value + 1, 0)[1]

export function mutateLists(mutator: (draft: SavedList[]) => void): void {
  const draft = cloneLists(lists.get())
  mutator(draft)
  lists.set(draft)
}

export const parseSelectedIDs = (text: string): Set<string> => new Set(text.split(',').filter((id) => id !== ''))

export function storeSelectedIDs(ids: Set<string>): void {
  listSelectedIDs.set([...ids].sort().join(','))
  listSelectionConfigured.set(true)
}
