import { expect, test } from 'vitest'
import { generateYesNo, yesNoCases } from '../src/services/yesNo'

test('generate returns yes or no', () => {
  for (let index = 0; index < 100; index++) expect(yesNoCases).toContain(generateYesNo())
})

test('result contains only yes and no', () => {
  expect(yesNoCases).toEqual(['yes', 'no'])
  expect(generateYesNo(() => 0)).toBe('yes')
  expect(generateYesNo(() => 1)).toBe('no')
})
