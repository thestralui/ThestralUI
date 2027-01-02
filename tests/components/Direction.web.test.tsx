import { act, cleanup, render, waitFor } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { DirectionProvider, useDirection } from 'thestralui/hooks'
import { afterEach, expect, test, vi } from 'vitest'
import { wrap } from './controlFixture'

const initial = document.documentElement.getAttribute('dir')
afterEach(() => {
  cleanup()
  if (initial === null) document.documentElement.removeAttribute('dir')
  else document.documentElement.dir = initial
})

function ReadDirection({ dir }: { dir?: 'ltr' | 'rtl' }) {
  const direction = useDirection(dir)
  const inherited = useDirection(dir, null)
  return (
    <span data-reading="" dir={direction}>
      {direction + ':' + (inherited ?? 'auto')}
    </span>
  )
}

const scene = wrap(
  <>
    <ReadDirection />
    <DirectionProvider dir="rtl">
      <ReadDirection />
      <ReadDirection dir="ltr" />
    </DirectionProvider>
  </>
)
function directions(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll('[data-reading]'),
    (node) => node.textContent
  )
}

test('reads the page on first render and follows changes without an owner render', async () => {
  document.documentElement.dir = 'rtl'
  const view = render(scene)
  expect(directions(view.container)).toEqual(['rtl:auto', 'rtl:rtl', 'ltr:ltr'])
  document.documentElement.dir = 'ltr'
  await waitFor(() =>
    expect(directions(view.container)).toEqual(['ltr:auto', 'rtl:rtl', 'ltr:ltr'])
  )
  document.documentElement.dir = 'rtl'
  await waitFor(() => expect(directions(view.container)[0]).toBe('rtl:auto'))
  document.documentElement.removeAttribute('dir')
  await waitFor(() => expect(directions(view.container)[0]).toBe('ltr:auto'))
})

test('preserves server direction overrides and adopts the document when hydrating', async () => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(scene)
  expect(directions(container)).toEqual(['ltr:auto', 'rtl:rtl', 'ltr:ltr'])
  document.documentElement.dir = 'rtl'
  const onRecoverableError = vi.fn()
  let root!: ReturnType<typeof hydrateRoot>
  await act(async () => {
    root = hydrateRoot(container, scene, { onRecoverableError })
  })
  try {
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(directions(container)).toEqual(['rtl:auto', 'rtl:rtl', 'ltr:ltr'])
  } finally {
    await act(async () => root.unmount())
  }
})
