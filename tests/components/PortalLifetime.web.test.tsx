import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  allPortalHosts,
  portalListeners,
  Portal,
  PortalHost,
  PortalItem,
  PortalProvider,
} from '@thestralui/portal'
import { cleanup, render } from '@testing-library/react'
import { Activity, useEffect, useLayoutEffect, useRef } from 'react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

test('an owner can focus a modal field in its opening effect', () => {
  function Panel() {
    const second = useRef<HTMLTextAreaElement>(null)
    useEffect(() => {
      second.current?.focus()
    }, [])
    return (
      <Portal accessibilityViewIsModal>
        <input aria-label="First" />
        <textarea ref={second} aria-label="Second" />
      </Portal>
    )
  }
  const view = render(
    <ThestralUIProvider config={config}>
      <Panel />
    </ThestralUIProvider>
  )
  expect(document.activeElement).toBe(view.getByLabelText('Second'))
})

test('a retained nested modal leaves its parent interactive until it opens', () => {
  const scene = (parent: boolean, child: boolean) => (
    <ThestralUIProvider config={config}>
      <button type="button">Outside</button>
      <Portal
        hidden={!parent}
        accessibilityElementsHidden={!parent}
        accessibilityViewIsModal={parent}
      >
        <div role="dialog" aria-modal="true" aria-hidden={!parent}>
          <button type="button">Open inner</button>
          <Portal
            hidden={!child}
            accessibilityElementsHidden={!child}
            accessibilityViewIsModal={child}
          >
            <button type="button">Inner</button>
          </Portal>
        </div>
      </Portal>
    </ThestralUIProvider>
  )
  const view = render(scene(false, false))
  view.rerender(scene(true, false))
  const outer = view.getByText('Open inner')
  expect(outer.closest('[inert]')).toBeNull()
  expect(view.getByText('Outside').closest('[inert]')).toBeTruthy()
  view.rerender(scene(true, true))
  expect(outer.closest('[inert]')).toBeTruthy()
  expect(view.getByText('Inner').closest('[inert]')).toBeNull()
  view.rerender(scene(true, false))
  expect(outer.closest('[inert]')).toBeNull()
})

test('an unnamed PortalItem targets the root host and detaches in pass-through mode', () => {
  const content = (passThrough = false) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <PortalHost name="root" />
      <PortalItem passThrough={passThrough}>Announcement</PortalItem>
    </ThestralUIProvider>
  )
  const view = render(content())
  expect(allPortalHosts.get('root')?.textContent).toBe('Announcement')
  view.rerender(content(true))
  expect(allPortalHosts.get('root')?.textContent).toBe('')
  expect(view.getByText('Announcement')).toBeTruthy()
})

test('separate providers resolve their own root and named hosts', () => {
  const screen = (label: string, rootHostName?: string) => (
    <ThestralUIProvider config={config}>
      <PortalProvider rootHostName={rootHostName}>
        <PortalItem>{label}</PortalItem>
        <PortalHost name="toolbar" />
        <PortalItem hostName="toolbar">{label} tools</PortalItem>
      </PortalProvider>
    </ThestralUIProvider>
  )
  const first = render(screen('First'))
  const second = render(screen('Second'))
  const third = render(screen('Third', 'custom'))
  expect(first.container.textContent).toBe('First toolsFirst')
  expect(second.container.textContent).toBe('Second toolsSecond')
  expect(third.container.textContent).toBe('Third toolsThird')
  second.unmount()
  expect(first.container.textContent).toBe('First toolsFirst')
})

test('releases the final listener bucket and host across 50 route lifetimes', () => {
  const initialHosts = allPortalHosts.size
  const initialNames = Object.keys(portalListeners).length
  for (let i = 0; i < 50; i++) {
    const name = 'detail-' + i
    const view = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalHost name={name} />
        <PortalItem hostName={name}>Venue hours</PortalItem>
      </ThestralUIProvider>
    )
    expect(allPortalHosts.get(name)?.textContent).toBe('Venue hours')
    expect(portalListeners[name].size).toBe(1)
    view.unmount()
    expect(allPortalHosts.size).toBe(initialHosts)
    expect(Object.keys(portalListeners)).toHaveLength(initialNames)
  }
})

test('pauses portaled child effects when only the host Activity hides', () => {
  let active = 0
  function Content() {
    useLayoutEffect(() => {
      active++
      return () => {
        active--
      }
    }, [])
    return <>Hours</>
  }
  const renderHost = (visible: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={visible ? 'visible' : 'hidden'}>
        <PortalHost name="detail" />
      </Activity>
      <PortalItem hostName="detail">
        <Content />
      </PortalItem>
    </ThestralUIProvider>
  )
  const view = render(renderHost(true))
  for (let i = 0; i < 50; i++) {
    expect(active).toBe(1)
    view.rerender(renderHost(false))
    expect(active).toBe(0)
    expect(allPortalHosts.has('detail')).toBe(false)
    view.rerender(renderHost(true))
  }
  expect(allPortalHosts.get('detail')?.textContent).toBe('Hours')
  view.unmount()
  expect(active).toBe(0)
})

test('hides content portaled to the document when the owning route hides', async () => {
  const { Portal } = await import('@thestralui/portal')
  const content = (visible: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Activity mode={visible ? 'visible' : 'hidden'}>
        <Portal open>
          <button type="button">Hours</button>
        </Portal>
      </Activity>
    </ThestralUIProvider>
  )
  const view = render(content(true))
  expect(view.getByRole('button', { name: 'Hours' })).toBeTruthy()
  view.rerender(content(false))
  expect(view.queryByRole('button', { name: 'Hours' })).toBeNull()
  view.rerender(content(true))
  expect(view.getByRole('button', { name: 'Hours' })).toBeTruthy()
})

test('a button in a portaled panel is independent of its trigger button', async () => {
  const { Portal } = await import('@thestralui/portal')
  const { Button } = await import('thestralui')
  const view = render(
    <ThestralUIProvider config={config}>
      <Button aria-label="Trigger">
        <Portal open>
          <Button aria-label="Confirm">Confirm</Button>
        </Portal>
      </Button>
    </ThestralUIProvider>
  )
  expect(view.getByRole('button', { name: 'Confirm' })).toBeTruthy()
})

test('removing the latest same-name host restores the previous destination', () => {
  const scene = (second: boolean) => (
    <ThestralUIProvider config={config}>
      <div data-testid="first">
        <PortalHost name="detail" />
      </div>
      {second && (
        <div data-testid="second">
          <PortalHost name="detail" />
        </div>
      )}
      <PortalItem hostName="detail">Hours</PortalItem>
    </ThestralUIProvider>
  )
  const view = render(scene(false))
  expect(view.getByTestId('first').textContent).toBe('Hours')
  view.rerender(scene(true))
  expect(view.getByTestId('second').textContent).toBe('Hours')
  view.rerender(scene(false))
  expect(view.getByTestId('first').textContent).toBe('Hours')
})
test('a body portal replays the local RTL direction on its host', async () => {
  const { DirectionProvider } = await import('@thestralui/use-direction')
  const { Portal } = await import('@thestralui/portal')
  const view = render(
    <ThestralUIProvider config={config}>
      <DirectionProvider dir="rtl">
        <Portal open>
          <span>Nested</span>
        </Portal>
      </DirectionProvider>
    </ThestralUIProvider>
  )
  const target = view.getByText('Nested').closest('span[style*="fixed"]')
  expect((target as HTMLElement).style.direction).toBe('rtl')
})
