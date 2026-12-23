import { Navbar, Page } from 'framework7-react'
import { useEffect, useRef, useState } from 'react'
import { ActionFeedback } from '../components/ActionFeedback'
import { DockButton, PrimaryButton } from '../components/PrimaryButton'
import { RandomizerLayout } from '../components/RandomizerLayout'
import { ResultCard } from '../components/ResultCard'
import { generateYesNo, yesNoText } from '../services/yesNo'
import { reduceMotion, useRefresh, yesNoResults } from '../state'

export function YesNoPage() {
  const refresh = useRefresh()
  const [isGenerating, setIsGenerating] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [animated, setAnimated] = useState(false)
  const generation = useRef(0)
  const timer = useRef<number>()

  const cancelGeneration = () => {
    window.clearTimeout(timer.current)
    generation.current += 1
    setIsGenerating(false)
  }

  useEffect(() => cancelGeneration, [])

  const generate = () => {
    if (isGenerating) return
    setFeedback(null)
    const id = ++generation.current
    const nextResult = generateYesNo()
    setIsGenerating(true)
    timer.current = window.setTimeout(() => {
      if (generation.current !== id) return
      setAnimated(!reduceMotion())
      yesNoResults.prepend([yesNoText(nextResult)])
      setIsGenerating(false)
      refresh()
    }, 350)
  }

  return (
    <Page className="randomizer-page" pageContent={false} onPageBeforeOut={cancelGeneration}>
      <Navbar title="Yes / No" backLink="PaKa Random" />
      <RandomizerLayout
        variant="yesno"
        busy={false}
        dimmed={isGenerating && !reduceMotion() ? 0.5 : null}
        result={<ResultCard values={yesNoResults.values} placeholder="" scrollsToTopOnNewResults animateNew={animated} />}
        dock={
          <div className="dock-stack">
            <div className="dock-divider" />
            <DockButton
              title="Clear result"
              disabled={yesNoResults.values.length === 0 && !isGenerating}
              onClick={() => {
                cancelGeneration()
                yesNoResults.clear()
                setFeedback('Result cleared')
                refresh()
              }}
            />
            <PrimaryButton title="Generate" disabled={isGenerating} onClick={generate} />
          </div>
        }
      />
      <ActionFeedback message={feedback} />
    </Page>
  )
}
