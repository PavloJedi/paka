import { type KeyValueStore, readJSON, readString, writeJSON, writeString } from './storage'

export interface RGBColor {
  red: number
  green: number
  blue: number
}

export type Appearance = 'system' | 'light' | 'dark'
export const appearances: Appearance[] = ['system', 'light', 'dark']
export const capitalized = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1)

export const accentPresets = {
  blue: { red: 0.12, green: 0.4, blue: 0.94 },
  purple: { red: 0.6, green: 0.27, blue: 0.87 },
  pink: { red: 0.91, green: 0.23, blue: 0.52 },
  red: { red: 0.91, green: 0.22, blue: 0.23 },
  orange: { red: 0.96, green: 0.48, blue: 0.13 },
  yellow: { red: 0.96, green: 0.77, blue: 0.15 },
  green: { red: 0.2, green: 0.65, blue: 0.35 },
  mint: { red: 0.19, green: 0.72, blue: 0.62 },
  cyan: { red: 0.16, green: 0.65, blue: 0.85 },
  indigo: { red: 0.34, green: 0.32, blue: 0.82 },
} satisfies Record<string, RGBColor>

export type AccentPreset = keyof typeof accentPresets
export const accentPresetNames = Object.keys(accentPresets) as AccentPreset[]
const isPreset = (name: string): name is AccentPreset => Object.hasOwn(accentPresets, name)

export function luminance(color: RGBColor): number {
  const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4))
  return 0.2126 * linear(color.red) + 0.7152 * linear(color.green) + 0.0722 * linear(color.blue)
}

export function readable(color: RGBColor, onDark: boolean): RGBColor {
  const result = { ...color }
  for (let step = 0; step < 40; step++) {
    if (onDark ? luminance(result) >= 0.25 : luminance(result) <= 0.16) break
    const target = onDark ? 1 : 0
    result.red += (target - result.red) * 0.08
    result.green += (target - result.green) * 0.08
    result.blue += (target - result.blue) * 0.08
  }
  return result
}

export const isValidRGB = (value: unknown): value is RGBColor =>
  typeof value === 'object' &&
  value !== null &&
  [(value as RGBColor).red, (value as RGBColor).green, (value as RGBColor).blue].every(
    (channel) => typeof channel === 'number' && Number.isFinite(channel) && channel >= 0 && channel <= 1,
  )

export const contrastText = (color: RGBColor): 'black' | 'white' => (luminance(color) > 0.179 ? 'black' : 'white')

export function toHex(color: RGBColor): string {
  const channel = (value: number) => Math.round(value * 255).toString(16).padStart(2, '0')
  return `#${channel(color.red)}${channel(color.green)}${channel(color.blue)}`
}

export function fromHex(hex: string): RGBColor {
  const value = Number.parseInt(hex.slice(1), 16)
  return { red: ((value >> 16) & 255) / 255, green: ((value >> 8) & 255) / 255, blue: (value & 255) / 255 }
}

export const toRGBTriplet = (color: RGBColor): string =>
  [color.red, color.green, color.blue].map((value) => Math.round(value * 255)).join(', ')

export class ThemeSettings {
  appearance: Appearance
  accentName: string
  customRGB: RGBColor

  constructor(private readonly store: KeyValueStore) {
    const appearance = readString(store, 'appearance') ?? ''
    this.appearance = (appearances as string[]).includes(appearance) ? (appearance as Appearance) : 'system'
    const name = readString(store, 'accentName') ?? 'blue'
    this.accentName = name === 'custom' || isPreset(name) ? name : 'blue'
    this.customRGB = readJSON(store, 'customAccent', isValidRGB) ?? accentPresets.purple
  }

  setAppearance(appearance: Appearance): void {
    this.appearance = appearance
    writeString(this.store, 'appearance', appearance)
  }

  setAccentName(name: string): void {
    this.accentName = name
    writeString(this.store, 'accentName', name)
  }

  setCustomRGB(color: RGBColor): void {
    this.customRGB = color
    writeJSON(this.store, 'customAccent', color)
  }

  get selectedRGB(): RGBColor {
    if (this.accentName === 'custom') return this.customRGB
    return isPreset(this.accentName) ? accentPresets[this.accentName] : accentPresets.blue
  }

  accent(dark: boolean): RGBColor {
    return readable(this.selectedRGB, dark)
  }

  buttonText(dark: boolean): 'black' | 'white' {
    return contrastText(this.accent(dark))
  }
}
