import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { fireEvent, render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test.each(['single', 'multiple'] as const)(
  'can expand an empty key in %s mode',
  (type) => {
    const page = render(
      <ThestralUIProvider config={config}>
        <Accordion {...(type === 'single' ? { type, collapsible: true } : { type })}>
          <Accordion.Item value="">
            <Accordion.Trigger>Empty</Accordion.Trigger>
          </Accordion.Item>
        </Accordion>
      </ThestralUIProvider>
    )
    const trigger = page.getByText('Empty')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  }
)
