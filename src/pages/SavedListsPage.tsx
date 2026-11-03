import { Link, List, ListItem, Navbar, NavLeft, NavRight, NavTitle, Page, SwipeoutActions, SwipeoutButton, f7 } from 'framework7-react'
import type { Router } from 'framework7/types'
import { useState } from 'react'
import { confirmDestructive, openMenu } from '../components/dialogs'
import { Glyph } from '../components/Glyph'
import { type SavedList, compareNames, sortedByPosition } from '../services/lists'
import { listSelectedIDs, lists, mutateLists, parseSelectedIDs, storeSelectedIDs, useObservable } from '../state'
import { ListEditorPopup } from './ListEditorPopup'

type ListSort = 'manual' | 'newest' | 'oldest' | 'az' | 'za'
const sorts: { id: ListSort; title: string }[] = [
  { id: 'manual', title: 'Manual' },
  { id: 'newest', title: 'Newest' },
  { id: 'oldest', title: 'Oldest' },
  { id: 'az', title: 'A to Z' },
  { id: 'za', title: 'Z to A' },
]

function sorted(allLists: SavedList[], sort: ListSort): SavedList[] {
  switch (sort) {
    case 'manual':
      return allLists
    case 'newest':
      return [...allLists].sort((a, b) => b.createdAt - a.createdAt)
    case 'oldest':
      return [...allLists].sort((a, b) => a.createdAt - b.createdAt)
    case 'az':
      return [...allLists].sort((a, b) => compareNames(a.name, b.name))
    case 'za':
      return [...allLists].sort((a, b) => compareNames(b.name, a.name))
  }
}

export function SavedListsPage({ f7router }: { f7router: Router.Router }) {
  const [stored] = useObservable(lists)
  const [selectedText] = useObservable(listSelectedIDs)
  const [sort, setSort] = useState<ListSort>('manual')
  const [reordering, setReordering] = useState(false)
  const [editor, setEditor] = useState<{ list: SavedList | null } | null>(null)
  const [editorOpened, setEditorOpened] = useState(false)
  const allLists = sortedByPosition(stored)
  const visible = sorted(allLists, sort)
  const selectedIDs = parseSelectedIDs(selectedText)
  const nextPosition = Math.max(-1, ...allLists.map((list) => list.position)) + 1

  const toggle = (list: SavedList) => {
    const next = new Set(selectedIDs)
    if (next.has(list.id)) next.delete(list.id)
    else next.add(list.id)
    storeSelectedIDs(next)
  }

  const move = ({ from, to }: { from: number; to: number }) => {
    const ordered = [...allLists]
    ordered.splice(to, 0, ...ordered.splice(from, 1))
    const positions = new Map(ordered.map((list, index) => [list.id, index]))
    mutateLists((draft) => draft.forEach((list) => (list.position = positions.get(list.id)!)))
  }

  const remove = (list: SavedList) => {
    const next = new Set(parseSelectedIDs(listSelectedIDs.get()))
    next.delete(list.id)
    storeSelectedIDs(next)
    mutateLists((draft) => draft.splice(draft.findIndex((entry) => entry.id === list.id), 1))
  }

  const openEditor = (list: SavedList | null) => {
    setEditor({ list })
    setEditorOpened(true)
  }

  const done = (event: React.MouseEvent<HTMLElement>) => {
    if (f7router.history.length > 1) f7router.back()
    else f7.popup.close(event.currentTarget.closest('.popup') as HTMLElement)
  }

  return (
    <Page className="saved-lists-page">
      <Navbar className="plain-sheet-navbar">
        <NavLeft>
          <Link onClick={done}>Done</Link>
        </NavLeft>
        <NavTitle>Saved Lists</NavTitle>
        <NavRight>
          <Link
            iconOnly
            aria-label="Sort"
            onClick={(event: React.MouseEvent<HTMLElement>) =>
              openMenu(
                event.currentTarget,
                sorts.map((option) => ({
                  text: option.title,
                  checked: option.id === sort,
                  onClick: () => {
                    setSort(option.id)
                    if (option.id !== 'manual') setReordering(false)
                  },
                })),
              )
            }
          >
            <Glyph name="arrow_up_arrow_down" className="nav-glyph small" />
          </Link>
          {sort === 'manual' && (
            <Link onClick={() => setReordering(!reordering)} className={reordering ? 'bold-link' : ''}>
              {reordering ? 'Done' : 'Edit'}
            </Link>
          )}
          <Link iconOnly aria-label="Add List" onClick={() => openEditor(null)}>
            <Glyph name="plus" className="nav-glyph" />
          </Link>
        </NavRight>
      </Navbar>
      {visible.length === 0 ? (
        <div className="unavailable">
          <Glyph name="list_bullet" className="unavailable-icon" />
          <h2 className="unavailable-title">No Lists Yet</h2>
          <p className="unavailable-description">Create a list to generate a random result.</p>
        </div>
      ) : (
        <>
          <List className="plain-list" dividersIos sortable sortableEnabled={reordering && sort === 'manual'} sortableMoveElements={false} onSortableSort={move}>
            {visible.map((list) => (
              <ListItem key={list.id} swipeout={!reordering} className="saved-list-row" onClick={() => !reordering && toggle(list)}>
                <span slot="title" className="saved-list-name">
                  {list.name}
                </span>
                {selectedIDs.has(list.id) && (
                  <span slot="after">
                    <Glyph name="checkmark" className="row-check" />
                  </span>
                )}
                <SwipeoutActions right>
                  <SwipeoutButton color="blue" className="swipe-edit" onClick={() => openEditor(list)} aria-label="Edit">
                    <Glyph name="pencil" />
                  </SwipeoutButton>
                  <SwipeoutButton
                    color="red"
                    close
                    aria-label="Delete"
                    onClick={() =>
                      confirmDestructive({
                        message: 'Its items and history will be removed.',
                        action: 'Delete',
                        onConfirm: () => remove(list),
                      })
                    }
                  >
                    <Glyph name="trash" />
                  </SwipeoutButton>
                </SwipeoutActions>
              </ListItem>
            ))}
          </List>
          <p className="plain-footnote">Select one or more lists. Their items are drawn from one combined pool.</p>
        </>
      )}
      {editor && (
        <ListEditorPopup
          opened={editorOpened}
          list={editor.list}
          nextPosition={nextPosition}
          onSave={(saved) => {
            if (!editor.list) {
              const next = new Set(parseSelectedIDs(listSelectedIDs.get()))
              next.add(saved.id)
              storeSelectedIDs(next)
            }
            setEditorOpened(false)
          }}
          onCancel={() => setEditorOpened(false)}
          onClosed={() => setEditor(null)}
        />
      )}
    </Page>
  )
}
