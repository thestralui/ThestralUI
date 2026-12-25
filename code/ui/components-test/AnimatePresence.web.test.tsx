import { fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { AnimatePresence } from '../animate-presence/src/AnimatePresence'
import { LayoutGroupContext } from '../animate-presence/src/LayoutGroupContext'

test('passThrough can be toggled while the visible child changes', () => {
  const onExitComplete = vi.fn()
  const children = (key: string, passThrough: boolean) => (
    <AnimatePresence passThrough={passThrough} onExitComplete={onExitComplete}>
      <span key={key}>{key}</span>
    </AnimatePresence>
  )
  const view = render(children('first', false))
  view.rerender(children('second', true))
  expect(view.container.textContent).toBe('second')
  view.rerender(children('third', false))
  expect(view.container.textContent).toBe('third')
  expect(onExitComplete).not.toHaveBeenCalled()
})

test('an updated layout group receives the next completed exit', () => {
  const forceRender = vi.fn()
  const group = (update: VoidFunction | undefined, visible: boolean) => (
    <LayoutGroupContext.Provider value={{ forceRender: update }}>
      <AnimatePresence>{visible && <span key="item">item</span>}</AnimatePresence>
    </LayoutGroupContext.Provider>
  )
  const view = render(group(undefined, true))
  view.rerender(group(forceRender, true))
  view.rerender(group(forceRender, false))
  expect(forceRender).toHaveBeenCalledOnce()
  expect(view.container.textContent).toBe('')
})

import { act } from '@testing-library/react'
import { Animate } from '@thestralui/animate'
import { usePresence } from '@thestralui/use-presence'
import { useState } from 'react'

function participants() {
  const finish = new Map<string, () => void>()
  const custom = new Map<string, unknown>()
  function Participant({ name, enabled = true }: { name: string; enabled?: boolean }) {
    const [present, remove, context] = usePresence({ shouldRegisterPresence: enabled })
    if (present) finish.delete(name)
    else finish.set(name, remove)
    custom.set(name, context?.custom)
    return <input aria-label={name} />
  }
  return { Participant, finish, custom }
}

test('wait keeps unchanged siblings and re-entry releases previously completed exits', () => {
  const { Participant, finish } = participants()
  const complete = vi.fn()
  const group = (...keys: string[]) => (
    <AnimatePresence mode="wait" onExitComplete={complete}>
      {keys.map((key) => (
        <Participant key={key} name={key} />
      ))}
    </AnimatePresence>
  )
  const view = render(group('stable', 'a', 'b'))
  const stable = view.getByLabelText('stable')
  view.rerender(group('stable', 'c'))
  expect(view.queryByLabelText('stable')).toBe(stable)
  expect(view.queryByLabelText('c')).toBeNull()
  act(() => finish.get('a')!())
  view.rerender(group('stable', 'b', 'c'))
  expect(view.queryByLabelText('a')).toBeNull()
  expect(view.queryByLabelText('c')).toBeTruthy()
  expect(complete).toHaveBeenCalledOnce()
})

test('each participant completes independently and losing the last one releases the exit', () => {
  const { Participant, finish } = participants()
  function Panel() {
    const [hidden, setHidden] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setHidden(true)}>
          Hide
        </button>
        <Participant name="first" />
        {!hidden && <Participant name="second" />}
      </>
    )
  }
  const view = render(
    <AnimatePresence>
      <Panel />
    </AnimatePresence>
  )
  view.rerender(<AnimatePresence />)
  act(() => finish.get('first')!())
  expect(view.queryByLabelText('second')).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Hide' }))
  expect(view.container.textContent).toEqual('')
  expect(view.container.childElementCount).toBe(0)
})

test('opting out of presence unregisters a mounted participant', () => {
  const { Participant } = participants()
  const view = render(
    <AnimatePresence>
      <Participant name="item" />
    </AnimatePresence>
  )
  view.rerender(
    <AnimatePresence>
      <Participant name="item" enabled={false} />
    </AnimatePresence>
  )
  view.rerender(<AnimatePresence />)
  expect(view.container.childElementCount).toBe(0)
})

test('missing exit custom stays frozen and completed keys do not rejoin future batches', () => {
  const { Participant, finish, custom } = participants()
  const complete = vi.fn()
  const group = (key?: string, data?: object) => (
    <AnimatePresence custom={data} onExitComplete={complete}>
      {key && <Participant name={key} key={key} />}
    </AnimatePresence>
  )
  const view = render(group('a'))
  view.rerender(group())
  view.rerender(group(undefined, { side: 'next' }))
  expect(custom.get('a')).toBeUndefined()
  const stale = finish.get('a')!
  act(stale)
  act(stale)
  expect(complete).toHaveBeenCalledOnce()
  view.rerender(group('a'))
  view.rerender(group(undefined, { side: 'previous' }))
  expect(custom.get('a')).toEqual({ side: 'previous' })
  act(() => finish.get('a')!())
  expect(complete).toHaveBeenCalledTimes(2)
})

test('Animate preserves edits across passThrough, lazy and retained updates', () => {
  const complete = vi.fn()
  const show = (
    passThrough: boolean,
    lazyMount: boolean,
    keepChildrenMounted: boolean
  ) => (
    <Animate
      type="presence"
      present
      passThrough={passThrough}
      lazyMount={lazyMount}
      keepChildrenMounted={keepChildrenMounted}
      onExitComplete={complete}
    >
      <input />
    </Animate>
  )
  const view = render(show(true, true, false))
  const editor = view.container.querySelector('input')!
  editor.value = 'draft'
  for (const next of [
    show(false, true, false),
    show(false, false, true),
    show(false, false, false),
    show(false, true, false),
  ]) {
    view.rerender(next)
    expect(view.container.querySelector('input')).toBe(editor)
  }
  expect(complete).not.toHaveBeenCalled()
})

test('retained Animate defers its first lazy mount and waits for keyed exits', () => {
  const { Participant, finish } = participants()
  const show = (present: boolean, key: string) => (
    <Animate
      type="presence"
      present={present}
      lazyMount
      keepChildrenMounted
      mode="wait"
      presenceAffectsLayout
    >
      <Participant key={key} name={key} />
    </Animate>
  )
  const view = render(show(false, 'one'))
  expect(view.container.childElementCount).toBe(0)
  view.rerender(show(true, 'one'))
  view.rerender(show(true, 'two'))
  expect(view.queryByLabelText('two')).toBeNull()
  act(() => finish.get('one')!())
  expect(view.queryByLabelText('two')).toBeTruthy()
  view.rerender(show(false, 'two'))
  act(() => finish.get('two')!())
  expect(view.queryByLabelText('two')).toBeTruthy()
})
