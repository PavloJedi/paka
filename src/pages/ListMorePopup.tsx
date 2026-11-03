import { Link, List, ListItem, Navbar, NavRight, NavTitle, Page, Popup, View } from 'framework7-react'
import { useState } from 'react'
import { ActionFeedback } from '../components/ActionFeedback'
import { Portal } from '../components/Portal'
import { Switch } from '../components/Switch'
import type { SavedList } from '../services/lists'

export function ListMorePopup({
  opened,
  onClosed,
  selectedLists,
  generatedCount,
  allowsRepetition,
  setAllowsRepetition,
  onClearUsed,
  onClearHistory,
  onResetCounter,
}: {
  opened: boolean
  onClosed: () => void
  selectedLists: SavedList[]
  generatedCount: number
  allowsRepetition: boolean
  setAllowsRepetition: (value: boolean) => void
  onClearUsed: () => boolean
  onClearHistory: () => boolean
  onResetCounter: () => boolean
}) {
  const [feedback, setFeedback] = useState<string | null>(null)
  const [viewKey, setViewKey] = useState(0)
  const history = selectedLists.flatMap((list) => list.history).sort((a, b) => b.generatedAt - a.generatedAt)
  const usedCount = selectedLists.reduce((sum, list) => sum + list.usedItemIDs.length, 0)

  return (
    <Portal>
      <Popup
        className="sheet-popup"
        opened={opened}
        push
        swipeToClose
        onPopupOpen={() => setViewKey((key) => key + 1)}
        onPopupClosed={() => {
          setFeedback(null)
          onClosed()
        }}
      >
        <View key={viewKey}>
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
              {history.map((entry) => (
                <ListItem key={entry.id} className="history-row" title={entry.values.join(', ')} />
              ))}
              <ListItem
                className={`row-button${history.length === 0 ? ' is-disabled' : ''}`}
                title="Clear history"
                onClick={() => onClearHistory() && setFeedback('History cleared')}
              />
            </List>
            <h3 className="list-header">Generated items</h3>
            <List className="grouped-list" dividersIos>
              <ListItem className="count-row" title={String(generatedCount)} />
              <ListItem
                className={`row-button${generatedCount === 0 ? ' is-disabled' : ''}`}
                title="Reset count"
                onClick={() => onResetCounter() && setFeedback('Count reset')}
              />
            </List>
            <h3 className="list-header">Repetition</h3>
            <List className="grouped-list" dividersIos>
              <ListItem title="Allow repetition">
                <Switch slot="after" checked={allowsRepetition} onChange={setAllowsRepetition} />
              </ListItem>
              <ListItem link="/saved-lists/" title="Saved Lists" />
              <ListItem
                className={`row-button${usedCount === 0 ? ' is-disabled' : ''}`}
                title="Clear used memory"
                onClick={() => onClearUsed() && setFeedback('Used memory cleared')}
              />
            </List>
          </Page>
        </View>
        <ActionFeedback message={feedback} inSheet />
      </Popup>
    </Portal>
  )
}
