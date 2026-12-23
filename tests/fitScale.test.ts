import { expect, test } from 'vitest'
import { fitScale } from '../src/services/fitScale'

test('keeps full size when the text already fits', () => {
  expect(fitScale(300, 0.35, () => 300)).toEqual({ scale: 1, fits: true })
})

test('shrinks until the text fits even when glyphs get relatively wider at small sizes', () => {
  const width = (scale: number) => 520 * scale + 14 * (1 - scale)
  const result = fitScale(287, 0.35, width)
  expect(result.fits).toBe(true)
  expect(width(result.scale)).toBeLessThanOrEqual(287)
  expect(result.scale).toBeGreaterThan(0.5)
})

test('stops at the minimum scale and reports that the text does not fit', () => {
  expect(fitScale(100, 0.45, (scale) => 1000 * scale)).toEqual({ scale: 0.45, fits: false })
})
