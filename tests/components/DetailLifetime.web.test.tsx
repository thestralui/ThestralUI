import * as renderList from '../../packages/integrations/rendering/legend-list/src/list'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  forceUpdateThemes,
  getThemeProviderChainSizes,
  Theme,
  ThestralUIProvider,
} from 'thestralui/styling'
import { FastList } from '@thestralui/private-ui/fast-list'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { Activity, Profiler } from 'react'
import {
  Button,
  Glass,
  Input,
  ListItem,
  Portal,
  ScrollView,
  Sheet,
  SizableText,
  XStack,
  YStack,
} from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const readSnapshot = vi.hoisted(() => vi.fn())
vi.mock('../../packages/ui/dist/esm/styling/theme/useThemeState.mjs', async (load) => {
  const original =
    await load<typeof import('../../packages/ui/types/styling/theme/useThemeState')>()
  return {
    ...original,
    useThemeState(...args: Parameters<typeof original.useThemeState>) {
      readSnapshot()
      return original.useThemeState(...args)
    },
  }
})

const resources = vi.hoisted(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'Date',
      'performance',
    ],
  })
  function observeTargets() {
    const live = new Map<Observer, Set<Element>>()
    class Observer {
      constructor(readonly notify: ResizeObserverCallback) {}
      observe(node: Element) {
        if (!live.has(this)) live.set(this, new Set())
        live.get(this)!.add(node)
      }
      unobserve(node: Element) {
        const targets = live.get(this)
        targets?.delete(node)
        if (!targets?.size) this.disconnect()
      }
      disconnect() {
        live.delete(this)
      }
    }
    return { live, Observer }
  }
  const resize = observeTargets()
  const position = observeTargets()
  vi.stubGlobal('ResizeObserver', resize.Observer)
  vi.stubGlobal('IntersectionObserver', position.Observer)
  const attributes = new Map<MutationObserver, Set<Node>>()
  vi.stubGlobal(
    'MutationObserver',
    class extends MutationObserver {
      override observe(node: Node, options: MutationObserverInit) {
        super.observe(node, options)
        if (!attributes.has(this)) attributes.set(this, new Set())
        attributes.get(this)!.add(node)
      }
      override disconnect() {
        super.disconnect()
        attributes.delete(this)
      }
    }
  )
  return { resize: resize.live, position: position.live, attributes }
})

function watchListeners(target: EventTarget) {
  type Registration = {
    type: string
    listener: EventListenerOrEventListenerObject | null
    capture: boolean
  }
  const registrations: Registration[] = []
  const add = target.addEventListener.bind(target)
  const remove = target.removeEventListener.bind(target)
  const index = (type: string, listener: Registration['listener'], capture: boolean) =>
    registrations.findIndex(
      (item) =>
        item.type === type && item.listener === listener && item.capture === capture
    )
  vi.spyOn(target, 'addEventListener').mockImplementation((type, listener, options) => {
    const capture = typeof options === 'boolean' ? options : !!options?.capture
    if (index(type, listener, capture) === -1)
      registrations.push({ type, listener, capture })
    return add(type, listener, options)
  })
  vi.spyOn(target, 'removeEventListener').mockImplementation(
    (type, listener, options) => {
      const capture = typeof options === 'boolean' ? options : !!options?.capture
      const found = index(type, listener, capture)
      if (found !== -1) registrations.splice(found, 1)
      return remove(type, listener, options)
    }
  )
  return registrations
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('fifty detail visits and fifty retained reveals release browser resources and stay idle while hidden', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const palette = config.themes
  const readTheme = vi.fn(() => palette)
  Object.defineProperty(config, 'themes', { configurable: true, get: readTheme })
  const page = render(null)
  getComputedStyle(document.documentElement)
  const docEvents = watchListeners(document)
  const winEvents = watchListeners(window)
  const preference = Object.assign(new EventTarget(), { matches: false })
  const preferenceEvents = watchListeners(preference)
  const media = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    query.includes('reduced-transparency')
      ? (preference as unknown as MediaQueryList)
      : media(query)
  )
  const bounds = vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 220, 80))
  const listCommit = vi.fn()
  const onLayout = vi.fn()
  const onScroll = vi.fn()
  const detail = (
    <ThestralUIProvider config={config} defaultTheme="light" disableInjectCSS>
      <Theme name="dark">
        <ScrollView testID="details" onScroll={onScroll}>
          <Glass.Group>
            <Glass>
              <SizableText>Venue</SizableText>
            </Glass>
          </Glass.Group>
          <YStack onLayout={onLayout}>
            <XStack>
              <Button onPress={() => {}}>Reserve</Button>
              <Input aria-label="Search" />
            </XStack>
          </YStack>
          <ListItem title="Opening hours" />
          <Profiler id="rail" onRender={listCommit}>
            <FastList
              renderList={renderList}
              horizontal
              data={['Cafe', 'Hours']}
              accessibilityLabel="Sections"
              keyExtractor={(item) => item}
              renderItem={({ item }) => <SizableText>{item}</SizableText>}
            />
          </Profiler>
          <Portal>
            <SizableText>Details overlay</SizableText>
          </Portal>
          <Sheet open modal>
            <Sheet.Container>
              <SizableText>Booking</SizableText>
            </Sheet.Container>
          </Sheet>
        </ScrollView>
      </Theme>
    </ThestralUIProvider>
  )
  const route = (hidden: boolean) => (
    <Activity mode={hidden ? 'hidden' : 'visible'}>{detail}</Activity>
  )
  const snapshot = () => ({
    document: docEvents.map((item) => item.type),
    window: winEvents.map((item) => item.type),
    preferences: preferenceEvents.length,
    theme: getThemeProviderChainSizes(),
    observers: Object.fromEntries(
      Object.entries(resources).map(([key, instances]) => [
        key,
        [
          instances.size,
          [...instances.values()].reduce((n, targets) => n + targets.size, 0),
        ],
      ])
    ),
    scheduled: vi.getTimerCount(),
  })
  const baseline = snapshot()
  for (const retained of [false, true]) {
    if (retained) page.rerender(route(false))
    for (let cycle = 0; cycle < 50; cycle++) {
      if (!retained) page.rerender(route(false))
      await act(async () => vi.advanceTimersByTime(32))
      const cell = page.getByText('Cafe').closest<HTMLElement>('[dir]')!
      const list = page.getByLabelText('Sections')
      const extent = () => (list.firstElementChild as HTMLElement).style.height
      const measured = [...resources.resize].find(([, targets]) => targets.has(cell))
      expect(measured).toBeDefined()
      const entry: ResizeObserverEntry = {
        target: cell,
        contentRect: new DOMRect(0, 0, 220, 80),
        borderBoxSize: [],
        contentBoxSize: [],
        devicePixelContentBoxSize: [],
      }
      await act(async () => measured![0].notify([entry], {} as ResizeObserver))
      expect(extent()).toBe('80px')
      expect(preferenceEvents.length).toBeGreaterThan(0)
      expect(resources.resize.size).toBeGreaterThan(0)
      expect(resources.attributes.size).toBeGreaterThan(0)
      expect(resources.position.size).toBeGreaterThan(0)
      fireEvent.scroll(page.getByTestId('details'))
      expect(readTheme).toHaveBeenCalled()
      expect(readSnapshot).toHaveBeenCalled()
      page.rerender(retained ? route(true) : null)
      listCommit.mockClear()
      readSnapshot.mockClear()
      readTheme.mockClear()
      await act(async () => {})
      expect(snapshot()).toEqual(baseline)
      expect(readTheme).not.toHaveBeenCalled()
      expect(readSnapshot).not.toHaveBeenCalled()
      expect(listCommit).not.toHaveBeenCalled()
      bounds.mockClear()
      onLayout.mockClear()
      onScroll.mockClear()
      await act(async () => {
        measured![0].notify(
          [{ ...entry, contentRect: new DOMRect(0, 0, 220, 148) }],
          {} as ResizeObserver
        )
        forceUpdateThemes()
        window.dispatchEvent(new Event('resize'))
        preference.dispatchEvent(new Event('change'))
        vi.advanceTimersByTime(500)
      })
      expect(
        [readSnapshot, readTheme, bounds, onLayout, onScroll].map(
          (fn) => fn.mock.calls.length
        )
      ).toEqual([0, 0, 0, 0, 0])
      expect(snapshot()).toEqual(baseline)
      if (retained) {
        page.rerender(route(false))
        expect(page.getByLabelText('Sections')).toBe(list)
        expect(extent()).toBe('80px')
      }
    }
  }
  page.unmount()
  expect(snapshot()).toEqual(baseline)
}, 30000)
