import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Accordion } from '@thestralui/accordion'
import { Collapsible } from '@thestralui/collapsible'
import { fireEvent, render } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

// aria-controls must name an element that exists: an id with no element behind
// it is an invalid aria reference (lighthouse and axe flag every closed item)
function expectControlsResolve(container: HTMLElement) {
  for (const trigger of container.querySelectorAll('[aria-controls]')) {
    const id = trigger.getAttribute('aria-controls')!
    expect(container.ownerDocument.getElementById(id)).not.toBeNull()
  }
}

describe('Collapsible aria-controls', () => {
  test('points at the rendered content and is dropped while closed', () => {
    const rendered = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Collapsible>
          <Collapsible.Trigger data-testid="trigger">toggle</Collapsible.Trigger>
          <Collapsible.Content data-testid="content">body</Collapsible.Content>
        </Collapsible>
      </ThestralUIProvider>
    )

    const trigger = rendered.getByTestId('trigger')
    expect(trigger).not.toHaveAttribute('aria-controls')

    fireEvent.click(trigger)
    const content = rendered.getByTestId('content')
    expect(trigger.getAttribute('aria-controls')).toBe(content.id)
    expectControlsResolve(rendered.container)
  })

  test('accordion items only reference content that is mounted', () => {
    const rendered = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Accordion type="single" collapsible defaultValue="a">
          {['a', 'b', 'c'].map((value) => (
            <Accordion.Item key={value} value={value}>
              <Accordion.Trigger>{value}</Accordion.Trigger>
              <Accordion.Content>{value} body</Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion>
      </ThestralUIProvider>
    )

    expect(rendered.container.querySelectorAll('[aria-controls]')).toHaveLength(1)
    expectControlsResolve(rendered.container)
  })
})

test('disclosures keep presence options off their DOM content frames', () => {
  const log = vi.spyOn(console, 'error')
  const options = {
    mode: 'wait' as const,
    initial: false,
    custom: { direction: 1 },
    onExitComplete: vi.fn(),
    presenceAffectsLayout: true,
  }
  try {
    const view = render(
      <ThestralUIProvider config={config}>
        <Collapsible open>
          <Collapsible.Content {...options} testID="plain">
            Body
          </Collapsible.Content>
        </Collapsible>
        <Accordion type="single" defaultValue="section">
          <Accordion.Item value="section">
            <Accordion.Trigger>Section</Accordion.Trigger>
            <Accordion.Content {...options} testID="section">
              Body
            </Accordion.Content>
          </Accordion.Item>
        </Accordion>
      </ThestralUIProvider>
    )
    for (const id of ['plain', 'section']) {
      const panel = view.getByTestId(id)
      for (const name of Object.keys(options)) expect(panel).not.toHaveAttribute(name)
    }
    expect(log.mock.calls.flat().join(' ')).not.toMatch(
      /initial|presenceAffectsLayout|onExitComplete/
    )
  } finally {
    log.mockRestore()
  }
})
