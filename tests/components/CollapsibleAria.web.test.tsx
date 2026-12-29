import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Accordion } from '@thestralui/accordion'
import { Collapsible } from '@thestralui/collapsible'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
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

test('scoped HeightAnimator belongs to its own item and does not mount a nested closed panel', () => {
  const scoped = { __scopeAccordion: 'details' }
  const scene = (open: boolean) => (
    <ThestralUIProvider config={config} disableInjectCSS>
      <Accordion type="single" value={open ? 'a' : ''} {...scoped}>
        <Accordion.Item value="a" {...scoped} __scopeCollapsible="unrelated">
          <Accordion.Trigger {...scoped}>Open details</Accordion.Trigger>
          <Accordion.HeightAnimator
            data-testid="panel"
            padding={10}
            borderWidth={2}
            disableClassName
          >
            <Accordion.Content {...scoped}>
              <Accordion type="single">
                <Accordion.Item value="b">
                  <Accordion.Content>inner body</Accordion.Content>
                </Accordion.Item>
              </Accordion>
            </Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  expect(page.getByText('Open details')).toHaveAttribute('aria-expanded', 'true')
  expect(page.queryByText('inner body')).toBeNull()
  page.rerender(scene(false))
  expect(page.getByTestId('panel')).not.toBeVisible()
  const collapsed = getComputedStyle(page.getByTestId('panel'))
  expect(collapsed.paddingTop).toBe('0px')
  expect(collapsed.borderTopWidth).toBe('0px')
  expect(page.container.querySelector('[role="region"]')).toBeNull()
})

test('an animator inherits its named item without a second scope prop', () => {
  const scope = { __scopeAccordion: 'named' }
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="a" {...scope}>
        <Accordion.Item value="a" {...scope}>
          <Accordion.HeightAnimator data-testid="named-panel">
            <Accordion.Content {...scope}>Scoped details</Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('named-panel')).toBeVisible()
  expect(page.getByText('Scoped details')).toBeVisible()
})

test('a forwarded Collapsible scope cannot disconnect an accordion trigger', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single">
        <Accordion.Item value="a" __scopeCollapsible="unrelated">
          <Accordion.Trigger>Toggle A</Accordion.Trigger>
          <Accordion.Content>Body A</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  fireEvent.click(page.getByText('Toggle A'))
  expect(page.getByText('Toggle A')).toHaveAttribute('aria-expanded', 'true')
  expect(page.getByText('Body A')).toBeVisible()
})

test('an unscoped animator retains only its own open content', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="outer">
        <Accordion.Item value="outer">
          <Accordion.HeightAnimator>
            <Accordion.Content>
              Outer panel
              <Accordion type="single">
                <Accordion.Item value="inner">
                  <Accordion.Content>Unopened panel</Accordion.Content>
                </Accordion.Item>
              </Accordion>
            </Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  expect(page.getByText('Outer panel')).toBeInTheDocument()
  expect(page.queryByText('Unopened panel')).toBeNull()
})

test('an initially closed animator does not reserve its padding or border', async () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single">
        <Accordion.Item value="closed">
          <Accordion.HeightAnimator
            data-testid="decorated"
            padding={10}
            borderWidth={2}
            disableClassName
          >
            <Accordion.Content>Closed body</Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const panel = page.getByTestId('decorated')
  await waitFor(() => expect(panel.style.minHeight).toBe('0px'))
  expect(getComputedStyle(panel).paddingTop).toBe('0px')
  expect(getComputedStyle(panel).borderTopWidth).toBe('0px')
  expect(panel).not.toBeVisible()
})

test('opening a panel uses its unscaled layout height', async () => {
  const original = HTMLElement.prototype.getBoundingClientRect
  const previous = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')!
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get: () => 124,
  })
  HTMLElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 100, 62)
  try {
    const page = render(
      <ThestralUIProvider config={config} disableInjectCSS>
        <Accordion type="single">
          <Accordion.Item value="item">
            <Accordion.Trigger>Open height test</Accordion.Trigger>
            <Accordion.HeightAnimator data-testid="measure" disableClassName>
              <Accordion.Content>measured</Accordion.Content>
            </Accordion.HeightAnimator>
          </Accordion.Item>
        </Accordion>
      </ThestralUIProvider>
    )
    // disableClassName switches to inline styles after the initial paint.
    // Exercise the click against that committed, closed panel.
    await waitFor(() => expect(page.getByTestId('measure').style.minHeight).toBe('0px'))
    fireEvent.click(page.getByText('Open height test'))
    expect(getComputedStyle(page.getByTestId('measure')).minHeight).toBe('124px')
  } finally {
    HTMLElement.prototype.getBoundingClientRect = original
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', previous)
  }
})

test('two opens in the same batch keep one multiple-selection value', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="multiple" onValueChange={change}>
        <Accordion.Item value="twice">
          <Accordion.Trigger>Open twice</Accordion.Trigger>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const trigger = page.getByText('Open twice')
  act(() => {
    trigger.click()
    trigger.click()
  })
  expect(change.mock.calls.at(-1)?.[0]).toEqual(['twice'])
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

test('additional triggers and panels share relationships without sharing IDs', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Trigger>Open</Accordion.Trigger>
          <Accordion.Trigger>Toggle</Accordion.Trigger>
          <Accordion.Content>First</Accordion.Content>
          <Accordion.Content>Second</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const triggers = page.getAllByRole('button'),
    panels = page.getAllByRole('region')
  const ids = [...triggers, ...panels].map((node) => node.id)
  expect(new Set(ids).size).toBe(4)
  for (const trigger of triggers)
    expect(trigger.getAttribute('aria-controls')?.split(' ')).toEqual(
      panels.map((node) => node.id)
    )
  for (const panel of panels)
    expect(panel).toHaveAttribute('aria-labelledby', triggers[0].id)
})
