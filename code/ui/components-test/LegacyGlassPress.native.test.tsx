import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass, mockGlassPlatform, pressControl } from './glassNativeFixture'

test.each([undefined, '1 press:0.4'] as const)(
  'the pre-26 blur responds to a press and restores its resting opacity (%s)',
  async (opacity) => {
    mockGlassPlatform('ios')
    const activate = vi.fn()
    const { tree, find, style } = await loadGlass(
      undefined,
      'light',
      'regular',
      (Glass, View) => (
        <Glass interactive opacity={opacity} onPress={activate}>
          <View testID="title" />
        </Glass>
      )
    )
    try {
      const [surface] = find('SystemMaterialView')
      const resting = style(surface).opacity ?? 1
      await act(async () => {
        expect(surface.props.onStartShouldSetResponder(pressEvent())).toBe(true)
        surface.props.onResponderGrant(pressEvent())
      })
      const pressed = style(surface).opacity ?? 1
      await act(async () => surface.props.onResponderTerminate(pressEvent()))
      expect(activate).not.toHaveBeenCalled()
      expect(style(surface).opacity ?? 1).toBe(resting)
      await pressControl(surface)
      expect(activate).toHaveBeenCalledOnce()
      expect(style(surface).opacity ?? 1).toBe(resting)
      expect(pressed).toBe(opacity ? 0.4 : 0.8)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each([false, true])(
  'iOS 26 GlassView keeps system press feedback when Liquid Glass active is %s',
  async (active) => {
    mockGlassPlatform('ios')
    const { Platform } = await import('react-native')
    Object.assign(Platform, { Version: '26.2' })
    vi.stubGlobal('expo', {
      modules: { ThestralGlass: { liquidGlassActive: active }, ExpoGlassEffect: {} },
    })
    const { tree, find, style } = await loadGlass(
      undefined,
      'light',
      'regular',
      (Glass, View) => (
        <Glass interactive opacity="1 press:0.4" onPress={vi.fn()}>
          <View testID="title" />
        </Glass>
      )
    )
    try {
      const [surface] = find('GlassView')
      const resting = style(surface)
      expect(surface.props.isInteractive).toBe(true)
      await act(async () => {
        expect(surface.props.onStartShouldSetResponder(pressEvent())).toBe(true)
        surface.props.onResponderGrant(pressEvent())
      })
      expect(style(surface)).toEqual(resting)
      await act(async () => surface.props.onResponderTerminate(pressEvent()))
    } finally {
      await act(async () => tree.unmount())
    }
  }
)
