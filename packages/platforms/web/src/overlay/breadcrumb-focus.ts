function choices(menu: React.ComponentRef<'span'>) {
  return Array.from(
    menu.querySelectorAll<React.ComponentRef<'span'>>(
      '[role="menuitem"]:not([aria-disabled="true"])'
    )
  )
}

export function openCrumbMenu(
  container: React.ComponentRef<'div'>,
  last: boolean,
  dismiss: () => void
) {
  const menu = container.querySelector<React.ComponentRef<'span'>>('[role="menu"]')!
  const entries = choices(menu)
  const initial = entries[last ? entries.length - 1 : 0] ?? menu
  initial.focus()

  function dismissOutside(event: Event) {
    if (
      !container.contains(
        event.target as NonNullable<React.ComponentRef<'span'>['parentNode']>
      )
    )
      dismiss()
  }
  const page = container.ownerDocument
  page.addEventListener('pointerdown', dismissOutside, true)
  page.addEventListener('focusin', dismissOutside)
  return () => {
    page.removeEventListener('pointerdown', dismissOutside, true)
    page.removeEventListener('focusin', dismissOutside)
  }
}

export function restoreCrumbFocus(container: React.ComponentRef<'div'> | null) {
  container
    ?.querySelector<React.ComponentRef<'button'>>('[aria-haspopup="menu"]')
    ?.focus()
}

export function crumbMenu(origin: React.SyntheticEvent['target']) {
  const target = origin as React.ComponentRef<'span'>
  const menu = target.closest<React.ComponentRef<'span'>>('[role="menu"]')
  if (!menu) return
  return {
    link() {
      const anchor = target.closest('a')
      if (anchor) return () => anchor.click()
    },
    order() {
      const entries = choices(menu)
      return {
        count: entries.length,
        index: entries.indexOf(target),
        focus: (index: number) => entries[index]?.focus(),
      }
    },
  }
}
