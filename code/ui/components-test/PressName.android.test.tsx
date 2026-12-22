import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass } from './glassNativeFixture'

test('an Android loop copy opts out of keyboard focus and a named button can explicitly opt in', async () => {
  const save = vi.fn()
  const scene = await loadGlass({}, 'light', undefined, async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <View>
        <View importantForAccessibility="no-hide-descendants">
          <GlassButton
            testID="copy"
            accessibilityLabel="Save copy"
            tabIndex={-1}
            onPress={save}
          />
          <View
            testID="open"
            role="button"
            accessibilityLabel="Open copy"
            tabIndex={-1}
            onPress={save}
          />
        </View>
        <View
          testID="real"
          role="button"
          accessibilityLabel="Open selected"
          onPress={save}
        />
        <GlassButton
          testID="named"
          accessible
          accessibilityLabel="Save selected"
          tabIndex={-1}
          onPress={save}
        />
      </View>
    )
  })
  const find = (id: string) =>
    scene.find('View').find((node) => node.props.testID === id)!
  const material = (id: string) =>
    scene.find('MaterialActionView').find((node) => node.props.testID === id)!
  try {
    expect(material('copy').props.configuration).toMatchObject({
      accessible: false,
      focusable: false,
      label: 'Save copy',
    })
    expect(find('open').props).toMatchObject({
      accessible: false,
      tabIndex: -1,
      accessibilityLabel: 'Open copy',
    })
    expect(find('real').props).toMatchObject({
      accessible: true,
      accessibilityLabel: 'Open selected',
    })
    expect(material('named').props.configuration).toMatchObject({
      accessible: true,
      label: 'Save selected',
      focusable: false,
    })
    await act(async () => {
      material('copy').props.onActivate()
      material('named').props.onActivate()
    })
    expect(save).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})
