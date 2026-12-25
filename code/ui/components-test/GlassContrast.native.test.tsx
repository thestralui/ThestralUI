import { act } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { loadSameStyle, nativeBlur } from './glassNativeFixture'

test('the default regular dark glass tint does not brighten the dark surface behind light text', async () => {
  const screen = await loadSameStyle(nativeBlur, 'dark', 'regular', (Glass, View) => (
    <Glass>
      <View testID="caption" />
    </Glass>
  ))
  try {
    const color = screen.style(
      screen.tintLayers(screen.find('BlurView')[0])[0]
    ).backgroundColor
    expect(color).toBe('rgba(0,0,0,0.6)')
  } finally {
    await act(async () => screen.tree.unmount())
  }
})
