import { Link, Navbar, NavRight, Page } from 'framework7-react'
import type { Router } from 'framework7/types'
import { useState } from 'react'
import { Glyph } from '../components/Glyph'
import { SettingsPopup } from './SettingsPopup'

const cards = [
  { title: 'Number', symbol: 'number', path: '/number/' },
  { title: 'List', symbol: 'list_bullet', path: '/list/' },
  { title: 'Yes / No', symbol: 'question', path: '/yes-no/' },
]

export function HomePage({ f7router }: { f7router: Router.Router }) {
  const [settingsOpened, setSettingsOpened] = useState(false)
  return (
    <Page className="home-page">
      <Navbar title="PaKa Random">
        <NavRight>
          <Link iconOnly onClick={() => setSettingsOpened(true)} aria-label="Settings">
            <Glyph name="slider_horizontal_3" className="nav-glyph" />
          </Link>
        </NavRight>
      </Navbar>
      <div className="home">
        <h2 className="home-heading">Generators</h2>
        <div className="home-grid">
          {cards.map((card) => (
            <button type="button" key={card.path} className="home-card" onClick={() => f7router.navigate(card.path)}>
              <span className="home-card-symbol">
                <Glyph name={card.symbol} />
              </span>
              <span className="home-card-title">{card.title}</span>
            </button>
          ))}
        </div>
        <div className="home-footer">
          <Glyph name="sparkles" />
          <span>For Pasha &amp; Katya · Less deciding. More doing.</span>
        </div>
      </div>
      <SettingsPopup opened={settingsOpened} onClosed={() => setSettingsOpened(false)} />
    </Page>
  )
}
