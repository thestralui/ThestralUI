import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { createElement, useState } from 'react'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { hostChildren, loadGlass } from './glassNativeFixture'
import { imageLayout } from './nativeImageLayout'

test.each(['ios', 'macos'])(
  '%s action children measure and retain their image across input states',
  async (platform) => {
    const native = require('react-native')
    const previous = native.Platform.OS
    native.Platform.OS = platform
    const onHover = vi.fn(),
      onFocus = vi.fn()
    const controls = ['glass', 'button', 'pressable'] as const
    const { tree, find, style } = await loadGlass(
      { GlassView: 'GlassView' },
      'dark',
      'regular',
      async (Glass, View) => {
        const { Button } = await import('thestralui/button')
        function Picture({ name, absolute }: { name: string; absolute?: boolean }) {
          const [width, setWidth] = useState(0)
          return (
            <View
              testID={name + '-frame'}
              {...(absolute
                ? ({ position: 'absolute', inset: 0 } as const)
                : ({ flex: 1, width: '100%' } as const))}
              onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            >
              {createElement('Image', {
                testID: name + '-image',
                source: width ? { uri: 'local:photo-' + width } : undefined,
                style: { width: '100%', height: '100%' },
              })}
            </View>
          )
        }
        const frame = {
          width: 120,
          height: 64,
          padding: 0,
          borderWidth: 0,
          gap: 0,
          flexDirection: 'column',
          alignItems: 'stretch',
        } as const
        const events = { onPress: () => {}, onHoverIn: onHover, onFocus }
        const children = (name: string) => (
          <>
            <Picture name={name + '-flex'} />
            <Picture name={name + '-absolute'} absolute />
          </>
        )
        return (
          <View testID="scene" width={360} height={520}>
            <View {...frame} testID="plain">
              {children('plain')}
            </View>
            <Glass {...frame} {...events} interactive testID="glass">
              {children('glass')}
            </Glass>
            <Button {...frame} {...events} testID="button">
              {children('button')}
            </Button>
            <View {...frame} {...events} testID="pressable">
              {children('pressable')}
            </View>
            <Glass
              minHeight={44}
              alignSelf="center"
              padding={8}
              flexDirection="row"
              alignItems="center"
              {...events}
              interactive
              testID="intrinsic"
            >
              <View width={112} height={32} testID="art" />
            </Glass>
            <Glass
              {...frame}
              {...events}
              interactive
              overflow="hidden"
              borderWidth={2}
              borderBottomWidth={4}
              borderColor="ink"
              padding={4}
              borderRadius={9999}
              shadowRadius={2}
              testID="clip"
            >
              <View width={150} height={90} testID="oversized" />
            </Glass>
            <Glass
              minWidth={64}
              minHeight={60}
              alignSelf="center"
              overflow="visible"
              {...events}
              interactive
              testID="minimum"
            >
              <View width={16} height={10} />
            </Glass>
          </View>
        )
      }
    )
    try {
      const hosts = () => [...find('View'), ...find('GlassView'), ...find('Image')]
      const byId = (id: string) => hosts().find((n) => n.props.testID === id)!
      const scene = byId('scene')
      const mounted = new Map<string, ReturnType<typeof byId>>()
      const checkImages = async () => {
        const frames = imageLayout(scene)
        expect(frames.get(byId('intrinsic'))?.slice(2)).toEqual([128, 48])
        expect(frames.get(byId('art'))).toEqual([8, 8, 112, 32])
        expect(frames.get(byId('minimum'))?.slice(2)).toEqual([64, 60])
        expect(style(byId('minimum')).overflow).toBe('visible')
        const clip = byId('clip')
        expect(style(clip)).toMatchObject({
          overflow: 'visible',
          borderTopLeftRadius: 32,
        })
        expect(style(clip).borderTopWidth).toBeUndefined()
        expect(style(clip).shadowRadius).toBeUndefined()
        expect(frames.get(clip)?.slice(2)).toEqual([120, 64])
        expect(hostChildren(clip)).toEqual([byId('oversized')])
        expect(frames.get(byId('oversized'))).toEqual([4, 4, 150, 90])
        for (const host of ['plain', ...controls])
          for (const mode of ['flex', 'absolute']) {
            const id = host + '-' + mode
            const holder = byId(id + '-frame')
            expect(frames.get(holder)).toEqual([0, 0, 120, 64])
            const image = byId(id + '-image')
            if (!mounted.has(id)) {
              expect(image.props.source).toBeUndefined()
              const [x, y, width, height] = frames.get(holder)!
              await act(async () =>
                holder.props.onLayout({
                  nativeEvent: { layout: { x, y, width, height } },
                })
              )
              mounted.set(id, image)
            }
            expect(image).toBe(mounted.get(id))
            for (
              let ancestor = image;
              ancestor !== scene && ancestor.parent;
              ancestor = ancestor.parent
            ) {
              if (typeof ancestor.type === 'string') {
                expect(style(ancestor).opacity ?? 1).toBeGreaterThan(0)
                expect(style(ancestor).display).not.toBe('none')
              }
            }
            expect(image.props.source).toEqual({ uri: 'local:photo-120' })
            expect(frames.get(image)).toEqual([0, 0, 120, 64])
          }
      }
      await checkImages()
      if (platform === 'macos') {
        await act(async () =>
          controls.forEach((id) => byId(id).props.onMouseEnter(pressEvent()))
        )
        expect(onHover).toHaveBeenCalledTimes(controls.length)
        await checkImages()
      }
      await act(async () =>
        controls.forEach((id) => byId(id).props.onResponderGrant(pressEvent()))
      )
      await checkImages()
      await act(async () =>
        controls.forEach((id) => {
          const host = byId(id)
          host.props.onResponderTerminate(pressEvent())
          host.props.onFocus(pressEvent())
        })
      )
      expect(onFocus).toHaveBeenCalledTimes(controls.length)
      await checkImages()
    } finally {
      native.Platform.OS = previous
      await act(async () => tree.unmount())
    }
  },
  120000
)
