import '@testing-library/jest-dom'

import { render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Kbd } from '@thestralui/private-ui/kbd'
import type { ReactNode } from 'react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

function wrapper({ children }: { children: ReactNode }) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

test('literal keys use inline keyboard semantics and stay outside the tab order', () => {
  const { getByText } = render(
    <p>
      Press <Kbd>Escape</Kbd> or <Kbd keys="F1" />.
    </p>,
    { wrapper }
  )
  for (const label of ['Escape', 'F1']) {
    const key = getByText(label)
    expect(key.tagName).toBe('KBD')
    expect(key.parentElement?.tagName).toBe('P')
    expect(key.tabIndex).toBe(-1)
    expect(key).not.toHaveAttribute('role')
  }
})

test('an Apple shortcut keeps its key order in RTL and exposes spoken modifier names', () => {
  const { getByText } = render(
    <div dir="rtl">
      <Kbd platform="apple" keys={['Mod', 'Shift', 'K']} />
    </div>,
    { wrapper }
  )
  const glyphs = getByText('⌘⇧K')
  const key = glyphs.closest('kbd')
  expect(key).toBeInTheDocument()
  expect(getComputedStyle(key!).direction).toBe('ltr')
  expect(getComputedStyle(key!).unicodeBidi).toBe('isolate')
  expect(glyphs).toHaveAttribute('aria-hidden', 'true')
  const spoken = getByText('Command + Shift + K')
  expect(key).toContainElement(spoken)
  expect(spoken.closest('[aria-hidden="true"]')).toBeNull()
})

test('detects the browser keyboard and honors an explicit spoken label', () => {
  const platform = vi
    .spyOn(window.navigator, 'platform', 'get')
    .mockReturnValue('MacIntel')
  try {
    const { getByText, queryByText, rerender } = render(<Kbd keys={['Mod', 'K']} />, {
      wrapper,
    })
    expect(getByText('⌘K')).toHaveAttribute('aria-hidden', 'true')
    expect(getByText('Command + K')).toBeInTheDocument()
    platform.mockReturnValue('Win32')
    rerender(<Kbd key="pc" keys={['Mod', 'K']} />)
    expect(getByText('Ctrl+K')).toHaveAttribute('aria-hidden', 'true')
    expect(getByText('Control + K')).toBeInTheDocument()
    rerender(<Kbd keys={['Mod', 'K']} aria-label="Open search" />)
    expect(getByText('Open search').closest('kbd')).toContainElement(getByText('Ctrl+K'))
    expect(queryByText('Control + K')).toBeNull()
  } finally {
    platform.mockRestore()
  }
})
