import * as renderList from '../../packages/integrations/rendering/legend-list/src/list'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { act, fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { FastList } from '@thestralui/private-ui/fast-list'
import {
  FastList as PackageList,
  type FastListProps,
} from '@thestralui/private-ui/fast-list'

const config = createThestralUI(getDefaultThestralUIConfig())
const rows = ['A', 'B', 'C']
const renderItem = ({ item }: { item: string }) => <button type="button">{item}</button>
const keyExtractor = (item: string) => item
const touch = (x: number, y: number) => ({ identifier: 1, clientX: x, clientY: y })

test('a downward pull from the start refreshes once and respects the controlled state', () => {
  const onRefresh = vi.fn()
  function list(refreshing = false, horizontal = false) {
    return (
      <ThestralUIProvider config={config} defaultTheme="dark">
        <FastList
          renderList={renderList}
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          accessibilityLabel="Results"
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
          snapToInterval={48}
          disableIntervalMomentum
          decelerationRate="fast"
          horizontal={horizontal}
          style={{ height: 96, width: 180 }}
          onRefresh={onRefresh}
          refreshing={refreshing}
        />
      </ThestralUIProvider>
    )
  }
  const view = render(list())
  const scroller = view.getByLabelText('Results')
  function pull(x: number, y: number) {
    fireEvent.touchStart(scroller, { touches: [touch(0, 0)] })
    fireEvent.touchEnd(scroller, { changedTouches: [touch(x, y)] })
  }
  expect(scroller.style.colorScheme).toBe('dark')
  expect(scroller.tabIndex).toBe(0)
  scroller.focus()
  expect(document.activeElement).toBe(scroller)
  for (const prop of [
    'keyboardShouldPersistTaps',
    'contentInsetAdjustmentBehavior',
    'snapToInterval',
    'disableIntervalMomentum',
    'decelerationRate',
  ]) {
    expect(scroller.hasAttribute(prop)).toBe(false)
  }
  pull(2, 95)
  expect(onRefresh).toHaveBeenCalledTimes(1)
  pull(70, 10)
  pull(0, 12)
  scroller.scrollTop = 30
  pull(0, 95)
  scroller.scrollTop = 0
  fireEvent.touchStart(scroller, { touches: [touch(0, 0)] })
  fireEvent.touchCancel(scroller)
  fireEvent.touchEnd(scroller, { changedTouches: [touch(0, 95)] })
  view.rerender(list(true))
  expect(scroller.getAttribute('aria-busy')).toBe('true')
  pull(0, 95)
  view.rerender(list(false, true))
  pull(0, 95)
  expect(onRefresh).toHaveBeenCalledTimes(1)
})

test('uses measured ticket edges for mandatory browser snap positions', async () => {
  const bounds = vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 358, 102))
  try {
    const view = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          snapToIndices={[0, 1, 2]}
          getFixedItemSize={() => 358}
          accessibilityLabel="Tickets"
        />
      </ThestralUIProvider>
    )
    const host = view.getByLabelText('Tickets')
    await view.findByRole('button', { name: 'B' })
    expect(host.style.scrollSnapType).toBe('x mandatory')
    expect(
      Array.from(
        host.querySelectorAll<HTMLElement>('[data-legend-list-snap-anchor]'),
        (anchor) => Number(anchor.dataset.legendListSnapAnchor)
      )
    ).toEqual([0, 358, 716])
  } finally {
    bounds.mockRestore()
  }
})

test('horizontal headers and footers keep their intrinsic width as the rail fills', () => {
  function list(horizontal: boolean) {
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal={horizontal}
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListHeaderComponent={<button type="button">Filter · Family friendly</button>}
          ListFooterComponent={<button type="button">Explore all places</button>}
        />
      </ThestralUIProvider>
    )
  }
  const view = render(list(true))
  function slot(label: string) {
    return view
      .getByRole('button', { name: label })
      .closest<HTMLElement>('.legend-list-content-container > *')!
  }
  for (const label of ['Filter · Family friendly', 'Explore all places']) {
    expect(slot(label).style.flexShrink).toBe('0')
  }
  view.rerender(list(false))
  for (const label of ['Filter · Family friendly', 'Explore all places']) {
    expect(slot(label).style.flexShrink).toBe('')
  }
  const existingRail = {
    renderList,
    horizontal: true,
    data: rows,
    renderItem,
    keyExtractor,
    ItemSeparatorComponent: null,
    ListHeaderComponent: <button type="button">Filter · Family friendly</button>,
    ListFooterComponent: <button type="button">Explore all places</button>,
  } satisfies FastListProps<string>
  view.rerender(
    <ThestralUIProvider config={config} defaultTheme="light">
      <PackageList {...existingRail} />
    </ThestralUIProvider>
  )
  for (const label of ['Filter · Family friendly', 'Explore all places']) {
    expect(slot(label).style.flexShrink).toBe('0')
  }
})

test.each(['rtl', 'ltr'] as const)(
  'the trailing separator follows a changed %s row count',
  async (dir) => {
    // Supply viewport dimensions to the real recycler in jsdom.
    const bounds = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 180, 60))
    const separator = ({ leadingItem }: { leadingItem: string }) => (
      <span role="separator" aria-label={leadingItem} />
    )
    function list(data: string[], direction = dir) {
      return (
        <ThestralUIProvider config={config} defaultTheme="light">
          <FastList
            renderList={renderList}
            horizontal
            role="tablist"
            accessibilityLabel="Sections"
            dir={direction}
            data={data}
            renderItem={({ item }) => (
              <button type="button" role="tab">
                {item}
              </button>
            )}
            keyExtractor={keyExtractor}
            getFixedItemSize={() => 60}
            ItemSeparatorComponent={separator}
          />
        </ThestralUIProvider>
      )
    }
    try {
      const view = render(list(rows))
      const tabs = view.getByRole('tablist', { name: 'Sections' })
      expect(tabs.tabIndex).toBe(0)
      expect(tabs.contains(await view.findByRole('tab', { name: 'C' }))).toBe(true)
      const separators = () =>
        view.getAllByRole('separator').map((el) => el.getAttribute('aria-label'))
      expect(separators()).toEqual(['A', 'B'])
      view.rerender(list([...rows, 'D']))
      await view.findByRole('tab', { name: 'D' })
      expect(separators()).toEqual(['A', 'B', 'C'])
      view.rerender(list(rows.slice(0, 2)))
      expect(separators()).toEqual(['A'])
      const otherDirection = dir === 'rtl' ? 'ltr' : 'rtl'
      view.rerender(list(rows, otherDirection))
      const row = await view.findByRole('tab', { name: 'A' })
      const cell = row.closest<HTMLElement>('[dir]')
      expect(cell?.getAttribute('dir')).toBe(otherDirection)
      expect(cell?.style.width).toBe('max-content')
      view.unmount()
    } finally {
      bounds.mockRestore()
    }
  }
)

test('remeasures wrapped, translated and scaled rows in the same horizontal scrollport', async () => {
  const listeners = new Map<Element, Set<ResizeObserverCallback>>()
  class Observer {
    constructor(private notify: ResizeObserverCallback) {}
    observe(el: Element) {
      if (!listeners.has(el)) listeners.set(el, new Set())
      listeners.get(el)!.add(this.notify)
    }
    unobserve(el: Element) {
      listeners.get(el)?.delete(this.notify)
    }
    disconnect() {
      for (const set of listeners.values()) set.delete(this.notify)
    }
  }
  vi.stubGlobal('ResizeObserver', Observer)
  const heights = new Map([
    ['A', 259],
    ['B', 60],
  ])
  const bounds = vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: Element) {
      const key = this.querySelector('button')?.dataset.key
      const cell = this.closest('[style*="position: absolute"]')
      return new DOMRect(0, 0, cell ? 72 : 180, cell && key ? heights.get(key) : 0)
    })
  function list(
    locale: string,
    scale: number,
    data = rows.slice(0, 2),
    height?: number,
    indicator?: boolean
  ) {
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          accessibilityLabel="Chips"
          style={{ height }}
          showsVerticalScrollIndicator={indicator}
          data={data}
          keyExtractor={keyExtractor}
          estimatedItemSize={72}
          ItemSeparatorComponent={null}
          renderItem={({ item }) => (
            <button
              type="button"
              data-key={item}
              lang={locale}
              style={{ fontSize: 16 * scale }}
            >
              {locale} {item} {scale}
            </button>
          )}
        />
      </ThestralUIProvider>
    )
  }
  async function resize() {
    await act(async () => {
      for (const [el, callbacks] of listeners) {
        const rect = el.getBoundingClientRect()
        const box = [{ blockSize: rect.height, inlineSize: rect.width }]
        const entry: ResizeObserverEntry = {
          target: el,
          contentRect: rect,
          borderBoxSize: box,
          contentBoxSize: box,
          devicePixelContentBoxSize: box,
        }
        for (const notify of callbacks) notify([entry], {} as ResizeObserver)
      }
    })
  }
  try {
    const data = rows.slice(0, 2)
    const view = render(list('en', 1, data))
    const host = view.getByLabelText('Chips')
    await view.findByText('en A 1')
    const extent = () => {
      const content = (host.firstElementChild as HTMLElement).style.height
      return content.endsWith('px') ? content : host.style.height
    }
    await resize()
    expect(extent()).toBe('259px')
    heights.set('A', 44)
    await resize()
    expect(extent()).toBe('60px')
    view.rerender(list('fr', 1, data))
    await view.findByText('fr A 1')
    heights.set('B', 44)
    await resize()
    expect(extent()).toBe('44px')
    view.rerender(list('fr', 2, data))
    heights.set('A', 90)
    await resize()
    expect(extent()).toBe('90px')
    view.rerender(list('fr', 1, data))
    heights.set('A', 44)
    await resize()
    expect(extent()).toBe('44px')
    expect(view.getByLabelText('Chips')).toBe(host)
    view.rerender(list('fr', 2, data))
    heights.set('A', 90)
    await resize()
    expect(extent()).toBe('90px')
    view.rerender(list('fr', 2, ['B']))
    await resize()
    expect(extent()).toBe('44px')
    expect(view.getByLabelText('Chips')).toBe(host)
    expect(host.style.overflowY).toBe('hidden')
    await act(async () => view.rerender(list('fr', 1, data, 88)))
    expect(host.style.height).toBe('88px')
    expect((host.firstElementChild as HTMLElement).style.overflowY).toBe('clip')
    view.rerender(list('fr', 1, data, 88, true))
    expect(host.style.overflowY).toBe('auto')
    expect((host.firstElementChild as HTMLElement).style.overflowY).toBe('')
    view.unmount()
  } finally {
    bounds.mockRestore()
    vi.unstubAllGlobals()
  }
})

test.each(['ltr', 'rtl'] as const)(
  'a %s rail pages in reading order and exposes only the available edges',
  async (dir) => {
    const view = render(
      <ThestralUIProvider config={config} defaultTheme="dark">
        <FastList
          renderList={renderList}
          horizontal
          dir={dir}
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          accessibilityLabel="Places"
          scrollControls={{ previousLabel: 'Earlier places', nextLabel: 'More places' }}
        />
      </ThestralUIProvider>
    )
    const scroller = view.getByLabelText('Places')
    const page = vi.fn()
    Object.defineProperties(scroller, {
      clientWidth: { value: 200, configurable: true },
      scrollWidth: { value: 400, configurable: true },
      scrollBy: { value: page },
    })
    fireEvent.scroll(scroller)
    const earlier = view.getByLabelText('Earlier places')
    const more = view.getByLabelText('More places')
    expect(earlier.tabIndex).toBe(-1)
    expect(more.tabIndex).toBe(0)
    fireEvent.click(more)
    const sign = dir === 'rtl' ? -1 : 1
    expect(page).toHaveBeenLastCalledWith(expect.objectContaining({ left: 170 * sign }))
    scroller.scrollLeft = 200 * sign
    fireEvent.scroll(scroller)
    expect(more.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(more)
    expect(page).toHaveBeenCalledTimes(1)
    fireEvent.click(earlier)
    expect(page).toHaveBeenLastCalledWith(expect.objectContaining({ left: -170 * sign }))
    Object.defineProperty(scroller, 'scrollWidth', { value: 200 })
    scroller.scrollLeft = 0
    fireEvent.scroll(scroller)
    expect(earlier.tabIndex).toBe(-1)
    expect(more.tabIndex).toBe(-1)
  }
)

test('below-rail paging controls occupy a separate sibling after the scroll viewport', () => {
  const screen = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <FastList
        renderList={renderList}
        horizontal
        data={rows}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        accessibilityLabel="Questions"
        scrollControls={{
          previousLabel: 'Previous questions',
          nextLabel: 'More questions',
          placement: 'below',
        }}
      />
    </ThestralUIProvider>
  )
  const scroller = screen.getByLabelText('Questions')
  const next = screen.getByLabelText('More questions')
  const previous = screen.getByLabelText('Previous questions')
  expect(next.parentElement).toBe(previous.parentElement)
  expect(next.parentElement?.previousElementSibling?.contains(scroller)).toBe(true)
  expect(scroller.contains(next)).toBe(false)
  screen.unmount()
})

test('initializes a measured viewport before item widths resolve and repositions cells after resize', async () => {
  const bounds = vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 180, 56))
  function rail(width: number | undefined) {
    return (
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          renderList={renderList}
          horizontal
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          style={{ width: 180, height: 56 }}
          estimatedItemSize={48}
          getFixedItemSize={(_, index) => width ?? [0, Number.NaN, Infinity][index]}
        />
      </ThestralUIProvider>
    )
  }
  try {
    const view = render(rail(undefined))
    const second = await view.findByRole('button', { name: 'B' })
    view.rerender(rail(72))
    await vi.waitFor(() => {
      let node: HTMLElement | null = second
      while (node && node.style.left !== '72px') node = node.parentElement
      expect(node).toBeTruthy()
    })
    expect(view.getByRole('button', { name: 'C' })).toBeTruthy()
  } finally {
    bounds.mockRestore()
  }
})
