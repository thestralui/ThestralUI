import { act, render } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

vi.mock('@thestralui/ui/runtime/environment', async (load) => ({
  ...(await load<typeof import('@thestralui/ui/runtime/environment')>()),
  isTouchable: true,
  platformMatches: (name: string) => ['tv', 'tvos'].includes(name),
}))

import {
  Adapt,
  AdaptParent,
  type AdaptPlatform,
} from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI } from 'thestralui/styling'

createThestralUI(getDefaultThestralUIConfig())
function Device({ platform }: { platform: AdaptPlatform }) {
  return (
    <AdaptParent scope="device">
      <Adapt platform={platform}>
        <span>Active</span>
      </Adapt>
    </AdaptParent>
  )
}

test('Adapt matches TV families and devices through the platform matcher', () => {
  const page = render(<Device platform="tv" />)
  expect(page.container.textContent).toBe('Active')
  page.rerender(<Device platform="tvos" />)
  expect(page.container.textContent).toBe('Active')
  page.rerender(<Device platform="androidtv" />)
  expect(page.container.textContent).toBe('')
  page.unmount()
})

test('touch adaptation waits until hydration finishes on a touch browser', async () => {
  const container = document.createElement('div')
  const scene = <Device platform="touch" />
  container.innerHTML = renderToString(scene)
  expect(container.textContent).toBe('')
  const onRecoverableError = vi.fn()
  let root!: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(container, scene, { onRecoverableError })
  })
  expect(onRecoverableError).not.toHaveBeenCalled()
  expect(container.textContent).toBe('Active')
  await act(async () => root.unmount())
})
