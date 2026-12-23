const SAFETY = 0.98
const MAXIMUM_PASSES = 6

/** Shrinks until the measured width fits. Fonts don't scale linearly, so every candidate is measured again. */
export function fitScale(available: number, minimumScale: number, measure: (scale: number) => number): { scale: number; fits: boolean } {
  let scale = 1
  for (let pass = 0; pass < MAXIMUM_PASSES; pass++) {
    const width = measure(scale)
    if (width <= available) return { scale, fits: true }
    if (scale === minimumScale) break
    scale = Math.max(minimumScale, scale * (available / width) * SAFETY)
  }
  return { scale: minimumScale, fits: measure(minimumScale) <= available }
}
