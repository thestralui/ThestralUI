import type { Token } from '@thestralui/core'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  hostChildren,
  loadGlass,
  mockGlassPlatform,
  nativeBlur,
  pressControl,
} from './glassNativeFixture'

test('a regular titled button passes its symbol ink to its single native control', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <GlassButton
          title="Ask"
          systemImage="sparkle"
          foregroundColor="color"
          systemImageColor="ink/80"
        />
      )
    }
  )
  try {
    const [control] = find('GlassButtonView')
    expect(control.props).toMatchObject({
      title: 'Ask',
      systemImage: 'sparkle',
      foregroundColor: '#000',
      systemImageColor: 'rgba(20,19,21,0.8)',
    })
    expect(hostChildren(control)).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a system button exposes its current value on the control that receives focus', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'dark',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton
            systemImage="flame"
            accessibilityValue={{ text: '١٢٣' }}
            compactWidth={48}
            compactHeight={40}
          />
          <GlassButton
            title="Progress"
            aria-valuemin={10}
            aria-valuenow={12}
            aria-valuemax={18}
          />
        </>
      )
    }
  )
  try {
    const [hype, progress] = find('GlassButtonView')
    expect(hype.props.controlValue).toEqual({ text: '١٢٣' })
    expect(hype.props).toMatchObject({ compactWidth: 48, compactHeight: 40 })
    expect(progress.props.controlValue).toEqual({ min: 10, now: 12, max: 18 })
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['capsule', 'roundedRectangle', 'circle'] as const)(
  'a %s button delegates content, shape, action and accessibility to one native control',
  async (shape) => {
    const activate = vi.fn()
    const { tree, find, style } = await loadGlass(
      { NativeButton: 'GlassButtonView' },
      'light',
      'regular',
      async (_Glass, View) => {
        const { GlassButton } = await import('@thestralui/glass/action')
        return (
          <GlassButton
            testID="save"
            title="Save"
            contentSizeCategory="accessibilityExtraExtraExtraLarge"
            systemImage="bookmark"
            systemImageSize={23}
            shape={shape}
            prominent={shape !== 'circle'}
            tint="ink/80"
            foregroundColor="color"
            onPress={activate}
            aria-label="Save place"
            accessibilityHint="Adds this place"
            accessibilityState={{ selected: true, expanded: shape === 'capsule' }}
            width={120}
            borderRadius={12}
            overflow="hidden"
            padding={10}
            opacity="1 press:0.3"
            scale="press:0.8"
            style={{ backgroundColor: 'red', shadowRadius: 4, borderWidth: 2 }}
          >
            <View testID="fallback" />
          </GlassButton>
        )
      }
    )
    try {
      const [host] = find('GlassButtonView')
      expect(host.props).toMatchObject({
        controlID: 'save',
        controlLabel: 'Save place',
        controlHint: 'Adds this place',
        title: 'Save',
        contentSizeCategory: 'accessibilityExtraExtraExtraLarge',
        systemImage: 'bookmark',
        systemImageSize: 23,
        controlShape: shape,
        prominent: shape !== 'circle',
        controlDisabled: false,
        controlSelected: true,
        controlExpanded: shape === 'capsule',
        controlTint: 'rgba(20,19,21,0.8)',
        foregroundColor: '#000',
        cornerRadius: 12,
      })
      expect(hostChildren(host)).toHaveLength(0)
      expect(find('View')).toHaveLength(0)
      expect(host.props.onResponderGrant).toBeUndefined()
      expect(host.props.onPress).toBeUndefined()
      expect(style(host).overflow).toBeUndefined()
      expect(style(host).paddingTop).toBeUndefined()
      expect(style(host).borderRadius).toBeUndefined()
      expect(host.props.preferredWidthInLayout).toBe(44)
      expect(style(host).shadowRadius).toBeUndefined()
      expect(style(host).borderWidth).toBeUndefined()
      expect(style(host).backgroundColor).toBeUndefined()
      await act(async () =>
        host.props.onIntrinsicSize({ nativeEvent: { width: 93, height: 52 } })
      )
      expect(style(host)).toMatchObject({ width: 120, height: 52 })
      expect(host.props.preferredWidthInLayout).toBe(93)
      await act(async () => host.props.onActivate())
      expect(activate).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a photo action can keep a dark native material within a light page', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton
            title="View gallery"
            materialAppearance="dark"
            tint="color"
            highlightedTint="color"
          />
          <GlassButton title="Directions" tint="color" materialAppearance="light" />
          <GlassButton systemImage="sparkle" tint="color" materialAppearance="light" />
        </>
      )
    }
  )
  try {
    const [photo, page, floating] = find('GlassButtonView')
    expect(photo.props.colorScheme).toBe('dark')
    expect(photo.props.materialBackgroundColor).toBe('#000')
    expect(page.props.materialBackgroundColor).toBeUndefined()
    expect(photo.props.controlHighlightedTint).toBe('#000')
    expect(page.props.controlHighlightedTint).toBeUndefined()
    expect(page.props.colorScheme).toBe('light')
    expect(floating.props.materialBackgroundColor).toBe('#000')
    expect(floating.props.colorScheme).toBe('light')
    expect(hostChildren(photo)).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a filter chip presents its leading symbol, title, trailing disclosure and outline in one control', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { SystemFilterChip } = await import('@thestralui/glass/action')
      return (
        <SystemFilterChip
          title="Filters"
          compactHeight={30}
          systemImage="slider.horizontal.3"
          disclosure
        />
      )
    }
  )
  try {
    const [control] = find('GlassButtonView')
    expect(control.props).toMatchObject({
      title: 'Filters',
      leadingSystemImage: 'slider.horizontal.3',
      systemImage: 'chevron.down',
      imagePlacement: 'trailing',
      filled: true,
      controlShape: 'capsule',
      fillStrokeWidth: 1,
    })
    expect(hostChildren(control)).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an opaque action uses one filled system button with its requested ink', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return <GlassButton title="Pay" filled foregroundColor="color" tint="background" />
    }
  )
  const [control] = find('GlassButtonView')
  expect(control.props).toMatchObject({
    title: 'Pay',
    filled: true,
    foregroundColor: '#000',
  })
  expect(hostChildren(control)).toHaveLength(0)
  await act(async () => tree.unmount())
})

test('a new titled control leaves room for UIKit to supply its first measured size', async () => {
  const { tree, find, style } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton title="دفع الفاتورة" />
          <GlassButton title="Continue" width="50%" />
          <GlassButton systemImage="bookmark" />
        </>
      )
    }
  )
  try {
    const [pay, constrained, icon] = find('GlassButtonView')
    expect(pay.props.measureInitialSize).toBe(true)
    expect(style(pay)).toMatchObject({ minWidth: 44, minHeight: 44 })
    expect(style(pay).width).toBeUndefined()
    expect(style(pay).height).toBeUndefined()
    expect(constrained.props.measureInitialSize).toBe(false)
    expect(style(constrained).width).toBe('50%')
    expect(icon.props.measureInitialSize).toBe(false)
    expect(style(icon)).toMatchObject({ width: 44, height: 44 })
    await act(async () =>
      pay.props.onIntrinsicSize({ nativeEvent: { width: 217, height: 68 } })
    )
    expect(pay.props.measureInitialSize).toBe(false)
    expect(style(pay)).toMatchObject({ width: 217, height: 68 })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a compact capsule keeps the full host bounds for touches', async () => {
  const { tree, find, style } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <GlassButton title="Explore now" compactHeight={26} width={100} height={44} />
      )
    }
  )
  const [button] = find('GlassButtonView')
  expect(button.props.compactHeight).toBe(26)
  expect(style(button)).toMatchObject({ width: 100, height: 44 })
  await act(async () => tree.unmount())
})

test('compact titled controls resolve token padding and enforce the minimum on each edge', async () => {
  const scene = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton
            filled
            compactHeight={30}
            title="Filters"
            {...{ px: '3' }}
            borderWidth={1}
            borderColor="#444444"
          />
          <GlassButton filled compactHeight={30} title="Recommended" />
          <GlassButton
            filled
            compactHeight={30}
            title="Sort"
            {...{ px: '0' }}
            paddingEnd="3"
          />
          <GlassButton title="Open" />
          <GlassButton systemImage="bookmark" />
        </>
      )
    }
  )
  const { getTokenValue } = await import('@thestralui/core')
  const minimum = getTokenValue('2' as Token, 'space')
  const authored = getTokenValue('3' as Token, 'space')
  expect(minimum).toBeGreaterThan(0)
  expect(authored).toBeGreaterThan(minimum)
  const [chip, defaultChip, smallChip, titled, icon] = scene.find('GlassButtonView')
  expect(chip.props).toMatchObject({
    compactLeadingInset: authored,
    compactTrailingInset: authored,
    fillStrokeWidth: 1,
    fillStrokeColor: '#444444',
  })
  for (const control of [defaultChip, smallChip, titled]) {
    expect(control.props.minimumTitleInset).toBe(minimum)
  }
  expect(smallChip.props.compactTrailingInset).toBe(authored)
  expect(smallChip.props.compactLeadingInset).toBe(minimum)
  expect(icon.props.minimumTitleInset).toBeUndefined()
  await act(async () => scene.tree.unmount())
})

test('a disabled native button has no activation callback', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return <GlassButton title="Next" disabled onPress={vi.fn()} />
    }
  )
  const [button] = find('GlassButtonView')
  expect(button.props.controlDisabled).toBe(true)
  expect(button.props.onActivate).toBeUndefined()
  await act(async () => tree.unmount())
})

test('older runtimes use the drawn control and preserve its press action', async () => {
  const action = vi.fn()
  const { tree, find, style } = await loadGlass(
    nativeBlur,
    'light',
    'regular',
    async (_Glass, View) => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <GlassButton title="Save" testID="action" onPress={action}>
          <View testID="fallback-label" />
        </GlassButton>
      )
    }
  )
  const [surface] = find('BlurView')
  expect(surface.props.testID).toBe('action')
  expect(hostChildren(surface).map((child) => child.props.testID)).toContain(
    'fallback-label'
  )
  expect(style(surface).minHeight).toBe(
    process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
  )
  await pressControl(surface)
  expect(action).toHaveBeenCalledOnce()
  await act(async () => tree.unmount())
})

test('iOS 26 binaries missing native modules retain plain content and a working action', async () => {
  const activate = vi.fn()
  let restore = () => {}
  try {
    const { tree, find, style } = await loadGlass(
      { BlurView: 'BlurView' },
      'light',
      'regular',
      async (Glass) => {
        const { Platform } = await import('react-native')
        const previous = { OS: Platform.OS, Version: Platform.Version }
        Object.assign(Platform, { OS: 'ios', Version: '26.0' })
        restore = () => {
          Object.assign(Platform, previous)
        }
        const { GlassButton } = await import('@thestralui/glass/action')
        return (
          <Glass.Group backgroundColor="ink">
            <Glass tint="color" backgroundColor="ink" borderWidth={4}>
              <GlassButton
                title="Open"
                prominent
                borderWidth={2}
                backgroundColor="ink"
                testID="open"
                onPress={activate}
              />
            </Glass>
          </Glass.Group>
        )
      }
    )
    try {
      expect(find('BlurView')).toHaveLength(0)
      expect(find('GlassView')).toHaveLength(0)
      const frames = find('View')
      expect(frames).toHaveLength(3)
      for (const frame of frames) {
        expect(style(frame).backgroundColor).toBeUndefined()
        expect(style(frame).borderTopWidth).toBeUndefined()
      }
      await pressControl(frames.find((node) => node.props.testID === 'open')!)
      expect(activate).toHaveBeenCalledOnce()
    } finally {
      await act(async () => tree.unmount())
    }
  } finally {
    restore()
  }
})

test('button and picker send the same themed role to their UIKit controls', async () => {
  mockGlassPlatform('ios')
  const scene = await loadGlass(
    { NativeButton: 'GlassButtonView', NativeInput: 'SystemInputView' },
    'light',
    undefined,
    async () => {
      const { TypographyProvider } = await import('@thestralui/web/typography')
      const { GlassButton } = await import('@thestralui/glass/action')
      const { SystemPicker } = await import('@thestralui/glass/native')
      return (
        <TypographyProvider platform="ios" scale={1.5} bodyFamily="Avenir Next">
          <GlassButton title="Save" size="xl" typographyRole="footnote" />
          <GlassButton title="Small" size="xs" />
          <GlassButton title="Large" size="lg" />
          <SystemPicker
            label="Destination"
            options={[]}
            value=""
            onValueChange={() => {}}
            typographyRole="footnote"
          />
        </TypographyProvider>
      )
    }
  )
  try {
    const token = scene.find('GlassButtonView')[0].props.typography
    expect(token).toMatchObject({
      family: 'Avenir Next',
      size: 19.5,
      textStyle: 'footnote',
      weight: '400',
    })
    expect(scene.find('SystemInputView')[0].props.configuration.typography).toEqual(token)
    const [, small, large] = scene.find('GlassButtonView')
    expect(small.props.typography).toMatchObject({ size: 18, textStyle: 'caption1' })
    expect(large.props.typography).toMatchObject({ size: 25.5, textStyle: 'body' })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('the drawn title applies the role and resolves its leading exactly once', async () => {
  const scene = await loadGlass(
    { BlurView: 'BlurView' },
    'light',
    'regular',
    async () => {
      const { TypographyProvider } = await import('@thestralui/web/typography')
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <TypographyProvider platform="ios" bodyFamily="Avenir Next" scale={1.5}>
          <GlassButton title="Open menu" size="sm" />
        </TypographyProvider>
      )
    }
  )
  try {
    const label = scene.tree.root.find(
      (node) => typeof node.type === 'string' && node.props.children === 'Open menu'
    )
    expect(scene.style(label)).toMatchObject({
      fontFamily: 'Avenir Next',
      fontSize: 19.5,
      lineHeight: 24.38,
      fontWeight: 400,
    })
    expect(label.props.dynamicTypeRamp).toBe('footnote')
    expect(label.props.allowFontScaling).toBe(true)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})
