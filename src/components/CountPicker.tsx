import { Sheet } from 'framework7-react'
import { useRef, useState } from 'react'
import { openMenu } from './dialogs'
import { Glyph } from './Glyph'
import { Portal } from './Portal'
import { useReplaceOnFocus } from './useReplaceOnFocus'

export function CountPicker({
  selection,
  customCount,
  presets,
  onSelect,
  onCustomCountChange,
}: {
  selection: number
  customCount: string
  presets: number[]
  onSelect: (value: number) => void
  onCustomCountChange: (value: string) => void
}) {
  const [sheetOpened, setSheetOpened] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const keyboardProxy = useRef<HTMLInputElement>(null)
  const customField = useReplaceOnFocus(customCount, onCustomCountChange)

  const openCustom = () => {
    keyboardProxy.current?.focus()
    setSheetOpened(true)
  }

  const done = () => {
    input.current?.blur()
    onCustomCountChange(customCount)
    onSelect(0)
    setSheetOpened(false)
  }

  return (
    <>
      <button
        type="button"
        className="count-picker"
        onClick={(event) =>
          openMenu(event.currentTarget, [
            ...presets.map((preset) => ({ text: String(preset), onClick: () => onSelect(preset) })),
            { text: 'Custom…', onClick: openCustom },
          ])
        }
      >
        <span className="count-picker-label">{selection === 0 ? customCount || 'Custom' : `${selection}x`}</span>
        <Glyph name="chevron_down" className="count-picker-chevron" />
      </button>
      <input ref={keyboardProxy} className="keyboard-proxy" type="text" inputMode="numeric" tabIndex={-1} aria-hidden="true" />
      <Portal>
        <Sheet
          className="custom-count-sheet"
          opened={sheetOpened}
          swipeToClose
          backdrop
          onSheetOpened={() => input.current?.focus()}
          onSheetClosed={() => setSheetOpened(false)}
        >
          <div className="sheet-header">
            <span className="sheet-title">Custom quantity</span>
            <button type="button" className="sheet-done" onClick={done}>
              Done
            </button>
          </div>
          <div className="sheet-form">
            <div className="form-group">
              <input
                ref={input}
                className="form-input"
                type="text"
                inputMode="numeric"
                placeholder="Amount (1–100)"
                {...customField}
                onKeyDown={(event) => event.key === 'Enter' && done()}
              />
            </div>
          </div>
        </Sheet>
      </Portal>
    </>
  )
}
