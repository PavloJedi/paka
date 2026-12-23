import { Link, Navbar, NavRight, Page } from 'framework7-react'
import { useEffect, useRef, useState } from 'react'
import { ActionFeedback } from '../components/ActionFeedback'
import { CountPicker } from '../components/CountPicker'
import { Glyph } from '../components/Glyph'
import { DockButton, PrimaryButton } from '../components/PrimaryButton'
import { RandomizerLayout } from '../components/RandomizerLayout'
import { ResultCard } from '../components/ResultCard'
import { useReplaceOnFocus } from '../components/useReplaceOnFocus'
import { NumberRandomizerError, NumberRandomizerService, numberErrorMessages, parseInt64, parseWholeNumber } from '../services/numberRandomizer'
import { isStringArray, readJSON, remove, writeJSON } from '../services/storage'
import {
  numberAllowRepetition,
  numberCount,
  numberCustomCount,
  numberMaximum,
  numberMinimum,
  numberResults,
  numberService,
  reduceMotion,
  store,
  useObservable,
  useRefresh,
} from '../state'
import { NumberMorePopup } from './NumberMorePopup'

const HISTORY_KEY = 'numberRandomizer.history'
const isHistory = (value: unknown): value is string[][] => Array.isArray(value) && value.every(isStringArray)
const countPresets = [1, 2, 3, 5]

export function NumberPage() {
  const refresh = useRefresh()
  const [minimumText, setMinimumText] = useObservable(numberMinimum)
  const [maximumText, setMaximumText] = useObservable(numberMaximum)
  const [selectedCount, setSelectedCount] = useObservable(numberCount)
  const [customCount, setCustomCount] = useObservable(numberCustomCount)
  const minimumField = useReplaceOnFocus(minimumText, setMinimumText)
  const maximumField = useReplaceOnFocus(maximumText, setMaximumText)
  const [allowRepetition, setAllowRepetition] = useObservable(numberAllowRepetition)
  const [history, setHistory] = useState<string[][]>(() => readJSON(store, HISTORY_KEY, isHistory) ?? [])
  const [validationMessage, setValidationMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [moreOpened, setMoreOpened] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const generation = useRef(0)
  const timer = useRef<number>()

  const validationError = () => {
    const count = selectedCount === 0 ? parseWholeNumber(customCount) ?? 0 : selectedCount
    const error = NumberRandomizerService.validationError(minimumText, maximumText, count)
    return error && numberErrorMessages[error]
  }

  useEffect(() => {
    if (validationMessage !== null) setValidationMessage(validationError())
  }, [minimumText, maximumText, selectedCount, customCount])

  const cancelGeneration = () => {
    window.clearTimeout(timer.current)
    generation.current += 1
    setIsGenerating(false)
  }

  useEffect(() => cancelGeneration, [])

  const generate = () => {
    if (isGenerating) return
    const error = validationError()
    if (error) {
      setValidationMessage(error)
      return
    }
    const minimum = parseInt64(minimumText.trim())!
    const maximum = parseInt64(maximumText.trim())!
    const count = selectedCount === 0 ? parseWholeNumber(customCount)! : selectedCount
    ;(document.activeElement as HTMLElement | null)?.blur()
    setFeedback(null)
    const id = ++generation.current
    setIsGenerating(true)
    const run = () => {
      if (generation.current !== id) return
      try {
        const values = numberService.generate(minimum, maximum, count, allowRepetition)
        const strings = values.map(String)
        numberResults.prepend(strings)
        const nextHistory = [strings, ...history].slice(0, 10)
        setHistory(nextHistory)
        writeJSON(store, HISTORY_KEY, nextHistory)
        setValidationMessage(null)
      } catch (caught) {
        setValidationMessage((caught as NumberRandomizerError).message)
      }
      setIsGenerating(false)
      refresh()
    }
    if (reduceMotion()) run()
    else timer.current = window.setTimeout(run, 350)
  }

  const clearHistory = () => {
    setHistory([])
    remove(store, HISTORY_KEY)
  }

  const motion = !reduceMotion()

  return (
    <Page className="randomizer-page" pageContent={false} onPageBeforeOut={cancelGeneration}>
      <Navbar title="Number" backLink="PaKa Random">
        <NavRight>
          <Link iconOnly onClick={() => setMoreOpened(true)} aria-label="More" className={isGenerating ? 'disabled' : ''}>
            <Glyph name="ellipsis_circle" className="nav-glyph" />
          </Link>
        </NavRight>
      </Navbar>
      <RandomizerLayout
        variant="number"
        busy={isGenerating}
        dimmed={isGenerating && motion ? 0.55 : null}
        result={<ResultCard values={numberResults.values} placeholder="" numeric scrollsToTopOnNewResults />}
        dock={
          <fieldset className="dock-stack" disabled={isGenerating}>
            <div className="range-fields">
              <input
                className="range-field"
                aria-label="From"
                placeholder="From"
                type="number"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                {...minimumField}
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
              />
              <input
                className="range-field"
                aria-label="To"
                placeholder="To"
                type="number"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                {...maximumField}
                onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
              />
            </div>
            {validationMessage && <p className="validation">{validationMessage}</p>}
            <div className="dock-row">
              <CountPicker
                selection={selectedCount}
                customCount={customCount}
                presets={countPresets}
                onSelect={setSelectedCount}
                onCustomCountChange={setCustomCount}
              />
              <DockButton
                title="Clear result"
                disabled={numberResults.values.length === 0}
                onClick={() => {
                  numberResults.clear()
                  setFeedback('Result cleared')
                  refresh()
                }}
              />
            </div>
            <PrimaryButton title={isGenerating ? 'Generating…' : 'Generate'} disabled={isGenerating} onClick={generate} />
          </fieldset>
        }
      />
      <ActionFeedback message={feedback} />
      <NumberMorePopup
        opened={moreOpened}
        onClosed={() => setMoreOpened(false)}
        history={history}
        clearHistory={clearHistory}
        allowRepetition={allowRepetition}
        setAllowRepetition={setAllowRepetition}
      />
    </Page>
  )
}
