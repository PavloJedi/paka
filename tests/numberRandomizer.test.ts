import { expect, test } from 'vitest'
import { INT64_MAX, INT64_MIN, NumberRandomizerService, offsetForAvailableRank } from '../src/services/numberRandomizer'
import { memoryStore } from '../src/services/storage'

const makeService = () => new NumberRandomizerService(memoryStore(), 'used')
const impossible = expect.objectContaining({ code: 'impossibleCount' })
const inRange = (values: bigint[], minimum: bigint, maximum: bigint) => values.every((value) => value >= minimum && value <= maximum)

test('generated count includes repeated values', () => {
  const service = makeService()
  service.generate(7n, 7n, 5, true)
  expect(service.generatedCount).toBe(5)
  expect(service.usedCount).toBe(1)
  service.resetUsed()
  expect(service.generatedCount).toBe(5)
  expect(service.usedCount).toBe(0)
})

test('reset count preserves remembered numbers', () => {
  const service = makeService()
  service.generate(4n, 4n, 1, true)
  service.resetCount()
  expect(service.generatedCount).toBe(0)
  expect(service.usedCount).toBe(1)
  expect(() => service.generate(4n, 4n, 1, false)).toThrow(impossible)
})

test('text input validation reports the correct field', () => {
  const validate = NumberRandomizerService.validationError
  expect(validate('', '10', 1)).toBe('emptyMinimum')
  expect(validate('one', '10', 1)).toBe('invalidMinimum')
  expect(validate('10', '', 1)).toBe('emptyMaximum')
  expect(validate('10', 'nine', 1)).toBe('invalidMaximum')
  expect(validate('10', '1', 1)).toBe('minimumExceedsMaximum')
  expect(validate('1', '10', 101)).toBe('invalidCount')
  expect(validate(' -2 ', ' 2 ', 1)).toBeNull()
  expect(validate('9223372036854775808', '1', 1)).toBe('invalidMinimum')
  expect(validate('-9223372036854775808', '9223372036854775807', 1)).toBeNull()
  expect(validate('1.5', '2', 1)).toBe('invalidMinimum')
})

test('supports signed boundary range', () => {
  const values = makeService().generate(INT64_MIN, INT64_MAX, 100, false)
  expect(values).toHaveLength(100)
  expect(new Set(values).size).toBe(100)
  expect(inRange(values, INT64_MIN, INT64_MAX)).toBe(true)
})

test('full width range accepts repetition', () => {
  const values = makeService().generate(INT64_MIN, INT64_MAX, 100, true)
  expect(values).toHaveLength(100)
  expect(inRange(values, INT64_MIN, INT64_MAX)).toBe(true)
})

test('supports both signed integer endpoints', () => {
  const service = makeService()
  expect(service.generate(INT64_MIN, INT64_MIN, 1, false)).toEqual([INT64_MIN])
  expect(service.generate(INT64_MAX, INT64_MAX, 1, false)).toEqual([INT64_MAX])
})

test('exhausts small range at signed boundary without duplicates', () => {
  const service = makeService()
  const values = service.generate(INT64_MAX - 1n, INT64_MAX, 2, false)
  expect(new Set(values)).toEqual(new Set([INT64_MAX - 1n, INT64_MAX]))
  expect(() => service.generate(INT64_MAX - 1n, INT64_MAX, 1, false)).toThrow(impossible)
})

test('produces only values inside closed range', () => {
  const values = makeService().generate(-4n, 7n, 3, false)
  expect(values).toHaveLength(3)
  expect(inRange(values, -4n, 7n)).toBe(true)
  expect(new Set(values).size).toBe(3)
})

test('no repeat persists until reset', () => {
  const service = makeService()
  const first = service.generate(10n, 11n, 1, false)
  const second = service.generate(10n, 11n, 1, false)
  expect(first[0]).not.toBe(second[0])
  expect(() => service.generate(10n, 11n, 1, false)).toThrow(impossible)
  service.resetUsed()
  expect(service.generate(10n, 11n, 2, false)).toHaveLength(2)
})

test('repeated draw is remembered for later no repeat', () => {
  const service = makeService()
  service.generate(42n, 42n, 1, true)
  expect(() => service.generate(42n, 42n, 1, false)).toThrow(impossible)
})

test('remembered values remain excluded after range changes', () => {
  const service = makeService()
  service.generate(9n, 9n, 1, true)
  service.generate(10n, 10n, 1, false)
  expect(() => service.generate(9n, 10n, 1, false)).toThrow(impossible)
})

test('validates count and impossible ranges', () => {
  const service = makeService()
  expect(() => service.generate(1n, 2n, 0, true)).toThrow(expect.objectContaining({ code: 'invalidCount' }))
  expect(() => service.generate(1n, 200n, 101, true)).toThrow(expect.objectContaining({ code: 'invalidCount' }))
  expect(() => service.generate(2n, 1n, 1, true)).toThrow(expect.objectContaining({ code: 'minimumExceedsMaximum' }))
  expect(() => service.generate(1n, 2n, 3, false)).toThrow(impossible)
  expect(service.usedCount).toBe(0)
})

test('persists used values across service instances', () => {
  const store = memoryStore()
  const first = new NumberRandomizerService(store, 'used')
  first.generate(-1n, -1n, 1, true)
  const restored = new NumberRandomizerService(store, 'used')
  expect(restored.usedCount).toBe(1)
  expect(() => restored.generate(-1n, -1n, 1, false)).toThrow(impossible)
})

test('persists full Int64 precision and generated count', () => {
  const store = memoryStore()
  new NumberRandomizerService(store, 'used').generate(INT64_MAX, INT64_MAX, 1, true)
  expect(store.getItem('used')).toBe('["9223372036854775807"]')
  expect(store.getItem('used.generatedCount')).toBe('1')
  expect(new NumberRandomizerService(store, 'used').generatedCount).toBe(1)
})

test('no repeat uses injected randomness and skips used offsets by rank', () => {
  const service = new NumberRandomizerService(memoryStore(), 'used', () => 0n)
  expect(service.generate(1n, 5n, 3, false)).toEqual([1n, 2n, 3n])
  expect(service.generate(1n, 5n, 2, false)).toEqual([4n, 5n])
  expect(offsetForAvailableRank(1n, [0n, 1n, 3n])).toBe(4n)
})

test('random bound always matches remaining capacity', () => {
  const bounds: bigint[] = []
  const service = new NumberRandomizerService(memoryStore(), 'used', (bound) => {
    bounds.push(bound)
    return bound - 1n
  })
  expect(service.generate(-2n, 2n, 3, false)).toEqual([2n, 1n, 0n])
  expect(bounds).toEqual([5n, 4n, 3n])
  bounds.length = 0
  service.generate(INT64_MIN, INT64_MAX, 1, true)
  expect(bounds).toEqual([1n << 64n])
})
