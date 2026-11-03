import { expect, test } from 'vitest'
import { ThemeSettings, accentPresetNames, accentPresets, isValidRGB, luminance, readable } from '../src/services/theme'
import { memoryStore } from '../src/services/storage'

test('settings survive reload', () => {
  const store = memoryStore()
  const settings = new ThemeSettings(store)
  expect(settings.appearance).toBe('system')
  settings.setAppearance('dark')
  settings.setAccentName('custom')
  settings.setCustomRGB({ red: 0.2, green: 0.3, blue: 0.4 })
  const restored = new ThemeSettings(store)
  expect(restored.appearance).toBe('dark')
  expect(restored.accentName).toBe('custom')
  expect(restored.customRGB).toEqual(settings.customRGB)
})

test('invalid preferences fall back', () => {
  const store = memoryStore()
  store.setItem('appearance', 'missing')
  store.setItem('accentName', 'missing')
  store.setItem('customAccent', 'invalid')
  const settings = new ThemeSettings(store)
  expect(settings.appearance).toBe('system')
  expect(settings.accentName).toBe('blue')
  expect(isValidRGB(settings.customRGB)).toBe(true)
  expect(settings.customRGB).toEqual(accentPresets.purple)
})

test('all accents remain readable', () => {
  const colors = [...accentPresetNames.map((name) => accentPresets[name]), { red: 0, green: 0, blue: 0 }, { red: 1, green: 1, blue: 1 }]
  for (const color of colors) {
    expect(luminance(readable(color, false))).toBeLessThanOrEqual(0.16)
    expect(luminance(readable(color, true))).toBeGreaterThanOrEqual(0.25)
  }
})
