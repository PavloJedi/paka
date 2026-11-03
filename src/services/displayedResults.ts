import { type KeyValueStore, isStringArray, readJSON, remove, writeJSON } from './storage'

export class DisplayedResults {
  values: string[]

  constructor(private readonly key: string, private readonly store: KeyValueStore) {
    this.values = readJSON(store, key, isStringArray) ?? []
  }

  append(newValues: string[]): void {
    if (newValues.length === 0) return
    this.values = [...this.values, ...newValues]
    this.persist()
  }

  prepend(newValues: string[]): void {
    if (newValues.length === 0) return
    this.values = [...newValues, ...this.values]
    this.persist()
  }

  clear(): void {
    this.values = []
    remove(this.store, this.key)
  }

  private persist(): void {
    writeJSON(this.store, this.key, this.values)
  }
}
