import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI, Text } from '@thestralui/core'
import { ContextMenu, EditMenu } from '@thestralui/glass/action'
import { fireEvent, render, cleanup } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('right click preserves the regular row action and commits the custom preview', async () => {
  const tap = vi.fn(),
    commit = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <ContextMenu
        items={[{ id: 'share', title: 'Share', onPress: vi.fn() }]}
        preview={<Text>Venue preview</Text>}
        onCommit={commit}
        commitLabel="Visit venue"
      >
        <button type="button" onClick={tap}>
          Venue
        </button>
      </ContextMenu>
    </ThestralUIProvider>
  )
  fireEvent.contextMenu(page.getByRole('button', { name: 'Venue' }))
  fireEvent.click(await page.findByRole('button', { name: 'Visit venue' }))
  expect(commit).toHaveBeenCalledOnce()
  expect(tap).not.toHaveBeenCalled()
  fireEvent.click(page.getByRole('button', { name: 'Venue' }))
  expect(tap).toHaveBeenCalledOnce()
})

test('keyboard edit menu copies exactly the selected content', async () => {
  const writeText = vi.fn(async () => {})
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  try {
    const page = render(
      <ThestralUIProvider config={config}>
        <EditMenu testID="address" items={[]} selectedText="حي الفوانيس" copyLabel="نسخ">
          <button type="button">Venue address</button>
        </EditMenu>
      </ThestralUIProvider>
    )
    fireEvent.keyDown(page.getByRole('button'), { key: 'F10', shiftKey: true })
    fireEvent.click(await page.findByRole('menuitem', { name: 'نسخ' }))
    expect(writeText).toHaveBeenCalledWith('حي الفوانيس')
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
})
