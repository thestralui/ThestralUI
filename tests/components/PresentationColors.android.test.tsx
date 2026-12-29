import { getNativeCapabilities } from '@thestralui/constants'
import { isNativeHost } from './nativeRendererHost'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from '@thestralui/glass/same-style'
import { PortalProvider } from '@thestralui/portal'
import { createRef, useImperativeHandle } from 'react'
import { act, create, type ReactTestInstance } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => {
  const native = await load<typeof import('react-native')>()
  return {
    ...native,
    Platform: { ...native.Platform, OS: 'android' },
    BackHandler: { addEventListener: () => ({ remove() {} }) },
  }
})

getNativeCapabilities().modules.ThestralMaterial.shareText = vi
  .fn()
  .mockRejectedValue(new Error('Share unavailable'))
const nativeConfig = createThestralUI(getDefaultThestralUIConfig('native'))
const config: typeof nativeConfig & {
  themes: Record<'dark' | 'light', Record<string, { val: string } | undefined>>
} = nativeConfig
const style = (node: ReactTestInstance) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test.each(['dark', 'light'] as const)(
  'same-style Android presentations resolve %s labels, errors and editable values',
  async (theme) => {
    const api = createRef<PresentationActions>()
    function Consumer() {
      const actions = useActionPresentation()
      useImperativeHandle(api, () => actions, [actions])
      return null
    }
    let tree!: ReturnType<typeof create>
    const textHost = (value: string) =>
      tree.root.find(
        (node) => isNativeHost(node, 'Text') && node.props.children === value
      )
    const press = (value: string) => {
      let current: ReactTestInstance | null = textHost(value)
      while (current && typeof current.props.onPress !== 'function')
        current = current.parent
      if (!current) throw new Error(`Missing press action for ${value}`)
      return current.props.onPress()
    }
    const ink = config.themes[theme].color.val
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={nativeConfig} defaultTheme={theme}>
            <PortalProvider shouldAddRootHost>
              <ActionPresentationProvider>
                <Consumer />
              </ActionPresentationProvider>
            </PortalProvider>
          </ThestralUIProvider>
        )
      })
      await act(async () => {
        void api.current!.share({
          direct: false,
          title: 'Venue',
          items: [
            { type: 'text', value: 'Amber Window' },
            { type: 'url', value: 'outing://detail/1' },
          ],
        })
      })
      for (const value of [
        'Venue',
        'Amber Window',
        'outing://detail/1',
        'Share',
        'Cancel',
      ])
        expect(style(textHost(value)).color).toBe(ink)
      expect(textHost('Venue').props.selectable).toBe(false)
      expect(textHost('Amber Window').props.selectable).toBe(true)
      const frames = tree.root.findAll((node) => isNativeHost(node, 'View')).map(style)
      expect(frames).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            position: 'absolute',
            backgroundColor: 'rgba(0,0,0,0.32)',
          }),
          expect.objectContaining({
            borderTopLeftRadius: 28,
            backgroundColor: config.themes[theme].background.val,
          }),
        ])
      )
      await act(async () => {
        await press('Share')
      })
      expect(style(textHost('Error: Share unavailable')).color).toBe(
        theme === 'dark' ? '#ffaaa4' : '#a32d25'
      )
      await act(async () => {
        press('Cancel')
      })
      await act(async () => {
        void api.current!.alert({
          title: 'Bill',
          message: 'Enter an amount',
          fields: [{ id: 'amount', placeholder: 'Amount', value: '12.00' }],
          actions: [{ id: 'pay', title: 'Pay' }],
        })
      })
      for (const value of ['Bill', 'Enter an amount', 'Pay'])
        expect(style(textHost(value)).color).toBe(ink)
      const field = tree.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'amount'
      )
      expect(style(field)).toMatchObject({
        color: ink,
        backgroundColor: config.themes[theme].background.val,
      })
      expect(field.props.placeholderTextColor).toBe(
        config.themes[theme]['placeholder-color']?.val ?? ink
      )
    } finally {
      if (tree) await act(async () => tree.unmount())
    }
  }
)
