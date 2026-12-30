import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { act, fireEvent, render } from '@testing-library/react'
import { test, expect, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('a stale close for a previous item cannot erase the next selection', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="first" collapsible>
        {['first', 'second'].map((item) => (
          <Accordion.Item value={item} key={item}>
            <Accordion.Trigger>{item}</Accordion.Trigger>
          </Accordion.Item>
        ))}
      </Accordion>
    </ThestralUIProvider>
  )
  act(() => {
    page.getByText('second').click()
    page.getByText('first').click()
  })
  expect(page.getByText('second').getAttribute('aria-expanded')).toBe('true')
})

test.each(['single', 'multiple'] as const)(
  'reports selected values to control in %s mode',
  (type) => {
    const control = vi.fn()
    const page = render(
      <ThestralUIProvider config={config}>
        <Accordion
          {...(type === 'single' ? { type, collapsible: true } : { type })}
          control={control}
        >
          <Accordion.Item value="one">
            <Accordion.Trigger>one</Accordion.Trigger>
          </Accordion.Item>
        </Accordion>
      </ThestralUIProvider>
    )
    const trigger = page.getByText('one')
    fireEvent.click(trigger)
    fireEvent.click(trigger)
    expect(control.mock.calls).toEqual([[['one']], [[]]])
  }
)
