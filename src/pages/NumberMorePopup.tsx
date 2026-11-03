import { Link, List, ListItem, Navbar, NavRight, NavTitle, Page, Popup, View } from 'framework7-react'
import { useState } from 'react'
import { ActionFeedback } from '../components/ActionFeedback'
import { confirmDestructive } from '../components/dialogs'
import { Portal } from '../components/Portal'
import { Switch } from '../components/Switch'
import { numberService, useRefresh } from '../state'

export function NumberMorePopup({
  opened,
  onClosed,
  history,
  clearHistory,
  allowRepetition,
  setAllowRepetition,
}: {
  opened: boolean
  onClosed: () => void
  history: string[][]
  clearHistory: () => void
  allowRepetition: boolean
  setAllowRepetition: (value: boolean) => void
}) {
  const refresh = useRefresh()
  const [feedback, setFeedback] = useState<string | null>(null)

  return (
    <Portal>
      <Popup
        className="sheet-popup"
        opened={opened}
        push
        swipeToClose
        onPopupOpen={refresh}
        onPopupClosed={() => {
          setFeedback(null)
          onClosed()
        }}
      >
        <View>
          <Page className="grouped-page plain-grouped">
            <Navbar>
              <NavTitle>More</NavTitle>
              <NavRight>
                <Link popupClose className="bold-link">
                  Done
                </Link>
              </NavRight>
            </Navbar>
            <h3 className="list-header">Recent results</h3>
            <List className="grouped-list" dividersIos>
              {history.length === 0 && <ListItem className="muted-row" title="No results yet" />}
              {history.map((values, index) => (
                <ListItem key={index} className="history-row numeric" title={values.join(', ')} />
              ))}
              <ListItem
                className={`row-button${history.length === 0 ? ' is-disabled' : ''}`}
                title="Clear history"
                onClick={() => {
                  clearHistory()
                  setFeedback('History cleared')
                }}
              />
            </List>
            <h3 className="list-header">Generated</h3>
            <List className="grouped-list" dividersIos>
              <ListItem className="count-row" title={String(numberService.generatedCount)} />
              <ListItem
                className={`row-button${numberService.generatedCount === 0 ? ' is-disabled' : ''}`}
                title="Reset count"
                onClick={() =>
                  confirmDestructive({
                    title: 'Reset generated count?',
                    action: 'Reset count',
                    onConfirm: () => {
                      numberService.resetCount()
                      setFeedback('Generated count reset')
                      refresh()
                    },
                  })
                }
              />
            </List>
            <h3 className="list-header">Repetition</h3>
            <List className="grouped-list" dividersIos>
              <ListItem title="Allow repeated numbers">
                <Switch slot="after" checked={allowRepetition} onChange={setAllowRepetition} />
              </ListItem>
              <ListItem
                className={`row-button${numberService.usedCount === 0 ? ' is-disabled' : ''}`}
                title="Reset memory"
                onClick={() => {
                  numberService.resetUsed()
                  setFeedback('Remembered numbers reset')
                  refresh()
                }}
              />
            </List>
          </Page>
        </View>
        <ActionFeedback message={feedback} inSheet />
      </Popup>
    </Portal>
  )
}
