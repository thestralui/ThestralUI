import { act, fireEvent } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import Screen from '../../../tests/consumers/web/shared/Screen'

test('the packed consumer enables its counter after hydration', async () => {
  const host = document.createElement('div')
  host.innerHTML = renderToString(<Screen />)
  const increment = host.querySelector('button')!
  expect(increment.disabled).toBe(true)
  let root!: Root
  await act(async () => {
    root = hydrateRoot(host, <Screen />)
  })
  try {
    expect(increment.disabled).toBe(false)
    fireEvent.click(increment)
    expect(host.querySelector('[data-testid="packed-screen"]')?.textContent).toBe(
      'Packed 1'
    )
  } finally {
    act(() => root.unmount())
  }
})
