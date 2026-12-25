import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass, mockGlassPlatform } from './glassNativeFixture'

test.each(['ios', 'android'] as const)(
  '%s intrinsic button widths remain bounded by the column',
  async (platform) => {
    mockGlassPlatform(platform)
    vi.stubGlobal('expo', {
      modules: { ThestralMaterialControls: {}, ThestralGlass: {} },
    })
    const screen = await loadGlass(
      undefined,
      'light',
      undefined,
      async (_Glass, View) => {
        const { GlassButton } = await import('@thestralui/glass/action')
        return (
          <View width={124}>
            <GlassButton
              title="Guardar todos los cambios pendientes"
              buttonVariant="filled"
            />
          </View>
        )
      }
    )
    try {
      const host = screen.find(
        platform === 'ios' ? 'GlassButtonView' : 'MaterialActionView'
      )[0]
      await act(async () =>
        host.props.onIntrinsicSize({ nativeEvent: { width: 356, height: 48 } })
      )
      expect(screen.style(host).maxWidth).toBe('100%')
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)
