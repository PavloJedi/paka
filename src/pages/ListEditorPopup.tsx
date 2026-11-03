import { Link, List, ListItem, Navbar, NavLeft, NavRight, NavTitle, Page, Popup, SwipeoutActions, SwipeoutButton, View } from 'framework7-react'
import { useState } from 'react'
import { openMenu } from '../components/dialogs'
import { Glyph } from '../components/Glyph'
import { Portal } from '../components/Portal'
import { reconcileUsedItemIDs } from '../services/listRandomizer'
import { type SavedList, compareNames, makeList, orderedItems } from '../services/lists'
import { timestamp, uuid } from '../services/random'
import { mutateLists } from '../state'

interface ItemDraft {
  id: string
  text: string
}

export function ListEditorPopup({
  opened,
  list,
  nextPosition,
  onSave,
  onCancel,
  onClosed,
}: {
  opened: boolean
  list: SavedList | null
  nextPosition: number
  onSave: (list: SavedList) => void
  onCancel: () => void
  onClosed: () => void
}) {
  const [name, setName] = useState(list?.name ?? '')
  const [items, setItems] = useState<ItemDraft[]>(() => (list ? orderedItems(list) : []).map((item) => ({ id: item.id, text: item.text })))
  const [newItemText, setNewItemText] = useState('')
  const [editing, setEditing] = useState(false)

  const addItem = () => {
    const text = newItemText.trim()
    if (text === '') return
    setItems([...items, { id: uuid(), text }])
    setNewItemText('')
  }

  const sortItems = (direction: 1 | -1) => setItems([...items].sort((a, b) => direction * compareNames(a.text, b.text)))

  const save = () => {
    const resolvedName = name.trim()
    if (resolvedName === '') return
    const pending = newItemText.trim()
    const drafts = [...items, ...(pending === '' ? [] : [{ id: uuid(), text: pending }])].filter((draft) => draft.text.trim() !== '')
    let saved: SavedList | null = null
    mutateLists((draft) => {
      const target = (list && draft.find((entry) => entry.id === list.id)) || makeList(resolvedName, { position: nextPosition })
      target.name = resolvedName
      target.items = drafts.map((item, index) => ({ id: item.id, text: item.text.trim(), position: index }))
      reconcileUsedItemIDs(target)
      target.updatedAt = timestamp()
      if (!list) draft.push(target)
      saved = target
    })
    onSave(saved!)
  }

  const move = ({ from, to }: { from: number; to: number }) => {
    const next = [...items]
    next.splice(Math.max(0, to - 1), 0, ...next.splice(from - 1, 1))
    setItems(next)
  }

  return (
    <Portal>
      <Popup className="sheet-popup" opened={opened} push swipeToClose onPopupClosed={onClosed} onPopupSwipeClose={onCancel}>
        <View>
          <Page className="grouped-page plain-grouped">
            <Navbar>
              <NavLeft>
                <Link onClick={onCancel}>Cancel</Link>
              </NavLeft>
              <NavTitle>{list ? 'Edit List' : 'New List'}</NavTitle>
              <NavRight>
                <Link onClick={() => setEditing(!editing)} className={editing ? 'bold-link' : ''}>
                  {editing ? 'Done' : 'Edit'}
                </Link>
                <Link
                  iconOnly
                  aria-label="Sort items"
                  onClick={(event: React.MouseEvent<HTMLElement>) =>
                    openMenu(event.currentTarget, [
                      { text: 'A to Z', onClick: () => sortItems(1) },
                      { text: 'Z to A', onClick: () => sortItems(-1) },
                    ])
                  }
                >
                  <Glyph name="arrow_up_arrow_down" className="nav-glyph small" />
                </Link>
                <Link iconOnly aria-label="Save" className={name.trim() === '' ? 'disabled' : ''} onClick={save}>
                  <Glyph name="checkmark" className="nav-glyph small bold" />
                </Link>
              </NavRight>
            </Navbar>
            <h3 className="list-header">Name</h3>
            <List className="grouped-list" dividersIos>
              <li className="input-row">
                <input className="row-input" placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
              </li>
            </List>
            <h3 className="list-header">Items · {items.length}</h3>
            <List className="grouped-list" dividersIos sortable sortableEnabled={editing} sortableMoveElements={false} onSortableSort={move}>
              <li className="new-item-row">
                <form
                  className="input-row"
                  onSubmit={(event) => {
                    event.preventDefault()
                    addItem()
                  }}
                >
                  <input
                    className="row-input"
                    placeholder="New item"
                    value={newItemText}
                    enterKeyHint="done"
                    onChange={(event) => setNewItemText(event.target.value)}
                  />
                  <button type="submit" className="row-add" disabled={newItemText.trim() === ''} onMouseDown={(event) => event.preventDefault()}>
                    Add
                  </button>
                </form>
              </li>
              {items.map((item, index) => (
                <ListItem key={item.id} swipeout={!editing} className="item-row">
                  <input
                    slot="title"
                    className="row-input"
                    placeholder="Item"
                    value={item.text}
                    onChange={(event) => setItems(items.map((entry, position) => (position === index ? { ...entry, text: event.target.value } : entry)))}
                  />
                  <SwipeoutActions right>
                    <SwipeoutButton close color="red" onClick={() => setItems(items.filter((entry) => entry.id !== item.id))}>
                      Delete
                    </SwipeoutButton>
                  </SwipeoutActions>
                </ListItem>
              ))}
            </List>
          </Page>
        </View>
      </Popup>
    </Portal>
  )
}
