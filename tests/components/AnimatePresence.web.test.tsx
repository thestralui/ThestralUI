import { fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { AnimatePresence } from '@thestralui/ui/behaviors/presence/AnimatePresence'
import { LayoutGroupContext } from '@thestralui/ui/behaviors/presence/LayoutGroupContext'
import { PresenceChild } from '@thestralui/ui/behaviors/presence/PresenceChild'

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
import { Animate } from 'thestralui/unstyled'
import { usePresence } from 'thestralui/hooks'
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

test('unkeyed siblings and literal text keep their positions across updates', () => {
  const row = (value: string) => (
    <AnimatePresence>
      <span>Count</span>: <span>{value}</span> items
    </AnimatePresence>
  )
  const view = render(row('2'))
  expect(view.container.textContent).toBe('Count: 2 items')
  view.rerender(row('3'))
  expect(view.container.textContent).toBe('Count: 3 items')
})

test('an exit pending without layout changes calls the latest completion handler', () => {
  const { Participant, finish } = participants()
  const first = vi.fn()
  const next = vi.fn()
  const scene = (visible: boolean, complete: () => void) => (
    <AnimatePresence presenceAffectsLayout={false} onExitComplete={complete}>
      {visible && <Participant key="a" name="a" />}
    </AnimatePresence>
  )
  const view = render(scene(true, first))
  view.rerender(scene(false, first))
  view.rerender(scene(false, next))
  act(() => finish.get('a')!())
  expect(first).not.toHaveBeenCalled()
  expect(next).toHaveBeenCalledOnce()
})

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

test('completed exits release their key and frozen payload while the parent stays mounted', () => {
  const { Participant, finish } = participants()
  const key = 'retired-item'
  const payload = { side: 'past' }
  const view = render(
    <AnimatePresence>
      <Participant key={key} name="editor" />
    </AnimatePresence>
  )
  // Observe the actual maps holding this exit. Reusing the key can mask a
  // leak because re-entry also deletes old records.
  const write = vi.spyOn(Map.prototype, 'set')
  const records = new Set<Map<unknown, unknown>>()
  try {
    view.rerender(<AnimatePresence custom={payload} />)
    write.mock.calls.forEach(([item, value], index) => {
      if (
        item === key &&
        (value === false || value === payload || value?.custom === payload)
      ) {
        const record = write.mock.contexts[index]
        if (record instanceof Map) records.add(record)
      }
    })
  } finally {
    write.mockRestore()
  }
  expect(records.size).toBeGreaterThan(0)
  for (const record of records) expect(record.has(key)).toBe(true)
  act(() => finish.get('editor')!())
  expect(view.queryByLabelText('editor')).toBeNull()
  for (const record of records) expect(record.has(key)).toBe(false)
})

test('enabling and disabling retention alone keeps the mounted editor', () => {
  const scene = (keepChildrenMounted: boolean) => (
    <Animate type="presence" present keepChildrenMounted={keepChildrenMounted}>
      <input />
    </Animate>
  )
  const view = render(scene(false))
  const editor = view.getByRole('textbox')
  view.rerender(scene(true))
  expect(view.getByRole('textbox')).toBe(editor)
  view.rerender(scene(false))
  expect(view.getByRole('textbox')).toBe(editor)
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

test('enabling lazy mount after a non-lazy open cannot trigger an exit', () => {
  const complete = vi.fn()
  const show = (present: boolean, lazyMount: boolean) => (
    <Animate
      type="presence"
      present={present}
      lazyMount={lazyMount}
      onExitComplete={complete}
    >
      <input />
    </Animate>
  )
  const view = render(show(false, false))
  view.rerender(show(true, false))
  const editor = view.getByRole('textbox')
  view.rerender(show(true, true))
  expect(view.getByRole('textbox')).toBe(editor)
  expect(complete).not.toHaveBeenCalled()
})

test('a superseded exit cannot complete a later exit of the same mounted child', () => {
  const { Participant, finish } = participants()
  const complete = vi.fn()
  const scene = (show: boolean) => (
    <AnimatePresence onExitComplete={complete}>
      {show && <Participant name="current" key="current" />}
    </AnimatePresence>
  )
  const view = render(scene(true))
  view.rerender(scene(false))
  const cancelled = finish.get('current')!
  view.rerender(scene(true))
  view.rerender(scene(false))
  act(cancelled)
  expect(complete).not.toHaveBeenCalled()
  expect(view.queryByLabelText('current')).toBeTruthy()
  act(() => finish.get('current')!())
  expect(complete).toHaveBeenCalledOnce()
  expect(view.queryByLabelText('current')).toBeNull()
})

test('an exiting PresenceChild drops a removed completion callback', () => {
  const { Participant, finish } = participants()
  const complete = vi.fn()
  const scene = (isPresent: boolean, onExitComplete?: () => void) => (
    <PresenceChild isPresent={isPresent} onExitComplete={onExitComplete}>
      <Participant name="child" />
    </PresenceChild>
  )
  const view = render(scene(true, complete))
  view.rerender(scene(false, complete))
  view.rerender(scene(false))
  act(() => finish.get('child')!())
  expect(complete).not.toHaveBeenCalled()
})

test.each([true, false])(
  'retained Animate respects presenceAffectsLayout=%s',
  (presenceAffectsLayout) => {
    const observe = vi.fn()
    function Reader() {
      const [, , context] = usePresence()
      observe(context)
      return null
    }
    const scene = () => (
      <Animate
        type="presence"
        present
        keepChildrenMounted
        presenceAffectsLayout={presenceAffectsLayout}
      >
        <Reader />
      </Animate>
    )
    const view = render(scene())
    const first = observe.mock.lastCall![0]
    view.rerender(scene())
    expect(observe.mock.lastCall![0] !== first).toBe(presenceAffectsLayout)
  }
)

test('an initially closed retained child only completes after a real exit', () => {
  const complete = vi.fn()
  const scene = (present: boolean) => (
    <Animate
      type="presence"
      keepChildrenMounted
      present={present}
      onExitComplete={complete}
    >
      <span>retained</span>
    </Animate>
  )
  const view = render(scene(false))
  expect(complete).not.toHaveBeenCalled()
  view.rerender(scene(true))
  view.rerender(scene(false))
  expect(complete).toHaveBeenCalledOnce()
})
