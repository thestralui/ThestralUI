import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { isAndroid } from '@thestralui/constants'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { SheetSectionRail } from '@thestralui/sheet'
import { YStack } from '@thestralui/stacks'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { Sheet } from '../thestralui/src/components/Sheet'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('the sheet rail follows measured sections in either scroll direction and supports direct selection', async () => {
  expect(Sheet.SectionRail).toBe(SheetSectionRail)
  const sections = [{ id: 'sort' }, { id: 'areas' }, { id: 'stars' }]
  const scrollTo = vi.fn()
  let tree!: ReactTestRenderer
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <Sheet.SectionRail
          sections={sections}
          railWidth={92}
          navigationLabel="Filters"
          contentLabel="Options"
          renderItem={({ id }, selected, select) => (
            <YStack
              testID={'nav-' + id}
              accessibilityState={{ selected }}
              onPress={select}
            />
          )}
          renderSection={({ id }) => <YStack testID={'content-' + id} />}
        />
      </ThestralUIProvider>,
      { createNodeMock: ({ type }) => (type === 'ScrollView' ? { scrollTo } : null) }
    )
  })
  try {
    const group = tree.root
      .findAllByProps({ 'aria-label': 'Options' })
      .find((node) => typeof node.props.onScroll === 'function')!
    const rail = tree.root
      .findAllByProps({ 'aria-label': 'Filters' })
      .find((node) => typeof node.props.onScroll === 'function')!
    expect(rail.props.contentContainerStyle).toEqual(
      isAndroid ? { rowGap: 1 } : undefined
    )
    await act(async () => {
      rail.props.onLayout({ nativeEvent: { layout: { height: 90 } } })
      sections.forEach(({ id }, index) => {
        let node = rail.findByProps({ testID: 'nav-' + id }).parent
        while (node && !node.props.onLayout) node = node.parent
        node!.props.onLayout({ nativeEvent: { layout: { y: index * 60, height: 60 } } })
      })
    })
    const wrappers = sections.map(({ id }) => {
      let node = group.findByProps({ testID: 'content-' + id }).parent
      while (node && !node.props.onLayout) node = node.parent
      return node!
    })
    await act(async () => {
      group.props.onLayout({ nativeEvent: { layout: { height: 400 } } })
      wrappers.forEach((node, index) =>
        node.props.onLayout({ nativeEvent: { layout: { y: [0, 175, 302][index] } } })
      )
    })
    const nav = (id: string) => tree.root.findByProps({ testID: 'nav-' + id })
    expect(
      group
        .findAll(
          (node) => node.props.minHeight === 400 || node.props.style?.minHeight === 400
        )
        .some((node) => node.findAllByProps({ testID: 'content-stars' }).length > 0)
    ).toBe(true)
    for (const [offset, id] of [
      [301.8, 'stars'],
      [180, 'areas'],
      [0, 'sort'],
    ] as const) {
      await act(async () =>
        group.props.onScroll({ nativeEvent: { contentOffset: { y: offset } } })
      )
      expect(nav(id).props.accessibilityState.selected).toBe(true)
    }
    expect(scrollTo).toHaveBeenCalledWith({ y: 90, animated: false })
    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: false })
    await act(async () => nav('stars').props.onPress())
    expect(nav('stars').props.accessibilityState.selected).toBe(true)
  } finally {
    await act(async () => tree.unmount())
  }
})
