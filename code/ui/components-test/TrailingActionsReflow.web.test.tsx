import '@testing-library/jest-dom'
import { defaultConfig } from '@thestralui/config/v6'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { fireEvent, render, waitFor, within } from '@testing-library/react'
import { ListItem } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'
import TrailingActionsCase, {
  region,
  subtitle,
  title,
} from '../../../ci/checks/i18n/TrailingActionsCase'

const config = createThestralUI(defaultConfig)

afterEach(() => vi.unstubAllGlobals())

test.each(['fontSize', 'zoom'] as const)(
  'mounted controls reflow at AX5 %s, retain their actions and restore the default layout',
  async (property) => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    )
    Element.prototype.scrollIntoView ??= () => {}
    const root = document.documentElement
    const original = root.style[property]
    // Install the app CSS before rendering so portal styles retain their cascade order in jsdom.
    const stylesheet = document.createElement('style')
    stylesheet.textContent = config.getCSS()
    document.head.appendChild(stylesheet)
    const view = render(
      <ThestralUIProvider disableInjectCSS config={config} defaultTheme="light">
        <TrailingActionsCase />
      </ThestralUIProvider>
    )
    const trip = view.getByTestId('trip')
    const tabs = view.getByRole('tablist')
    const toggles = view.getByTestId('toggles')
    const bike = within(toggles).getByRole('button', { name: 'Bike paths' })
    const trigger = view.getByRole('combobox')
    const result = view.getByTestId('result')
    const showToast = view.getByRole('button', { name: 'Show toast' })
    try {
      fireEvent.click(showToast)
      const keep = view.getByRole('button', { name: 'Keep my draft' })
      const actions = keep.parentElement!
      for (const scale of [1, 3.571, 1]) {
        root.style[property] = property === 'fontSize' ? `${scale * 16}px` : String(scale)
        const enlarged = scale > 1
        await waitFor(() => {
          const direction = enlarged ? 'column' : 'row'
          for (const frame of [trip, view.getByTestId('footer'), actions]) {
            expect(getComputedStyle(frame).flexDirection).toBe(direction)
          }
          expect(getComputedStyle(tabs).flexWrap === 'wrap').toBe(enlarged)
          expect(getComputedStyle(toggles).flexWrap === 'wrap').toBe(enlarged)
          for (const label of [
            within(trip).getByText(title),
            within(trip).getByText(subtitle),
            view.getByText('Read the trip plan with the group'),
            view.getByTestId('value'),
          ]) {
            expect(getComputedStyle(label).whiteSpace === 'nowrap').toBe(!enlarged)
          }
        })
        if (enlarged) fireEvent.click(bike)
        expect(view.getByTestId('chevron')).toBeVisible()
        fireEvent.keyDown(trigger, { key: 'Enter' })
        const option = await view.findByRole('option', { name: region })
        expect(view.getByTestId('selected')).toBeVisible()
        expect(
          getComputedStyle(within(option).getByText(region)).whiteSpace === 'nowrap'
        ).toBe(!enlarged)
        fireEvent.keyDown(option, { key: 'Enter' })
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
      }
      expect(bike).toHaveAttribute('aria-pressed', 'true')
      fireEvent.click(within(trip).getByRole('button', { name: 'Edit' }))
      expect(result).toHaveTextContent('Edited')
      fireEvent.click(view.getByRole('button', { name: 'Send plan' }))
      expect(result).toHaveTextContent('Sent')
      const nearby = within(tabs).getByRole('tab', { name: 'Nearby' })
      fireEvent.click(nearby)
      expect(nearby).toHaveAttribute('aria-selected', 'true')
      fireEvent.click(keep)
      expect(result).toHaveTextContent('Kept')
      await waitFor(() => expect(keep).not.toBeInTheDocument())
      fireEvent.click(showToast)
      fireEvent.click(view.getByRole('button', { name: 'Send the trip plan' }))
      expect(result).toHaveTextContent('Shared')
    } finally {
      view.unmount()
      stylesheet.remove()
      root.style[property] = original
    }
  }
)

test('explicit line counts override the compact label default at each scale', async () => {
  const root = document.documentElement
  const original = root.style.fontSize
  const stylesheet = document.createElement('style')
  stylesheet.textContent = config.getCSS()
  document.head.appendChild(stylesheet)
  const view = render(
    <ThestralUIProvider disableInjectCSS config={config} defaultTheme="light">
      <ListItem.Text numberOfLines={2}>Two lines</ListItem.Text>
      <ListItem.Text ellipsis={false}>Always wrap</ListItem.Text>
      <ListItem.Text ellipsis>Always compact</ListItem.Text>
    </ThestralUIProvider>
  )
  try {
    for (const size of ['16px', '57px', '16px']) {
      root.style.fontSize = size
      await waitFor(() => {
        expect(root.hasAttribute('data-ax-reflow')).toBe(size === '57px')
        const limited = getComputedStyle(view.getByText('Two lines'))
        expect(limited.webkitLineClamp).toBe('2')
        expect(limited.whiteSpace).not.toBe('nowrap')
        expect(getComputedStyle(view.getByText('Always wrap')).whiteSpace).not.toBe(
          'nowrap'
        )
        expect(getComputedStyle(view.getByText('Always compact')).whiteSpace).toBe(
          'nowrap'
        )
      })
    }
  } finally {
    view.unmount()
    stylesheet.remove()
    root.style.fontSize = original
  }
})
