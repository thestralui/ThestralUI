import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  createThestralUI,
  type ThestralUIElement,
} from '@thestralui/core'
import { Accordion } from '@thestralui/accordion'
import { createRef } from 'react'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('a slotted panel retains its ref, region and label connection', () => {
  const ref = createRef<ThestralUIElement>()
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="section">
        <Accordion.Item value="section">
          <Accordion.Trigger>Section</Accordion.Trigger>
          <Accordion.Content asChild ref={ref}>
            <section data-testid="custom">Body</section>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const panel = page.getByTestId('custom')
  const trigger = page.getByText('Section')
  expect(panel.getAttribute('role')).toBe('region')
  expect(panel.getAttribute('aria-labelledby')).toBe(trigger.id)
  expect(panel.id).toBe(trigger.getAttribute('aria-controls'))
  expect(ref.current).toBe(panel)
})
