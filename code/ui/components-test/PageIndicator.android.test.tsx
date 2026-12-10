import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass } from './glassNativeFixture'

test('TalkBack increments and decrements a bounded carousel with one adjustable control', async () => {
  const select = vi.fn()
  const scene = await loadGlass({}, 'dark', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/native')
    return (
      <PageIndicator
        count={4}
        page={3}
        direction="rtl"
        onPageChange={select}
        accessibilityLabel="Photos"
        valueText="4 / 4"
        testID="pages"
      />
    )
  })
  try {
    const host = scene.find('View').find((n) => n.props.testID === 'pages')!
    expect(host.props.accessibilityRole).toBe('adjustable')
    expect(host.props.accessibilityValue).toMatchObject({
      min: 1,
      max: 4,
      now: 4,
      text: '4 / 4',
    })
    await act(async () =>
      host.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } })
    )
    expect(select).not.toHaveBeenCalled()
    await act(async () =>
      host.props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } })
    )
    expect(select).toHaveBeenCalledWith(2)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('RTL touch scrubbing selects each crossed dot once in the original visible window', async () => {
  const select = vi.fn()
  const scene = await loadGlass({}, 'dark', undefined, async () => {
    const { PageIndicator } = await import('@thestralui/glass/native')
    return (
      <PageIndicator
        count={10}
        page={4}
        direction="rtl"
        onPageChange={select}
        accessibilityLabel="Photos"
      />
    )
  })
  try {
    const surface = scene
      .find('View')
      .find(
        (n) => n.props.onResponderMove && n.props.onResponderGrant && n.props.onLayout
      )!
    const at = (locationX: number) => ({ nativeEvent: { locationX } })
    await act(async () => {
      surface.props.onLayout({ nativeEvent: { layout: { width: 112 } } })
      surface.props.onResponderGrant(at(56))
      surface.props.onResponderMove(at(35))
      surface.props.onResponderMove(at(32))
      surface.props.onResponderMove(at(12))
      surface.props.onResponderMove(at(4))
    })
    expect(select.mock.calls).toEqual([[5], [6]])
  } finally {
    await act(async () => scene.tree.unmount())
  }
})
