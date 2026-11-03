import { type RandomBelow, randomBelow } from './random'
import { type KeyValueStore, isStringArray, readJSON, readString, remove, writeJSON, writeString } from './storage'

export type NumberError =
  | 'emptyMinimum'
  | 'emptyMaximum'
  | 'invalidMinimum'
  | 'invalidMaximum'
  | 'minimumExceedsMaximum'
  | 'invalidCount'
  | 'impossibleCount'

export const numberErrorMessages: Record<NumberError, string> = {
  emptyMinimum: 'Enter a minimum number.',
  emptyMaximum: 'Enter a maximum number.',
  invalidMinimum: 'The minimum must be a whole number.',
  invalidMaximum: 'The maximum must be a whole number.',
  minimumExceedsMaximum: 'The minimum cannot be greater than the maximum.',
  invalidCount: 'Choose between 1 and 100 numbers.',
  impossibleCount: 'There are not enough unused numbers in this range. Reset used numbers or allow repeats.',
}

export class NumberRandomizerError extends Error {
  constructor(readonly code: NumberError) {
    super(numberErrorMessages[code])
  }
}

export const INT64_MIN = -(1n << 63n)
export const INT64_MAX = (1n << 63n) - 1n
const FULL_WIDTH = 1n << 64n
const INT_MAX = Number.MAX_SAFE_INTEGER

export function parseInt64(text: string): bigint | null {
  if (!/^[+-]?\d+$/.test(text)) return null
  const value = BigInt(text)
  return value < INT64_MIN || value > INT64_MAX ? null : value
}

export function parseWholeNumber(text: string): number | null {
  if (!/^[+-]?\d+$/.test(text)) return null
  const value = Number(text)
  return Number.isSafeInteger(value) ? value : null
}

const unsigned = (value: bigint) => BigInt.asUintN(64, value)
const compare = (a: bigint, b: bigint) => (a < b ? -1 : a > b ? 1 : 0)

export class NumberRandomizerService {
  private usedValues: Set<bigint>
  generatedCount: number

  constructor(
    private readonly store: KeyValueStore,
    private readonly storageKey = 'numberRandomizer.usedValues',
    private readonly random: RandomBelow = randomBelow,
  ) {
    this.generatedCount = Math.max(0, parseWholeNumber(readString(store, storageKey + '.generatedCount') ?? '') ?? 0)
    const saved = readJSON(store, storageKey, isStringArray) ?? []
    this.usedValues = new Set(saved.map(parseInt64).filter((value): value is bigint => value !== null))
  }

  get usedCount(): number {
    return this.usedValues.size
  }

  static validationError(minimumText: string, maximumText: string, count: number): NumberError | null {
    const minimumInput = minimumText.trim()
    const maximumInput = maximumText.trim()
    if (minimumInput === '') return 'emptyMinimum'
    if (maximumInput === '') return 'emptyMaximum'
    const minimum = parseInt64(minimumInput)
    if (minimum === null) return 'invalidMinimum'
    const maximum = parseInt64(maximumInput)
    if (maximum === null) return 'invalidMaximum'
    if (minimum > maximum) return 'minimumExceedsMaximum'
    if (count < 1 || count > 100) return 'invalidCount'
    return null
  }

  generate(minimum: bigint, maximum: bigint, count: number, allowRepetition: boolean): bigint[] {
    if (!(count >= 1 && count <= 100)) throw new NumberRandomizerError('invalidCount')
    if (minimum > maximum) throw new NumberRandomizerError('minimumExceedsMaximum')

    const offsets = this.sortedUsedOffsets(minimum, maximum)
    const total = capacity(minimum, maximum)
    if (!allowRepetition && subtracting(total, offsets.length) < BigInt(count)) {
      throw new NumberRandomizerError('impossibleCount')
    }

    const result: bigint[] = []
    for (let index = 0; index < count; index++) {
      if (allowRepetition) {
        const value = valueAt(this.random(total), minimum)
        result.push(value)
        this.usedValues.add(value)
      } else {
        const rank = this.random(subtracting(total, offsets.length))
        const offset = offsetForAvailableRank(rank, offsets)
        const value = valueAt(offset, minimum)
        result.push(value)
        this.usedValues.add(value)
        offsets.splice(partitioningIndex(offsets, offset), 0, offset)
      }
    }
    this.generatedCount = this.generatedCount > INT_MAX - count ? INT_MAX : this.generatedCount + count
    writeString(this.store, this.storageKey + '.generatedCount', String(this.generatedCount))
    this.persist()
    return result
  }

  resetUsed(): void {
    this.usedValues.clear()
    remove(this.store, this.storageKey)
  }

  resetCount(): void {
    this.generatedCount = 0
    remove(this.store, this.storageKey + '.generatedCount')
  }

  private persist(): void {
    writeJSON(this.store, this.storageKey, [...this.usedValues].sort(compare).map(String))
  }

  private sortedUsedOffsets(minimum: bigint, maximum: bigint): bigint[] {
    const base = unsigned(minimum)
    const span = capacity(minimum, maximum)
    const offsets: bigint[] = []
    for (const value of this.usedValues) {
      const offset = unsigned(unsigned(value) - base)
      if (offset < span) offsets.push(offset)
    }
    return offsets.sort(compare)
  }
}

function capacity(minimum: bigint, maximum: bigint): bigint {
  const width = unsigned(unsigned(maximum) - unsigned(minimum) + 1n)
  return width === 0n ? FULL_WIDTH : width
}

function subtracting(total: bigint, value: number): bigint {
  const result = total - BigInt(value)
  return result > 0n ? result : 0n
}

function valueAt(offset: bigint, minimum: bigint): bigint {
  return BigInt.asIntN(64, unsigned(minimum) + offset)
}

export function offsetForAvailableRank(rank: bigint, usedOffsets: bigint[]): bigint {
  let offset = rank
  for (const usedOffset of usedOffsets) {
    if (usedOffset <= offset) offset = unsigned(offset + 1n)
  }
  return offset
}

function partitioningIndex(values: bigint[], offset: bigint): number {
  let low = 0
  let high = values.length
  while (low !== high) {
    const middle = low + Math.floor((high - low) / 2)
    if (values[middle] < offset) low = middle + 1
    else high = middle
  }
  return low
}
