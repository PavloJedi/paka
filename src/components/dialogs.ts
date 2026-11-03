import { f7 } from 'framework7-react'

export interface MenuItem {
  text: string
  checked?: boolean
  onClick: () => void
}

export function openMenu(target: HTMLElement, items: MenuItem[]): void {
  f7.actions
    .create({
      targetEl: target,
      convertToPopover: true,
      forceToPopover: true,
      backdrop: false,
      cssClass: 'menu-popover',
      buttons: items.map((item) => ({
        text: item.checked ? `<span class="menu-check f7-icons">checkmark</span>${item.text}` : item.text,
        onClick: item.onClick,
      })),
    })
    .open()
}

export function confirmDestructive(options: { title?: string; message?: string; action: string; onConfirm: () => void }): void {
  const labels = [options.title, options.message]
    .filter((text): text is string => Boolean(text))
    .map((text, index) => ({ text, label: true, cssClass: index === 0 && options.title ? 'actions-title' : '' }))
  const actions = f7.actions.create({
    buttons: [
      [...labels, { text: options.action, color: 'red', onClick: options.onConfirm }],
      [{ text: 'Cancel', strong: true }],
    ],
  })
  actions.on('closed', () => actions.destroy())
  actions.open()
}

export function alertWithActions(title: string, text: string, buttons: { text: string; strong?: boolean; onClick?: () => void }[]): void {
  f7.dialog
    .create({
      title,
      text,
      verticalButtons: buttons.length > 1,
      buttons,
      destroyOnClose: true,
    })
    .open()
}
