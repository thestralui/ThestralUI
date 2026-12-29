import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  useRole,
  useDelayGroupContext,
} from '../../packages/thestralui/src/setup/positioning/index'
import {
  Tooltip,
  TooltipGroup,
  TooltipSimple,
} from '@thestralui/ui/components/overlays/tooltip/index'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function Current() {
  const { currentId } = useDelayGroupContext()
  return <output>{currentId ?? 'idle'}</output>
}

function group(id: string | null) {
  return (
    <ThestralUIProvider config={config}>
      <TooltipGroup delay={200}>
        <Current />
        {id && (
          <Tooltip groupId={id}>
            <Tooltip.Trigger asChild>
              <button type="button">First</button>
            </Tooltip.Trigger>
            <Tooltip.Content>Panel</Tooltip.Content>
          </Tooltip>
        )}
        <TooltipSimple label="Help">
          <button type="button">Second</button>
        </TooltipSimple>
      </TooltipGroup>
    </ThestralUIProvider>
  )
}

const hover = (host: HTMLElement) => {
  fireEvent.mouseEnter(host)
  fireEvent.mouseMove(host)
}
const tick = async (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

test('an open tooltip transfers group ownership when renamed and releases it on unmount', async () => {
  vi.useFakeTimers()
  const view = render(group('original'))
  hover(view.getByRole('button', { name: 'First' }))
  await tick(230)
  expect(view.getByRole('status').textContent).toBe('original')
  view.rerender(group('renamed'))
  expect(view.getByRole('status').textContent).toBe('renamed')
  expect(view.getByRole('tooltip').textContent).toBe('Panel')
  view.rerender(group(null))
  expect(view.getByRole('status').textContent).toBe('idle')
})

test('the last open tooltip releases its group ID on unmount', async () => {
  vi.useFakeTimers()
  const view = render(group('primary'))
  hover(view.getByRole('button', { name: 'First' }))
  await tick(230)
  expect(view.getByRole('status').textContent).toBe('primary')
  view.rerender(group(null))
  expect(view.getByRole('status').textContent).toBe('idle')
})

test('a simple tooltip on first entry uses the delay of its group', async () => {
  vi.useFakeTimers()
  const view = render(group(null))
  hover(view.getByRole('button'))
  await tick(70)
  expect(view.queryByRole('tooltip')).toBeNull()
  await tick(160)
  expect(view.getByRole('tooltip').textContent).toBe('Help')
})

test('a simple tooltip honors the group delay after the previous active member unmounts', async () => {
  vi.useFakeTimers()
  const view = render(group('original'))
  hover(view.getByRole('button', { name: 'First' }))
  await tick(230)
  view.rerender(group(null))
  hover(view.getByRole('button'))
  await tick(70)
  expect(view.queryByRole('tooltip')).toBeNull()
  await tick(160)
  expect(view.getByRole('tooltip').textContent).toBe('Help')
})

test('a named simple tooltip connects its trigger and content', async () => {
  vi.useFakeTimers()
  const view = render(
    <ThestralUIProvider config={config}>
      <TooltipSimple label="Save changes" scope="save" delay={10}>
        <button type="button">Save</button>
      </TooltipSimple>
    </ThestralUIProvider>
  )
  // Scoped triggers open on entry without waiting for another movement.
  fireEvent.mouseEnter(view.getByRole('button'))
  await tick(100)
  expect(view.getByRole('tooltip').textContent).toBe('Save changes')
})

test('a canceled delayed hover can reopen the same unscoped trigger', async () => {
  vi.useFakeTimers()
  const view = render(
    <ThestralUIProvider config={config}>
      <Tooltip delay={{ open: 100, close: 0 }}>
        <Tooltip.Trigger asChild>
          <button type="button">First</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Panel</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const trigger = view.getByRole('button')
  hover(trigger)
  await tick(30)
  fireEvent.mouseLeave(trigger, { relatedTarget: document.body })
  await tick(150)
  expect(view.queryByRole('tooltip')).toBeNull()
  hover(trigger)
  await tick(120)
  expect(view.getByRole('tooltip').textContent).toBe('Panel')
})

test.each(['tooltip', 'dialog'] as const)(
  'open %s relationships survive hydration',
  async (role) => {
    const observe = vi.fn()
    function Pair() {
      const { reference, floating } = useRole({ open: true, elements: {} } as never, {
        role,
      })
      observe(floating?.id)
      return (
        <>
          <button
            type="button"
            {...(reference as React.HTMLAttributes<HTMLButtonElement>)}
          />
          <div {...(floating as React.HTMLAttributes<HTMLDivElement>)} />
        </>
      )
    }
    const container = document.createElement('div')
    container.innerHTML = renderToString(<Pair />)
    const server = container.lastElementChild!.id
    let root!: ReturnType<typeof hydrateRoot>
    try {
      await act(async () => {
        root = hydrateRoot(container, <Pair />)
      })
      expect(observe).toHaveBeenLastCalledWith(server)
      expect(
        container.firstElementChild!.getAttribute(
          role === 'tooltip' ? 'aria-describedby' : 'aria-controls'
        )
      ).toBe(server)
    } finally {
      await act(async () => root?.unmount())
    }
  }
)

test('a scoped trigger ignores the compatibility mouse entry following a tap', async () => {
  vi.useFakeTimers()
  const changed = vi.fn()
  const view = render(
    <ThestralUIProvider config={config}>
      <Tooltip scope="routes" onOpenChange={changed} delay={0}>
        <Tooltip.Trigger asChild scope="routes">
          <button type="button">Route</button>
        </Tooltip.Trigger>
        <Tooltip.Content scope="routes">Show route details</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const button = view.getByRole('button')
  fireEvent.pointerOver(button, { pointerType: 'touch' })
  fireEvent.pointerDown(button, { pointerType: 'touch' })
  fireEvent.pointerUp(button, { pointerType: 'touch' })
  fireEvent.mouseOver(button)
  await tick(50)
  expect(changed).not.toHaveBeenCalled()
  fireEvent.mouseOut(button)
  fireEvent.pointerOver(button, { pointerType: 'mouse' })
  fireEvent.mouseOver(button)
  await tick(50)
  expect(changed).toHaveBeenCalledExactlyOnceWith(true)
})

test('only the active trigger describes itself with the shared tooltip', async () => {
  vi.useFakeTimers()
  const view = render(
    <ThestralUIProvider config={config}>
      <Tooltip delay={0} restMs={0}>
        <Tooltip.Trigger asChild>
          <button type="button">First</button>
        </Tooltip.Trigger>
        <Tooltip.Trigger asChild>
          <button type="button">Second</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Hint</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const [first, second] = view.getAllByRole('button')
  hover(second)
  await tick(80)
  const { id } = view.getByRole('tooltip')
  expect(id).toBeTruthy()
  expect(second.getAttribute('aria-describedby')).toBe(id)
  expect(first.getAttribute('aria-describedby')?.split(' ') ?? []).not.toContain(id)
})
