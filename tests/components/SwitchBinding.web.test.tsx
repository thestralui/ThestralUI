import { cleanup, render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { useSwitch } from '@thestralui/ui/components/forms/switch/switch.headless'
import type { ViewInstance } from '@thestralui/ui/styling/types/native/index'
import { useImperativeHandle, useState } from 'react'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
const wrap = (children: React.ReactNode) => (
  <ThestralUIProvider config={config}>{children}</ThestralUIProvider>
)
afterEach(cleanup)

test('the web switch retains its owner role, roving tabindex and label props', () => {
  const page = render(wrap(<Switch tabIndex={-1} role="checkbox" labeledBy="caption" />))
  const host = page.container.querySelector('button')!
  expect(host.getAttribute('role')).toBe('checkbox')
  expect(host.tabIndex).toBe(-1)
  expect(host.getAttribute('aria-labelledby')).toBe('caption')
  expect(host.hasAttribute('labeledby')).toBe(false)
  page.rerender(wrap(<Switch accessibilityLabelledBy="name" />))
  expect(host.getAttribute('aria-labelledby')).toBe('name')
})

test.each([{ 'aria-disabled': true }, { accessibilityState: { disabled: true } }])(
  'a switch disabled through %o cannot submit or block validation',
  (inactive) => {
    const page = render(
      wrap(
        <form>
          <Switch name="alerts" defaultChecked {...inactive} />
          <Switch name="terms" required {...inactive} />
        </form>
      )
    )
    const form = page.container.querySelector('form')!
    expect([...new FormData(form)]).toEqual([])
    expect(form.checkValidity()).toBe(true)
  }
)

test('a measurement-only switch ref is not a DOM button', () => {
  function Handle() {
    const { switchRef } = useSwitch({}, useState(false), null)
    useImperativeHandle(switchRef, () => {
      const handle: Partial<ViewInstance> = { measure() {} }
      return handle as ViewInstance
    }, [])
    return <span>Mounted</span>
  }
  expect(render(wrap(<Handle />)).getByText('Mounted')).toBeTruthy()
})
