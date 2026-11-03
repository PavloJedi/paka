import { Link, Navbar, NavRight, Page, Popup, View } from 'framework7-react'
import { useEffect, useRef, useState } from 'react'
import { ActionFeedback } from '../components/ActionFeedback'
import { CountPicker } from '../components/CountPicker'
import { alertWithActions } from '../components/dialogs'
import { Glyph } from '../components/Glyph'
import { Portal } from '../components/Portal'
import { DockButton, PrimaryButton } from '../components/PrimaryButton'
import { RandomizerLayout } from '../components/RandomizerLayout'
import { ResultCard } from '../components/ResultCard'
import { ListGenerationError, MAXIMUM_COUNT, clearHistory, generateForLists, resetUsed } from '../services/listRandomizer'
import { cloneLists, sortedByPosition } from '../services/lists'
import { parseWholeNumber } from '../services/numberRandomizer'
import {
  listGeneratedCount,
  listResults,
  listSelectedIDs,
  listSelectionConfigured,
  lists,
  mutateLists,
  parseSelectedIDs,
  reduceMotion,
  storeSelectedIDs,
  useObservable,
  useRefresh,
} from '../state'
import { ListMorePopup } from './ListMorePopup'

export function ListPage() {
  const refresh = useRefresh()
  const [allLists] = useObservable(lists)
  const [selectedText] = useObservable(listSelectedIDs)
  const [generatedCount, setGeneratedCount] = useObservable(listGeneratedCount)
  const [countSelection, setCountSelection] = useState(1)
  const [customCount, setCustomCount] = useState('')
  const [savedListsOpened, setSavedListsOpened] = useState(false)
  const [savedListsKey, setSavedListsKey] = useState(0)
  const [moreOpened, setMoreOpened] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const generation = useRef(0)
  const timer = useRef<number>()

  const ordered = sortedByPosition(allLists)
  const selectedIDs = parseSelectedIDs(selectedText)
  const selectedLists = ordered.filter((list) => selectedIDs.has(list.id))
  const usableCount = selectedLists.reduce((sum, list) => sum + list.items.filter((item) => item.text.trim() !== '').length, 0)
  const allowsRepetition = selectedLists.every((list) => list.allowsRepetition)
  const first = selectedLists[0]
  const selection = first?.countSelection ?? countSelection
  const custom = first?.customCountText ?? customCount

  useEffect(() => {
    if (!listSelectionConfigured.get() && parseSelectedIDs(listSelectedIDs.get()).size === 0 && ordered[0]) {
      storeSelectedIDs(new Set([ordered[0].id]))
    }
  }, [])

  const cancelGeneration = () => {
    window.clearTimeout(timer.current)
    generation.current += 1
    setIsGenerating(false)
  }

  useEffect(() => cancelGeneration, [])

  const setSelection = (value: number) => {
    setCountSelection(value)
    if (!first) return
    mutateLists((draft) => {
      const list = draft.find((entry) => entry.id === first.id)!
      list.countSelection = value
      if (value !== 0) list.selectedCount = value
    })
  }

  const setCustom = (value: string) => {
    setCustomCount(value)
    if (!first) return
    mutateLists((draft) => {
      const list = draft.find((entry) => entry.id === first.id)!
      list.customCountText = value
      const count = parseWholeNumber(value)
      if (count !== null && count > 0) list.selectedCount = count
    })
  }

  const saveSelected = (message: string, change: (list: (typeof allLists)[number]) => void) => {
    mutateLists((draft) => draft.filter((list) => selectedIDs.has(list.id)).forEach(change))
    setFeedback(message)
    return true
  }

  const clearUsed = () => saveSelected('Used memory cleared', resetUsed)
  const clearSelectedHistory = () => saveSelected('History cleared', clearHistory)
  const setAllowsRepetition = (value: boolean) =>
    saveSelected('Repetition updated', (list) => {
      list.allowsRepetition = value
    })
  const resetCounter = () => {
    setGeneratedCount(0)
    setFeedback('Count reset')
    return true
  }

  const generate = () => {
    if (isGenerating) return
    const count = selection === 0 ? parseWholeNumber(custom) : selection
    if (count === null || count < 1 || count > MAXIMUM_COUNT) {
      alertWithActions('Can’t Generate', `Choose a count from 1 to ${MAXIMUM_COUNT}.`, [{ text: 'OK', strong: true }])
      return
    }
    const ids = selectedLists.map((list) => list.id)
    const id = ++generation.current
    setIsGenerating(true)
    setFeedback(null)
    const run = () => {
      if (generation.current !== id) return
      const draft = cloneLists(lists.get())
      try {
        const result = generateForLists(
          ids.map((listID) => draft.find((list) => list.id === listID)!),
          count,
        )
        lists.set(draft)
        listResults.prepend(result.values)
        setGeneratedCount(Math.min(Number.MAX_SAFE_INTEGER - result.values.length, listGeneratedCount.get()) + result.values.length)
      } catch (caught) {
        const error = caught as ListGenerationError
        const exhausted = error.reason.kind === 'exhausted'
        alertWithActions('Can’t Generate', error.message, [
          ...(exhausted ? [{ text: 'Reset used memory', onClick: clearUsed }] : []),
          { text: 'OK', strong: true },
        ])
      }
      setIsGenerating(false)
      refresh()
    }
    if (reduceMotion()) run()
    else timer.current = window.setTimeout(run, 350)
  }

  const placeholder =
    selectedLists.length === 0
      ? 'Choose a list to generate a result.'
      : usableCount === 0
        ? 'Add items to the selected list before generating.'
        : 'Generate a random item from the selected lists.'

  return (
    <Page className="randomizer-page" pageContent={false} onPageBeforeOut={cancelGeneration}>
      <Navbar title="List" backLink="PaKa Random">
        <NavRight>
          <Link
            iconOnly
            aria-label="Saved Lists"
            className={isGenerating ? 'disabled' : ''}
            onClick={() => {
              setSavedListsKey((key) => key + 1)
              setSavedListsOpened(true)
            }}
          >
            <Glyph name="bookmark" className="nav-glyph" />
          </Link>
          <Link iconOnly aria-label="More" className={isGenerating ? 'disabled' : ''} onClick={() => setMoreOpened(true)}>
            <Glyph name="ellipsis_circle" className="nav-glyph" />
          </Link>
        </NavRight>
      </Navbar>
      <RandomizerLayout
        variant="list"
        busy={isGenerating}
        dimmed={isGenerating && !reduceMotion() ? 0.55 : null}
        result={<ResultCard values={listResults.values} placeholder={placeholder} scrollsToTopOnNewResults />}
        dock={
          <fieldset className="dock-stack" disabled={isGenerating}>
            <div className="dock-row halves">
              <div className="dock-half">
                <CountPicker selection={selection} customCount={custom} presets={[1, 2, 3]} onSelect={setSelection} onCustomCountChange={setCustom} />
              </div>
              <div className="dock-half end">
                <DockButton
                  title="Clear Result"
                  disabled={listResults.values.length === 0}
                  onClick={() => {
                    listResults.clear()
                    setFeedback('Result cleared')
                    refresh()
                  }}
                />
              </div>
            </div>
            <div className="generate-inset">
              <PrimaryButton
                title={isGenerating ? 'Generating…' : 'Generate'}
                disabled={selectedLists.length === 0 || usableCount === 0 || isGenerating}
                onClick={generate}
              />
            </div>
          </fieldset>
        }
      />
      <ActionFeedback message={feedback} />
      <Portal>
        <Popup className="sheet-popup" opened={savedListsOpened} push swipeToClose onPopupClosed={() => setSavedListsOpened(false)}>
          <View key={savedListsKey} url="/saved-lists/" />
        </Popup>
      </Portal>
      <ListMorePopup
        opened={moreOpened}
        onClosed={() => setMoreOpened(false)}
        selectedLists={selectedLists}
        generatedCount={generatedCount}
        allowsRepetition={allowsRepetition}
        setAllowsRepetition={setAllowsRepetition}
        onClearUsed={clearUsed}
        onClearHistory={clearSelectedHistory}
        onResetCounter={resetCounter}
      />
    </Page>
  )
}
