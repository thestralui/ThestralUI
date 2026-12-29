import { cleanup, render } from '@testing-library/react'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { wrapChildrenInText } from '@thestralui/ui/components/typography/text/index'
import { afterEach, expect, test } from 'vitest'
import { Surface } from '@thestralui/ui/components/surfaces/surface/surface.skin'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('raising and lowering a surface preserves the focused editor and draft', () => {
  const panel = (level?: 1 | 2) => (
    <ThestralUIProvider config={config}>
      <Surface level={level}>
        <input />
      </Surface>
    </ThestralUIProvider>
  )
  const page = render(panel())
  const editor = page.getByRole('textbox') as HTMLInputElement
  editor.focus()
  editor.value = 'draft'
  for (const level of [2, 1, 2, undefined] as const) {
    page.rerender(panel(level))
    expect(page.getByRole('textbox')).toBe(editor)
    expect(document.activeElement).toBe(editor)
    expect(editor.value).toBe('draft')
  }
})

test('inserting an icon preserves the caption host', () => {
  const content = (icon: boolean) => (
    <div>
      {wrapChildrenInText('span', { children: [icon && <i key="icon" />, 'Caption'] })}
    </div>
  )
  const page = render(content(false))
  const caption = page.getByText('Caption')
  page.rerender(content(true))
  expect(page.getByText('Caption')).toBe(caption)
})
