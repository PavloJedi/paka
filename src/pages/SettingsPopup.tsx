import { Button, Link, Navbar, NavLeft, NavRight, NavTitle, Page, Popup, Segmented, View } from 'framework7-react'
import { Glyph } from '../components/Glyph'
import { Portal } from '../components/Portal'
import { themeActions, useTheme } from '../state'
import { accentPresetNames, accentPresets, appearances, capitalized, contrastText, fromHex, toHex } from '../services/theme'

export function SettingsPopup({ opened, onClosed }: { opened: boolean; onClosed: () => void }) {
  const { theme } = useTheme()
  return (
    <Portal>
      <Popup className="sheet-popup" opened={opened} push swipeToClose onPopupClosed={onClosed}>
        <View>
          <Page className="grouped-page">
            <Navbar>
              <NavLeft>
                <Link iconOnly popupClose aria-label="Close settings">
                  <Glyph name="xmark" className="nav-glyph small" />
                </Link>
              </NavLeft>
              <NavTitle>Settings</NavTitle>
              <NavRight>
                <Link popupClose className="bold-link">
                  Done
                </Link>
              </NavRight>
            </Navbar>
            <div className="form">
              <section className="form-section">
                <h3 className="form-header">Appearance</h3>
                <div className="form-group padded">
                  <Segmented strong className="appearance-segmented">
                    {appearances.map((appearance) => (
                      <Button key={appearance} active={theme.appearance === appearance} onClick={() => themeActions.setAppearance(appearance)}>
                        {capitalized(appearance)}
                      </Button>
                    ))}
                  </Segmented>
                </div>
              </section>
              <section className="form-section">
                <h3 className="form-header">Accent color</h3>
                <div className="form-group">
                  <div className="accent-grid">
                    {accentPresetNames.map((name) => (
                      <button
                        type="button"
                        key={name}
                        className="accent-option"
                        aria-label={capitalized(name)}
                        aria-pressed={theme.accentName === name}
                        onClick={() => themeActions.setAccentName(name)}
                      >
                        <span className="accent-swatch" style={{ background: toHex(accentPresets[name]), color: contrastText(accentPresets[name]) }}>
                          {theme.accentName === name && <Glyph name="checkmark" />}
                        </span>
                        <span className="accent-title">{capitalized(name)}</span>
                      </button>
                    ))}
                  </div>
                  <label className="form-row">
                    <span className="form-row-title">Custom color</span>
                    <span className="color-well">
                      <input
                        type="color"
                        aria-label="Custom color"
                        value={toHex(theme.customRGB)}
                        onChange={(event) => {
                          themeActions.setCustomRGB(fromHex(event.target.value))
                          themeActions.setAccentName('custom')
                        }}
                      />
                    </span>
                  </label>
                  {theme.accentName === 'custom' ? (
                    <div className="form-row tinted">
                      <Glyph name="checkmark_circle_fill" className="row-icon" />
                      <span>Custom color selected</span>
                    </div>
                  ) : (
                    <button type="button" className="form-row tinted row-button" onClick={() => themeActions.setAccentName('custom')}>
                      Use saved custom color
                    </button>
                  )}
                </div>
                <p className="form-footer">Your color is gently adjusted when needed to keep buttons and text readable.</p>
              </section>
              <section className="form-section">
                <div className="form-group">
                  <div className="form-row">
                    <Glyph name="wifi_slash" className="row-icon tinted" />
                    <span>Works completely offline</span>
                  </div>
                  <div className="form-row">
                    <Glyph name="device_phone_portrait" className="row-icon tinted" />
                    <span>Stored only on this device</span>
                  </div>
                </div>
                <p className="form-footer centered">
                  PaKa Random
                  <br />
                  Random decisions for Pasha &amp; Katya
                  <br />
                  Version 1.0
                </p>
              </section>
            </div>
          </Page>
        </View>
      </Popup>
    </Portal>
  )
}
