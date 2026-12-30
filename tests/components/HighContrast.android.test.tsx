import { act } from 'react-test-renderer'
import { loadGlass, a11y, nativeBlur } from './glassNativeFixture'
import { expect, test, vi } from 'vitest'
import { checkContrast, checkThemeContrast } from './highContrastFixture'

test('high contrast text strengthens same-style Android Glass while the initial setting is in flight', () =>
  checkContrast('BlurView', 'highTextContrastChanged'))

test('initial contrast selects authored hairlines, text and nested disabled colours', () =>
  checkThemeContrast('highTextContrastChanged'))

test('native Material cards stay opaque as system contrast changes', async () => {
  const { tree, find } = await loadGlass(nativeBlur, 'dark')
  try {
    expect(find('BlurView')).toHaveLength(0)
    for (const high of [true, false]) {
      await act(async () => a11y.contrastEvents.get('highTextContrastChanged')?.(high))
      const hosts = find('MaterialSurfaceView')
      expect(hosts).toHaveLength(2)
      for (const host of hosts) {
        expect(host.props).toMatchObject({ dark: true, elevated: true })
        expect(host.props.blurTag).toBeUndefined()
        expect(host.props.intensity).toBeUndefined()
      }
      expect(hosts[0].props.style?.borderTopWidth).toBeUndefined()
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('live contrast and transparency changes preserve the native button and opaque card', async () => {
  const pending = Promise.withResolvers<boolean>()
  a11y.contrastInitial = pending.promise
  const activate = vi.fn()
  const reduced = vi.fn()
  const remove = vi.fn()
  let transparency!: (event: { reduced: boolean }) => void
  const addListener = vi.fn((name: string, listener: typeof transparency) => {
    expect(name).toBe('transparencyChanged')
    transparency = listener
    return { remove }
  })
  vi.stubGlobal('expo', {
    modules: {
      ThestralMaterialControls: {},
      ThestralMaterial: { isTransparencyReduced: () => true, addListener },
    },
  })
  try {
    const { tree, find, style } = await loadGlass(
      nativeBlur,
      'dark',
      undefined,
      async (Glass) => {
        const { GlassButton } = await import('thestralui/glass/action')
        const { useHighContrast } = await import('thestralui/styling')
        const { useReduceTransparency } =
          await import('@thestralui/ui/hooks/material-transparency.native')
        function Save() {
          const high = useHighContrast()
          reduced(useReduceTransparency())
          return (
            <Glass testID="panel">
              <GlassButton
                title="Save"
                accessibilityState={{ selected: high }}
                onPress={activate}
              />
            </Glass>
          )
        }
        return <Save />
      }
    )
    try {
      const [surface] = find('MaterialSurfaceView')
      const [button] = find('MaterialActionView')
      expect(find('MaterialBackdropView')).toHaveLength(1)
      expect(addListener).toHaveBeenCalledOnce()
      expect(reduced).toHaveBeenLastCalledWith(true)
      expect(surface.props.blurTag).toBeUndefined()
      expect(button.props.configuration.selected).toBe(false)
      const contrast = a11y.contrastEvents.get('highTextContrastChanged')!
      await act(async () => contrast(true))
      await act(async () => pending.resolve(false))
      expect(button.props.configuration.selected).toBe(true)
      await act(async () => transparency({ reduced: false }))
      expect(reduced).toHaveBeenLastCalledWith(false)
      expect(surface.props.blurTag).toBeUndefined()
      expect(surface.props.intensity).toBeUndefined()
      expect(surface.props.elevated).toBe(true)
      await act(async () => button.props.onActivate())
      expect(activate).toHaveBeenCalledOnce()
      await act(async () => contrast(false))
      expect(button.props.configuration.selected).toBe(false)
      expect(reduced).toHaveBeenLastCalledWith(false)
      expect(surface.props.blurTag).toBeUndefined()
      expect(surface.props.intensity).toBeUndefined()
      expect(surface.props.elevated).toBe(true)
      expect(find('MaterialActionView')[0]).toBe(button)
      expect(find('MaterialSurfaceView')[0]).toBe(surface)
      expect(style(surface).borderTopWidth).toBeUndefined()
      expect(find('BlurView')).toHaveLength(0)
      expect(find('Text')).toHaveLength(0)
    } finally {
      await act(async () => tree.unmount())
    }
    expect(remove).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})
