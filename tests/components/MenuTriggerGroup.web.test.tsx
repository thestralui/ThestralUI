import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { render, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('the menubar wraps at AX5 and keeps the focused trigger through text size changes', async () => {
  const root = document.documentElement
  const originalSize = root.style.fontSize
  const originalZoom = root.style.zoom
  const { getByRole, unmount } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Menu.TriggerGroup>
        <button type="button">Account settings</button>
        <button type="button">Notification preferences</button>
      </Menu.TriggerGroup>
    </ThestralUIProvider>
  )
  try {
    const bar = getByRole('menubar')
    const trigger = getByRole('button', { name: 'Notification preferences' })
    trigger.focus()
    for (const [scale, wrap] of [
      [1.353, 'nowrap'],
      [1.786, 'wrap'],
      [2.143, 'wrap'],
      [2.643, 'wrap'],
      [3.143, 'wrap'],
      [3.571, 'wrap'],
    ] as const) {
      root.style.fontSize = `${16 * scale}px`
      await waitFor(() => expect(getComputedStyle(bar).flexWrap).toBe(wrap))
    }
    root.style.fontSize = '16px'
    await waitFor(() => expect(getComputedStyle(bar).flexWrap).toBe('nowrap'))
    for (const [zoom, wrap] of [
      ['357.1%', 'wrap'],
      ['125%', 'nowrap'],
      ['3.571', 'wrap'],
      ['1', 'nowrap'],
    ]) {
      root.style.zoom = zoom
      await waitFor(() => expect(getComputedStyle(bar).flexWrap).toBe(wrap))
    }
    expect(document.activeElement).toBe(trigger)
  } finally {
    unmount()
    root.style.fontSize = originalSize
    root.style.zoom = originalZoom
  }
})
