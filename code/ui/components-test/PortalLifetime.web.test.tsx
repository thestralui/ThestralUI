import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  allPortalHosts,
  portalListeners,
  PortalHost,
  PortalItem,
} from '@thestralui/portal'
import { cleanup, render } from '@testing-library/react'
import { Activity, useLayoutEffect } from 'react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(cleanup)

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
