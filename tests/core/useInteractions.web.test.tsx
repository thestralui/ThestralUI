import { act, render, renderHook } from '@testing-library/react'
import { useInteractions } from '../../packages/thestralui/src/setup/positioning/index'
import { Suspense, startTransition, useEffect } from 'react'
import { expect, test } from 'vitest'

test('discarding a suspended render keeps the committed prop getter', () => {
  const stable = { reference: { title: 'stable' } }
  const pending = { reference: { title: 'pending' } }
  const never = new Promise(() => {})
  const calls: string[] = []
  function Probe({ suspend, step }: { suspend: boolean; step: number }) {
    const { getReferenceProps } = useInteractions([suspend ? pending : stable])
    useEffect(() => {
      calls.push(getReferenceProps().title)
    }, [getReferenceProps])
    if (suspend) throw never
    return <span>{step}</span>
  }
  const view = (suspend: boolean, step: number) => (
    <Suspense fallback="loading">
      <Probe suspend={suspend} step={step} />
    </Suspense>
  )
  const { rerender, unmount, container } = render(view(false, 0))
  act(() => {
    startTransition(() => {
      rerender(view(true, 1))
    })
  })
  expect(container.textContent).toBe('0')
  rerender(view(false, 2))
  expect(container.textContent).toBe('2')
  expect(calls).toEqual(['stable'])
  unmount()
})

test('adding or removing an interaction updates the merged props', () => {
  const first = { reference: { title: 'first' } }
  const second = { reference: { title: 'second' } }
  const { result, rerender, unmount } = renderHook(
    (expanded: boolean) => useInteractions(expanded ? [first, second] : [first]),
    { initialProps: false }
  )
  expect(result.current.getReferenceProps().title).toBe('first')
  rerender(true)
  expect(result.current.getReferenceProps().title).toBe('second')
  rerender(false)
  expect(result.current.getReferenceProps().title).toBe('first')
  unmount()
})
