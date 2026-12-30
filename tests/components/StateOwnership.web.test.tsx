import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { useControllableState } from 'thestralui/hooks'
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { checkbox, families, tree, type Family } from './stateOwnershipCases'

const htmlCheckbox: Family = {
  ...checkbox,
  name: 'Checkbox HTML input',
  content: (props) => <Checkbox native="web" {...props} />,
}

const target = () => screen.getByTestId('two')
function read(family: Family) {
  if (family === htmlCheckbox)
    return (screen.getByRole('checkbox') as HTMLInputElement).checked
  if (family.name === 'Select')
    return (screen.getByTestId('select') as HTMLSelectElement).value
  if (family.name === 'Slider') return [Number(target().getAttribute(family.attribute))]
  if (typeof family.initial === 'boolean')
    return target().getAttribute(family.attribute) === 'true'
  const active = family.name === 'ToggleGroup' ? 'on' : 'true'
  return ['one', 'two']
    .filter((id) => screen.getByTestId(id).getAttribute(family.attribute) === active)
    .join(',')
}

function interact(family: Family) {
  if (family === htmlCheckbox) fireEvent.click(screen.getByRole('checkbox'))
  else if (family.name === 'Select')
    fireEvent.change(screen.getByTestId('select'), { target: { value: 'two' } })
  else if (family.name === 'Slider') fireEvent.keyDown(target(), { key: 'ArrowRight' })
  else fireEvent.click(target())
}

function checkOwnerVeto(family: Family) {
  const change = vi.fn()
  const owner = structuredClone(family.initial)
  if (Array.isArray(owner)) Object.freeze(owner)
  const props = { [family.prop]: owner, [family.onChange]: change }
  const view = render(tree(family, props))
  expect(read(family)).toEqual(family.initial)
  interact(family)
  expect(change.mock.calls.map(([value]) => value)).toEqual([family.next])
  expect(read(family), 'a vetoed request must keep the owner value').toEqual(
    family.initial
  )
  view.rerender(tree(family, { ...props, [family.prop]: family.next }))
  expect(read(family)).toEqual(family.next)
  expect(change).toHaveBeenCalledTimes(1)
}

beforeEach(() => {
  class ObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ObserverStub)
  vi.stubGlobal('IntersectionObserver', ObserverStub)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('preserves an edit when only the transition setting changes under most-recent-wins', () => {
  const { result, rerender } = renderHook(
    (transition) =>
      useControllableState({
        prop: 'original',
        defaultProp: '',
        strategy: 'most-recent-wins',
        transition,
      }),
    { initialProps: false }
  )
  act(() => result.current[1]('edited'))
  rerender(true)
  expect(result.current[0]).toBe('edited')
})

it('checks ownership when a strategy switches back to prop-wins', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  type Options = { strategy: 'prop-wins' | 'most-recent-wins'; prop?: string }
  const { rerender } = renderHook(
    (options: Options) => useControllableState({ ...options, defaultProp: '' }),
    { initialProps: { strategy: 'prop-wins' } as Options }
  )
  rerender({ strategy: 'most-recent-wins', prop: 'supplied' })
  expect(warn).not.toHaveBeenCalled()
  rerender({ strategy: 'prop-wins', prop: 'supplied' })
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('uncontrolled to controlled'))
})

describe.each([...families, htmlCheckbox])('$name state ownership', (family) => {
  it('reports a request once and waits for its owner to accept it', () => {
    checkOwnerVeto(family)
  })

  it('takes its default only on mount and commits an uncontrolled request', () => {
    const change = vi.fn()
    const props = { [family.defaultProp]: family.initial, [family.onChange]: change }
    const view = render(tree(family, props))
    expect(read(family)).toEqual(family.initial)
    view.rerender(tree(family, { ...props, [family.defaultProp]: family.next }))
    expect(read(family)).toEqual(family.initial)
    interact(family)
    expect(change.mock.calls.map(([value]) => value)).toEqual([family.next])
    expect(read(family)).toEqual(family.next)
  })

  it('warns once for each change of ownership', () => {
    const warning = vi.spyOn(console, 'warn')
    const uncontrolled = tree(family, { [family.defaultProp]: family.initial })
    const controlled = tree(family, { [family.prop]: family.initial })
    const view = render(uncontrolled)
    view.rerender(controlled)
    view.rerender(tree(family, { [family.prop]: family.next }))
    view.rerender(uncontrolled)
    const ownershipWarnings = warning.mock.calls
      .flat()
      .filter(
        (message) => typeof message === 'string' && message.includes('controlled to ')
      )
    expect(ownershipWarnings).toEqual([
      expect.stringContaining('uncontrolled to controlled'),
      expect.stringContaining('controlled to uncontrolled'),
    ])
  })
})

it('commits the uncontrolled Switch state with the click', () => {
  const family = families.find((entry) => entry.name === 'Switch')!
  const control = render(tree(family, {})).getByRole('switch')
  expect(control.getAttribute('aria-checked')).toBe('false')
  act(() => {
    // Check the discrete event commit before act drains any deferred transitions.
    flushSync(() => control.click())
    expect(control.getAttribute('aria-checked')).toBe('true')
  })
})

it('keeps the active Popover trigger expanded when its owner vetoes closing', () => {
  const change = vi.fn()
  const family = families.find((entry) => entry.name === 'Popover')!
  const view = render(tree(family, { open: true, onOpenChange: change }))
  const trigger = view.getByTestId('two')
  fireEvent.mouseEnter(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(trigger)
  expect(change.mock.calls.map(([value]) => value)).toEqual([false])
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
})

it('T-58 self-test rejects a component that commits a vetoed request', () => {
  const broken: Family = {
    ...checkbox,
    content: (props) => (
      <Checkbox
        data-testid="two"
        defaultChecked={props.checked as boolean}
        onCheckedChange={
          props.onCheckedChange as React.ComponentProps<
            typeof Checkbox
          >['onCheckedChange']
        }
      />
    ),
  }
  expect(() => checkOwnerVeto(broken)).toThrow(
    'a vetoed request must keep the owner value'
  )
})

it('a most-recent-wins owner shows a new prop in the same commit', () => {
  function Owner({ value }: { value: string }) {
    const [current] = useControllableState({
      prop: value,
      defaultProp: value,
      strategy: 'most-recent-wins',
    })
    return <span>{current}</span>
  }
  const host = document.createElement('div')
  const root = createRoot(host)
  const actEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT
  // outside act, so React schedules effects itself, as in a browser
  ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = false
  try {
    flushSync(() => root.render(<Owner value="first" />))
    // an update from a layout effect renders before flushSync returns (before paint);
    // one from a passive effect is scheduled for later, after the stale frame paints
    flushSync(() => root.render(<Owner value="second" />))
    expect(host.textContent).toBe('second')
  } finally {
    root.unmount()
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = actEnvironment
  }
})
