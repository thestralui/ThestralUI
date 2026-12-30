import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ThestralUIProvider,
  createThestralUI,
  type ThestralUIElement,
} from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { createRef } from 'react'
import { renderToString } from 'react-dom/server'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('server HTML connects an expanded trigger and region before registration', () => {
  const html = renderToString(
    <ThestralUIProvider config={config} disableInjectCSS>
      <Accordion type="single" defaultValue="open">
        {['open', 'closed'].map((value) => (
          <Accordion.Item key={value} value={value}>
            <Accordion.Header>
              <Accordion.Trigger>{value}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>{value} body</Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion>
    </ThestralUIProvider>
  )
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const [trigger, closed] = doc.querySelectorAll('button')
  const panel = doc.querySelector('[role="region"]')!
  expect(trigger.id).toBeTruthy()
  expect(panel.id).toBeTruthy()
  expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('aria-labelledby')).toBe(trigger.id)
  expect(closed.hasAttribute('aria-controls')).toBe(false)

  const repeated = renderToString(
    <ThestralUIProvider config={config} disableInjectCSS>
      <Accordion type="single" defaultValue="details">
        <Accordion.Item value="details">
          <Accordion.Header>
            <Accordion.Trigger id="summary">Summary</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Trigger>More</Accordion.Trigger>
          <Accordion.Trigger>Details</Accordion.Trigger>
          <Accordion.Content asChild>
            <section id="overview">Overview</section>
          </Accordion.Content>
          <Accordion.Content>First</Accordion.Content>
          <Accordion.Content>Second</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const list = new DOMParser().parseFromString(repeated, 'text/html')
  const triggers = Array.from(list.querySelectorAll('button'))
  const panels = Array.from(list.querySelectorAll('[role="region"]'))
  expect(new Set([...triggers, ...panels].map((node) => node.id)).size).toBe(6)
  expect(triggers[0].id).toBe('summary')
  expect(panels[0].id).toBe('overview')
  for (const button of triggers) {
    expect(button.getAttribute('aria-controls')?.split(' ')).toEqual(
      panels.map((node) => node.id)
    )
  }
  for (const region of panels)
    expect(region.getAttribute('aria-labelledby')).toBe('summary')
})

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

test('removing an open panel drops the trigger reference', () => {
  const scene = (show: boolean) => (
    <ThestralUIProvider config={config} disableInjectCSS>
      <Accordion type="single" defaultValue="section">
        <Accordion.Item value="section">
          <Accordion.Trigger>Details</Accordion.Trigger>
          {show && <Accordion.Content>Body</Accordion.Content>}
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const trigger = page.getByRole('button')
  expect(trigger.getAttribute('aria-controls')).toBe(page.getByRole('region').id)
  page.rerender(scene(false))
  expect(trigger.hasAttribute('aria-controls')).toBe(false)
})
