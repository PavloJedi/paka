export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function memoryStore(): KeyValueStore {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  }
}

const fallback = memoryStore()

export function browserStore(): KeyValueStore {
  try {
    return typeof localStorage === 'undefined' ? fallback : localStorage
  } catch {
    return fallback
  }
}

export function readString(store: KeyValueStore, key: string): string | null {
  try {
    return store.getItem(key)
  } catch {
    return null
  }
}

export function writeString(store: KeyValueStore, key: string, value: string): void {
  try {
    store.setItem(key, value)
  } catch {
    return
  }
}

export function remove(store: KeyValueStore, key: string): void {
  try {
    store.removeItem(key)
  } catch {
    return
  }
}

export function readJSON<T>(store: KeyValueStore, key: string, isValid: (value: unknown) => value is T): T | null {
  const text = readString(store, key)
  if (text === null) return null
  try {
    const value: unknown = JSON.parse(text)
    return isValid(value) ? value : null
  } catch {
    return null
  }
}

export function writeJSON(store: KeyValueStore, key: string, value: unknown): void {
  writeString(store, key, JSON.stringify(value))
}

export const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string')
