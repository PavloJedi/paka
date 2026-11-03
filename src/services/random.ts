export type RandomBelow = (bound: bigint) => bigint
export type RandomIndex = (count: number) => number

export const randomBelow: RandomBelow = (bound) => {
  const bits = (bound - 1n).toString(2).length
  const words = Math.ceil(bits / 32)
  const mask = (1n << BigInt(bits)) - 1n
  const buffer = new Uint32Array(words)
  for (;;) {
    crypto.getRandomValues(buffer)
    let value = 0n
    for (const word of buffer) value = (value << 32n) | BigInt(word)
    value &= mask
    if (value < bound) return value
  }
}

export const randomIndex: RandomIndex = (count) => Number(randomBelow(BigInt(count)))

let lastTimestamp = 0

export function timestamp(): number {
  const now = Date.now()
  lastTimestamp = now > lastTimestamp ? now : lastTimestamp + 0.001
  return lastTimestamp
}

export function uuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
