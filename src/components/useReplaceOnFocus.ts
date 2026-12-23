import { type ChangeEvent, useRef, useState } from 'react'

/** Empties a number field on focus so a new value can be typed at once. Leaving it empty keeps the previous value. */
export function useReplaceOnFocus(value: string, commit: (value: string) => void) {
  const [draft, setDraft] = useState<string | null>(null)
  const previous = useRef(value)

  return {
    value: draft ?? value,
    onFocus: () => {
      previous.current = value
      setDraft('')
    },
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value
      setDraft(next)
      commit(next === '' ? previous.current : next)
    },
    onBlur: () => setDraft(null),
  }
}
