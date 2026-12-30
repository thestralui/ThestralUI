import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, useThemeName } from 'thestralui/styling'
import { SheetSectionRail } from '@thestralui/ui/components/overlays/sheet/index'
import { YStack } from '@thestralui/ui/components/layout/stack/index'
import { Dimensions } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('measuring a Material rail preserves unchanged editors and refreshes only the affected tabs', async () => {
  const sections = ['sort', 'rating', 'area'].map((id) => ({ id, label: id }))
  type Section = (typeof sections)[number]
  function Field({ label }: { label: string }) {
    return <YStack testID={label} accessibilityLabel={useThemeName()} />
  }
  const renderSection = vi.fn(({ label }: Section) => <Field label={label} />)
  const renderItem = vi.fn(({ id }: Section, selected: boolean, select: () => void) => (
    <YStack testID={'tab-' + id} accessibilityState={{ selected }} onPress={select} />
  ))
  const scene = (rows = sections, theme = 'light', render = renderSection) => (
    <ThestralUIProvider config={config} defaultTheme={theme}>
      <SheetSectionRail
        sections={rows}
        railWidth={115}
        navigationLabel="Filters"
        contentLabel="Options"
        renderItem={renderItem}
        renderSection={render}
      />
    </ThestralUIProvider>
  )
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(scene())
  })
  try {
    const group = tree.root
      .findAllByProps({ 'aria-label': 'Options' })
      .find((node) => typeof node.props.onScroll === 'function')!
    const panel = (id: string) => {
      let node = group.findByProps({ testID: id }).parent
      while (node && !node.props.onLayout) node = node.parent
      return node!
    }
    for (const [index, { id }] of sections.entries()) {
      panel(id).props.onLayout({
        nativeEvent: { layout: { y: index * 260, height: 260 } },
      })
    }
    for (const height of [543, 363, 543]) {
      await act(async () =>
        group.props.onLayout({ nativeEvent: { layout: { width: 525, height } } })
      )
      const style = Object.assign({}, ...[panel('area').props.style].flat(Infinity))
      expect(style.minHeight).toBe(height)
      expect(renderSection).toHaveBeenCalledTimes(3)
      expect(renderItem).toHaveBeenCalledTimes(3)
    }
    const tab = (id: string) => tree.root.findByProps({ testID: 'tab-' + id })
    await act(async () => tab('rating').props.onPress())
    expect(tab('rating').props.accessibilityState.selected).toBe(true)
    expect(tab('sort').props.accessibilityState.selected).toBe(false)
    expect(renderItem).toHaveBeenCalledTimes(5)
    expect(renderSection).toHaveBeenCalledTimes(3)
    const edited = [sections[0], { id: 'rating', label: 'four' }, sections[2]]
    await act(async () => tree.update(scene(edited)))
    expect(renderSection).toHaveBeenCalledTimes(4)
    expect(tree.root.findByProps({ testID: 'four' }).props.accessibilityLabel).toBe(
      'light'
    )
    await act(async () => tree.update(scene(edited, 'dark')))
    expect(tree.root.findByProps({ testID: 'four' }).props.accessibilityLabel).toBe(
      'dark'
    )
    const refreshed = vi.fn(({ label }: Section) => <Field label={label + '-updated'} />)
    await act(async () => tree.update(scene(edited, 'dark', refreshed)))
    expect(refreshed).toHaveBeenCalledTimes(3)
    expect(tree.root.findByProps({ testID: 'four-updated' })).toBeDefined()
    expect(tab('rating').props.accessibilityState.selected).toBe(true)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('rotating a Material section rail restores a fitting section without interrupting a swipe or keyboard resize', async () => {
  const scrollTo = vi.fn()
  const sections = [{ id: 'sort' }, { id: 'offers' }, { id: 'areas' }]
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <SheetSectionRail
          sections={sections}
          railWidth={96}
          navigationLabel="Filters"
          contentLabel="Options"
          renderItem={({ id }, selected) => (
            <YStack testID={'tab-' + id} accessibilityState={{ selected }} />
          )}
          renderSection={({ id }) => <YStack testID={id} />}
        />
      </ThestralUIProvider>,
      { createNodeMock: ({ type }) => (type === 'ScrollView' ? { scrollTo } : null) }
    )
  })
  try {
    const group = tree.root
      .findAllByProps({ 'aria-label': 'Options' })
      .find((node) => typeof node.props.onScroll === 'function')!
    const size = (width: number, height: number) => {
      group.props.onLayout({ nativeEvent: { layout: { width, height } } })
    }
    const move = (y: number) =>
      group.props.onScroll({ nativeEvent: { contentOffset: { y } } })
    const measure = (id: string, y: number, height: number) => {
      let wrapper = group.findByProps({ testID: id }).parent
      while (wrapper && !wrapper.props.onLayout) wrapper = wrapper.parent
      wrapper!.props.onLayout({ nativeEvent: { layout: { y, height } } })
    }
    await act(async () => {
      size(520, 240)
      measure('sort', 0, 380)
      measure('offers', 380, 300)
      measure('areas', 680, 640)
    })
    await act(async () => move(95))
    await act(async () => size(520, 215))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => size(320, 500))
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 0, animated: false })
    scrollTo.mockClear()
    // Android keeps a fraction of the leading row scrolled offscreen after
    // restoring focus in landscape even when the full list is still long.
    await act(async () => move(28))
    await act(async () => size(510, 208))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })
    scrollTo.mockClear()
    // A capped landscape dialog can widen its window without changing
    // its own width. The extra height must reveal the leading row too.
    await act(async () => size(510, 194))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => size(510, 221))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })
    scrollTo.mockClear()
    await act(async () => move(430))
    await act(async () => {
      size(560, 400)
      measure('sort', 0, 355)
      measure('offers', 355, 292)
    })
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 355, animated: false })
    expect(
      tree.root.findByProps({ testID: 'tab-offers' }).props.accessibilityState.selected
    ).toBe(true)
    scrollTo.mockClear()
    await act(async () => move(1010))
    await act(async () => size(320, 230))
    expect(scrollTo).not.toHaveBeenCalled()

    // At 2 px/dp the tablet sheet stays 525 dp wide. Revealing the next
    // field while resized leaves just 18 px of the first radio button.
    await act(async () => {
      move(0)
      size(525, 363)
      measure('sort', 0, 354)
      measure('offers', 354, 170)
      measure('areas', 524, 640)
    })
    await act(async () => move(85))
    await act(async () => size(525, 543))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })
    scrollTo.mockClear()

    // A smaller gain would evict the field Android just revealed.
    await act(async () => size(525, 363))
    await act(async () => move(85))
    await act(async () => size(525, 430))
    expect(scrollTo).not.toHaveBeenCalled()
    // Preserve the active gesture across window changes. A cancellation
    // must still allow restoration at the next resize.
    await act(async () => group.props.onScrollBeginDrag())
    await act(async () => size(525, 543))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => group.props.onTouchCancel())
    await act(async () => size(525, 363))
    await act(async () => move(439))
    await act(async () => size(525, 543))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 354, animated: false })
    scrollTo.mockClear()
    await act(async () => group.props.onMomentumScrollBegin())
    await act(async () => move(370))
    await act(async () => size(325, 300))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => group.props.onMomentumScrollEnd())
    await act(async () => size(325, 400))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => move(380))
    await act(async () => size(525, 543))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 354, animated: false })
    scrollTo.mockClear()

    // Freeform window managers can deliver the same expansion in steps.
    await act(async () => size(525, 363))
    await act(async () => move(85))
    await act(async () => size(525, 404))
    await act(async () => size(525, 447))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => size(525, 448))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })
    scrollTo.mockClear()

    // A deliberate drag to the same offset is a reading position. Keep it
    // until a subsequent focus reveal establishes a new scroll position.
    await act(async () => move(0))
    await act(async () => size(525, 363))
    await act(async () => group.props.onScrollBeginDrag())
    await act(async () => move(85))
    await act(async () => group.props.onScrollEndDrag())
    await act(async () => size(525, 543))
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => size(525, 363))
    await act(async () => move(90))
    await act(async () => size(525, 543))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a capped Material pane restores the leading section when the display shrinks independently of the keyboard', async () => {
  let height = 1280
  using dimensions = vi.spyOn(Dimensions, 'get').mockImplementation(() => ({
    height,
    width: 800,
    scale: 2,
    fontScale: 1,
  }))
  const scrollTo = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <SheetSectionRail
          sections={[{ id: 'sort' }, { id: 'rating' }]}
          railWidth={115}
          navigationLabel="Categories"
          contentLabel="Results"
          renderItem={({ id }) => <YStack testID={'tab-' + id} />}
          renderSection={({ id }) => <YStack testID={id} />}
        />
      </ThestralUIProvider>,
      { createNodeMock: ({ type }) => (type === 'ScrollView' ? { scrollTo } : null) }
    )
  })
  try {
    const group = tree.root
      .findAllByProps({ 'aria-label': 'Results' })
      .find((node) => typeof node.props.onScroll === 'function')!
    const size = (height: number) =>
      group.props.onLayout({ nativeEvent: { layout: { width: 525, height } } })
    const reveal = () =>
      group.props.onScroll({ nativeEvent: { contentOffset: { y: 43 } } })
    let section = group.findByProps({ testID: 'sort' }).parent
    while (section && !section.props.onLayout) section = section.parent
    await act(async () => {
      size(1023)
      section!.props.onLayout({ nativeEvent: { layout: { y: 0, height: 210 } } })
    })
    await act(async () => reveal())
    await act(async () => size(543))
    expect(scrollTo).not.toHaveBeenCalled()
    height = 620
    await act(async () => size(363))
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 0, animated: false })
    scrollTo.mockClear()
    await act(async () => {
      group.props.onScrollBeginDrag()
      group.props.onScroll({ nativeEvent: { contentOffset: { y: 35 } } })
      group.props.onScrollEndDrag()
    })
    height = 580
    await act(async () => size(323))
    expect(scrollTo).not.toHaveBeenCalled()
    expect(dimensions).toHaveBeenCalledWith('screen')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('the Material rail follows the first painted section across its padding in either direction', async () => {
  const scrollTo = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <SheetSectionRail
          sections={[{ id: 'price' }, { id: 'offers' }, { id: 'hours' }]}
          railWidth={96}
          sectionPaddingVertical={8}
          navigationLabel="Filters"
          contentLabel="Choices"
          renderItem={({ id }, selected, select) => (
            <YStack
              testID={'tab-' + id}
              accessibilityState={{ selected }}
              onPress={select}
            />
          )}
          renderSection={({ id }) => <YStack testID={id} />}
        />
      </ThestralUIProvider>,
      { createNodeMock: ({ type }) => (type === 'ScrollView' ? { scrollTo } : null) }
    )
  })
  try {
    const group = tree.root
      .findAllByProps({ 'aria-label': 'Choices' })
      .find((node) => typeof node.props.onScroll === 'function')!
    await act(async () => {
      for (const [index, id] of ['price', 'offers', 'hours'].entries()) {
        let wrapper = group.findByProps({ testID: id }).parent
        while (wrapper && !wrapper.props.onLayout) wrapper = wrapper.parent
        wrapper!.props.onLayout({
          nativeEvent: { layout: { y: index * 170, height: 170 } },
        })
      }
    })
    const tab = (id: string) => tree.root.findByProps({ testID: 'tab-' + id })
    // The last visible pixel of Price disappears at 162. The wrapper for
    // Offers starts at 170, and its leading inset is still visible on tap.
    for (const [y, expected] of [
      [161, 'price'],
      [162, 'offers'],
      [163, 'offers'],
      [332, 'hours'],
      [331, 'offers'],
      [161, 'price'],
    ] as const) {
      await act(async () =>
        group.props.onScroll({ nativeEvent: { contentOffset: { y } } })
      )
      expect(tab(expected).props.accessibilityState.selected).toBe(true)
    }
    expect(scrollTo).not.toHaveBeenCalled()
    await act(async () => tab('offers').props.onPress())
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 170, animated: false })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a trailing card inset leaves selection with the first remaining option', async () => {
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <SheetSectionRail
          sections={[{ id: 'price' }, { id: 'offers' }]}
          railWidth={96}
          sectionPaddingVertical={8}
          sectionTrailingSpace={12}
          navigationLabel="Filters"
          contentLabel="Choices"
          renderItem={({ id }, selected) => (
            <YStack testID={'tab-' + id} accessibilityState={{ selected }} />
          )}
          renderSection={({ id }) => <YStack testID={id} />}
        />
      </ThestralUIProvider>
    )
  })
  try {
    const group = tree.root
      .findAllByProps({ 'aria-label': 'Choices' })
      .find((node) => typeof node.props.onScroll === 'function')!
    for (const [index, id] of ['price', 'offers'].entries()) {
      let wrapper = group.findByProps({ testID: id }).parent
      while (wrapper && !wrapper.props.onLayout) wrapper = wrapper.parent
      wrapper!.props.onLayout({
        nativeEvent: { layout: { y: index * 170, height: 170 } },
      })
    }
    // The final option ends at 150. Its card continues for 12 dp and
    // the wrapper for another 8 dp before the next panel begins.
    for (const y of [149, 150, 159, 170, 158, 149]) {
      await act(async () =>
        group.props.onScroll({ nativeEvent: { contentOffset: { y } } })
      )
      const active = tree.root.findByProps({ testID: 'tab-offers' })
      expect(active.props.accessibilityState.selected).toBe(y >= 150)
    }
  } finally {
    await act(async () => tree.unmount())
  }
})
