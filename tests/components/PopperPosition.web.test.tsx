import { cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react'
import { createAnimations } from 'thestralui/animations/css'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  FloatingOverrideContext,
  PopupTriggerMap,
  useHover,
  type Middleware,
} from '../../packages/thestralui/src/setup/positioning/index'
import {
  Popper,
  PopperAnchor,
  PopperContent,
  PopperProviderFast,
  PopperProviderSlow,
  usePopperContext,
} from 'thestralui/unstyled'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI({
  ...getDefaultThestralUIConfig('web'),
  animations: createAnimations({ move: 'transform 140ms linear' }),
})
afterEach(cleanup)

function iframeDocument() {
  const frame = render(<iframe title="embedded" />)
  return frame.container.querySelector('iframe')!.contentDocument!
}

test('iframe trigger movement can open on each visit', () => {
  const owner = iframeDocument()
  const trigger = owner.createElement('span')
  owner.body.appendChild(trigger)
  const onOpenChange = vi.fn()
  renderHook(() =>
    useHover({
      open: false,
      elements: { domReference: trigger, floating: null },
      dataRef: { current: {} },
      onOpenChange,
    } as never)
  )
  fireEvent.mouseMove(trigger)
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything(), 'hover')
  fireEvent.mouseLeave(trigger, { relatedTarget: owner.body })
  onOpenChange.mockClear()
  fireEvent.mouseMove(trigger)
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything(), 'hover')
})

test('a scoped anchor registers and follows focus in its own iframe', () => {
  const owner = iframeDocument()
  const elements = new PopupTriggerMap()
  const refs = { reference: { current: null }, setReference: vi.fn() }
  const container = owner.body.appendChild(owner.createElement('div'))
  const view = render(
    <ThestralUIProvider config={config}>
      <PopperProviderSlow
        scope="iframe"
        refs={refs as never}
        update={() => {}}
        triggerElements={elements}
      >
        <PopperAnchor scope="iframe" asChild>
          <button type="button">Open</button>
        </PopperAnchor>
      </PopperProviderSlow>
    </ThestralUIProvider>,
    { container }
  )
  const trigger = view.getByRole('button')
  expect(elements.hasElement(trigger)).toBe(true)
  refs.setReference.mockClear()
  fireEvent.focus(trigger)
  expect(refs.setReference).toHaveBeenCalledWith(trigger)
})

test('scoped hover registration follows replacement anchor nodes', () => {
  const elements = new PopupTriggerMap()
  const reference = { current: null as Element | null }
  const refs = {
    reference,
    setReference: (element: Element | null) => {
      reference.current = element
    },
  }
  const scene = (key: string) => (
    <ThestralUIProvider config={config}>
      <PopperProviderSlow
        scope="switch"
        refs={refs as never}
        update={() => {}}
        triggerElements={elements}
      >
        <PopperAnchor scope="switch" asChild>
          <button type="button" key={key}>
            switch
          </button>
        </PopperAnchor>
      </PopperProviderSlow>
    </ThestralUIProvider>
  )
  const view = render(scene('a'))
  const old = view.getByRole('button')
  expect(elements.hasElement(old)).toBe(true)
  view.rerender(scene('b'))
  const live = view.getByRole('button')
  expect(live).not.toBe(old)
  expect(elements.hasElement(old)).toBe(false)
  expect(elements.hasElement(live)).toBe(true)
  view.unmount()
  expect(elements.hasElement(live)).toBe(false)
})

test('a successfully measured origin enables popper position transitions', () => {
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  const view = render(
    <ThestralUIProvider config={config}>
      <PopperProviderFast open refs={refs as never} isPositioned x={0} y={0}>
        <PopperContent animatePosition transition="move" data-testid="body" />
      </PopperProviderFast>
    </ThestralUIProvider>
  )
  const wrapper = view.getByTestId('body').parentElement!
  expect(wrapper.style.transition).toContain('140ms')
  expect(getComputedStyle(wrapper).opacity).not.toBe('0')
})

test('a scoped popper selects its first host, follows SVG focus and releases the detached anchor', async () => {
  const reference = { current: null as Element | null }
  const refs = {
    reference,
    setReference: (element: Element | null) => {
      reference.current = element
    },
  }
  const scene = (show: boolean) => (
    <ThestralUIProvider config={config}>
      <PopperProviderSlow scope="many" refs={refs as never} update={() => {}}>
        <PopperAnchor scope="many" asChild>
          <button type="button">first</button>
        </PopperAnchor>
        {show && (
          <PopperAnchor scope="many" asChild>
            <svg data-testid="vector" tabIndex={0} />
          </PopperAnchor>
        )}
      </PopperProviderSlow>
    </ThestralUIProvider>
  )
  const view = render(scene(true))
  expect(reference.current).toBe(view.getByRole('button'))
  const svg = view.getByTestId('vector')
  fireEvent.focus(svg)
  expect(reference.current).toBe(svg)
  view.rerender(scene(false))
  await waitFor(() => expect(reference.current).toBeNull())
})

test('keyboard focus can position a scoped SVG independently of initial placement', () => {
  const refs = {
    reference: { current: document.createElement('button') },
    setReference: vi.fn(),
  }
  const view = render(
    <ThestralUIProvider config={config}>
      <PopperProviderSlow scope="vector" refs={refs as never} update={() => {}}>
        <PopperAnchor scope="vector" asChild>
          <svg data-testid="focusable" tabIndex={0} />
        </PopperAnchor>
      </PopperProviderSlow>
    </ThestralUIProvider>
  )
  const svg = view.getByTestId('focusable')
  expect(refs.setReference).not.toHaveBeenCalled()
  fireEvent.focus(svg)
  expect(refs.setReference).toHaveBeenCalledWith(svg)
})

test('scoped mouse handlers run even without pointer or interaction handlers', () => {
  const enter = vi.fn()
  const leave = vi.fn()
  const view = render(
    <ThestralUIProvider config={config}>
      <PopperProviderSlow
        scope="mouse"
        refs={{ setReference: vi.fn() } as never}
        update={() => {}}
      >
        <PopperAnchor
          scope="mouse"
          data-testid="mouse"
          onMouseEnter={enter}
          onMouseLeave={leave}
        />
      </PopperProviderSlow>
    </ThestralUIProvider>
  )
  const anchor = view.getByTestId('mouse')
  fireEvent.mouseEnter(anchor)
  fireEvent.mouseLeave(anchor)
  expect([enter.mock.calls.length, leave.mock.calls.length]).toEqual([1, 1])
})

test.each([true, false])(
  'a mouse hover calls each pointer and mouse handler once (interaction props %s)',
  (withInteractions) => {
    const onPointerEnter = vi.fn()
    const onMouseEnter = vi.fn()
    const onMouseLeave = vi.fn()
    const view = render(
      <ThestralUIProvider config={config}>
        <PopperProviderSlow
          scope="once"
          refs={{ setReference: vi.fn() } as never}
          update={() => {}}
          getReferenceProps={withInteractions ? (props) => props : undefined}
        >
          <PopperAnchor
            scope="once"
            data-testid="anchor"
            onPointerEnter={onPointerEnter}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
          />
        </PopperProviderSlow>
      </ThestralUIProvider>
    )
    const anchor = view.getByTestId('anchor')
    fireEvent.pointerEnter(anchor)
    fireEvent.mouseEnter(anchor)
    fireEvent.mouseLeave(anchor)
    expect(onPointerEnter).toHaveBeenCalledOnce()
    expect(onMouseEnter).toHaveBeenCalledOnce()
    expect(onMouseLeave).toHaveBeenCalledOnce()
  }
)

test('clipped and missing web anchors hide content and release it when visible', () => {
  const reference = document.createElement('button')
  const refs = { floating: { current: null }, setFloating: vi.fn() }
  const scene = (hidden: boolean, attached = true) => (
    <ThestralUIProvider config={config}>
      <PopperProviderFast
        open
        refs={refs as never}
        isPositioned
        x={24}
        y={20}
        elements={{ reference: attached ? reference : null } as never}
        middlewareData={{ hide: { referenceHidden: hidden } }}
      >
        <PopperContent data-testid="floating" />
      </PopperProviderFast>
    </ThestralUIProvider>
  )
  const view = render(scene(false))
  const opacity = () =>
    getComputedStyle(view.getByTestId('floating').parentElement!).opacity
  expect(opacity()).not.toBe('0')
  view.rerender(scene(true))
  expect(opacity()).toBe('0')
  view.rerender(scene(false))
  expect(opacity()).not.toBe('0')
  view.rerender(scene(false, false))
  expect(opacity()).toBe('0')
})

test('turning resize off removes size middleware constraints, including late writes', () => {
  let middleware!: Middleware[]
  const owner = iframeDocument()
  const holder = owner.createElement('div')
  const frame = owner.createElement('div')
  frame.style.maxWidth = '350px'
  holder.appendChild(frame)
  const refs = { floating: { current: holder } }
  const floating = {
    refs,
    middlewareData: {},
    getFloatingProps: (props: unknown) => props,
  }
  const scene = (resize: boolean) => (
    <ThestralUIProvider config={config}>
      <FloatingOverrideContext.Provider
        value={(props) => {
          middleware = props?.middleware as Middleware[]
          return floating as never
        }}
      >
        <Popper open resize={resize} />
      </FloatingOverrideContext.Provider>
    </ThestralUIProvider>
  )
  const view = render(scene(true))
  const size = middleware.find((item) => item.name === 'size')!
  const apply = size.options[0].apply
  const measure = () =>
    apply({ availableHeight: 100, availableWidth: 200, elements: { floating: holder } })
  measure()
  expect(frame.style.maxHeight).toBe('100px')
  view.rerender(scene(false))
  measure()
  expect(frame.style.maxWidth).toBe('350px')
  expect(frame.style.maxHeight).toBe('')
  expect(middleware.some((item) => item.name === 'hide')).toBe(true)
})

test('a mounted resize boundary can be reused without serializing the DOM', () => {
  const boundary = render(<div />).container.firstElementChild!
  const scene = () => (
    <ThestralUIProvider config={config}>
      <Popper resize={{ boundary }}>
        <PopperAnchor>Trigger</PopperAnchor>
        <PopperContent>Panel</PopperContent>
      </Popper>
    </ThestralUIProvider>
  )
  const view = render(scene())
  view.rerender(scene())
  expect(view.getByText('Panel')).toBeTruthy()
})

test('positioned content is open for measurement by default', () => {
  function Probe() {
    return <output>{String(usePopperContext().open)}</output>
  }
  const view = render(
    <ThestralUIProvider config={config}>
      <Popper>
        <PopperContent>
          <Probe />
        </PopperContent>
      </Popper>
    </ThestralUIProvider>
  )
  expect(view.getByRole('status', { hidden: true }).textContent).toBe('true')
})
