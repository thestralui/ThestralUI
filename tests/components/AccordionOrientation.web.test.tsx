import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('horizontal navigation uses a row layout', async () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" orientation="horizontal" testID="row" disableClassName />
    </ThestralUIProvider>
  )
  await waitFor(() => expect(page.getByTestId('row').style.flexDirection).toBe('row'))
})

test.each(['vertical', 'horizontal'] as const)(
  'a %s accordion leaves perpendicular arrows and shortcuts to the browser',
  (orientation) => {
    const page = render(
      <ThestralUIProvider config={config}>
        <Accordion type="single" orientation={orientation}>
          {['one', 'two'].map((id) => (
            <Accordion.Item key={id} value={id}>
              <Accordion.Trigger>{id}</Accordion.Trigger>
            </Accordion.Item>
          ))}
        </Accordion>
      </ThestralUIProvider>
    )
    const first = page.getByText('one')
    const second = page.getByText('two')
    const vertical = orientation === 'vertical'
    const key = vertical ? 'ArrowDown' : 'ArrowRight'
    first.focus()
    expect(fireEvent.keyDown(first, { key: vertical ? 'ArrowRight' : 'ArrowDown' })).toBe(
      true
    )
    expect(fireEvent.keyDown(first, { key, ctrlKey: true })).toBe(true)
    expect(document.activeElement).toBe(first)
    expect(fireEvent.keyDown(first, { key })).toBe(false)
    expect(document.activeElement).toBe(second)
  }
)
