import { useState } from 'react'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { hostChildren, loadGlass, mockGlassPlatform } from './glassNativeFixture'

test('a symbol replacement sends both images to the same iPhone button', async () => {
  const { tree, find } = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      function Bookmark() {
        const [saved, setSaved] = useState(false)
        return (
          <GlassButton
            aria-label="Save"
            systemImage={saved ? 'bookmark.fill' : 'bookmark'}
            symbolEffect="replace"
            onPress={() => setSaved(true)}
          />
        )
      }
      return <Bookmark />
    }
  )
  try {
    const [control] = find('GlassButtonView')
    expect(control.props).toMatchObject({
      systemImage: 'bookmark',
      symbolEffect: 'replace',
    })
    await act(async () => control.props.onActivate())
    expect(find('GlassButtonView')[0]).toBe(control)
    expect(control.props).toMatchObject({
      systemImage: 'bookmark.fill',
      symbolEffect: 'replace',
    })
  } finally {
    await act(async () => tree.unmount())
  }
})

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
      })
      expect(hostChildren(host)).toHaveLength(0)
      expect(find('View')).toHaveLength(0)
      expect(host.props.onResponderGrant).toBeUndefined()
      expect(host.props.onPress).toBeUndefined()
      expect(style(host).overflow).toBeUndefined()
      expect(style(host).paddingTop).toBeUndefined()
      expect(style(host).borderRadius).toBeUndefined()
      expect(host.props.cornerRadius).toBeUndefined()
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
    expect(photo.props.controlTint).toBe('#000')
    expect(photo.props.materialBackgroundColor).toBeUndefined()
    expect(page.props.materialBackgroundColor).toBeUndefined()
    expect(photo.props.controlHighlightedTint).toBeUndefined()
    expect(page.props.controlHighlightedTint).toBeUndefined()
    expect(page.props.colorScheme).toBe('light')
    expect(floating.props.materialBackgroundColor).toBeUndefined()
    expect(floating.props.colorScheme).toBe('light')
    expect(hostChildren(photo)).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a filter chip keeps both symbols on one compact native control without a forced fill', async () => {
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
      filled: false,
      filterChip: true,
      foregroundColor: '#000',
      controlShape: 'capsule',
      compactHeight: 30,
    })
    expect(control.props.fillStrokeWidth).toBeUndefined()
    expect(control.props.controlTint).toBeUndefined()
    expect(control.props.typography).toBeUndefined()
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
          <GlassButton title="Save" width={40} height={32} aria-label="Save item" />
        </>
      )
    }
  )
  try {
    const [pay, constrained, icon, authored] = find('GlassButtonView')
    expect(pay.props.controlLabel).toBe('دفع الفاتورة')
    expect(authored.props.controlLabel).toBe('Save item')
    expect(pay.props.measureInitialSize).toBe(true)
    expect(style(pay)).toMatchObject({ minWidth: 44, minHeight: 44 })
    expect(style(pay).width).toBeUndefined()
    expect(style(pay).height).toBeUndefined()
    expect(constrained.props.measureInitialSize).toBe(false)
    expect(style(constrained).width).toBe('50%')
    expect(icon.props.measureInitialSize).toBe(false)
    expect(style(icon)).toMatchObject({ width: 44, height: 44 })
    await act(async () => {
      for (const control of [pay, constrained, icon, authored]) {
        control.props.onIntrinsicSize({ nativeEvent: { width: 32, height: 34 } })
      }
    })
    expect(style(pay)).toMatchObject({ width: 44, height: 44 })
    expect(style(constrained)).toMatchObject({ width: '50%', height: 44 })
    expect(style(authored)).toMatchObject({ width: 40, height: 32 })
    await act(async () =>
      pay.props.onIntrinsicSize({ nativeEvent: { width: 217, height: 68 } })
    )
    expect(pay.props.measureInitialSize).toBe(false)
    expect(style(pay)).toMatchObject({ width: 217, height: 68 })
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a native Button uses UIKit height inside its touch target unless sized explicitly', async () => {
  const { tree, find, style } = await loadGlass(
    undefined,
    'light',
    'regular',
    async () => {
      const { Button } = await import('thestralui/button')
      const { GlassButton } = await import('@thestralui/glass/action')
      const menu = [{ id: 'save', title: 'Save', onPress: vi.fn() }]
      return (
        <>
          <Button native width="100%">
            Save
          </Button>
          <Button native height={48}>
            Continue
          </Button>
          <Button native circular>
            Go
          </Button>
          <GlassButton title="Actions" menu={menu} />
          <GlassButton title="Tools" menu={menu} height={48} />
        </>
      )
    }
  )
  try {
    const [natural, sized, circular, actions, tools] = find('GlassButtonView')
    expect(natural.props.usesIntrinsicHeight).toBe(true)
    expect(sized.props.usesIntrinsicHeight).toBe(false)
    expect(circular.props.usesIntrinsicHeight).toBe(false)
    expect(actions.props.usesIntrinsicHeight).toBe(true)
    expect(tools.props.usesIntrinsicHeight).toBe(false)
    for (const height of [34, 62]) {
      await act(async () => {
        for (const button of [natural, sized]) {
          button.props.onIntrinsicSize({ nativeEvent: { width: 90, height } })
        }
      })
      expect(style(natural)).toMatchObject({
        width: '100%',
        height: Math.max(44, height),
      })
      expect(style(sized).height).toBe(48)
    }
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

test('UIKit alone supplies compact insets and strokes for every button shape', async () => {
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
  const controls = scene.find('GlassButtonView')
  expect(controls).toHaveLength(5)
  for (const control of controls) {
    expect(control.props.minimumTitleInset).toBeUndefined()
    expect(control.props.compactLeadingInset).toBeUndefined()
    expect(control.props.compactTrailingInset).toBeUndefined()
    expect(control.props.fillStrokeWidth).toBeUndefined()
    expect(control.props.fillStrokeColor).toBeUndefined()
    expect(scene.style(control).paddingHorizontal).toBeUndefined()
    expect(scene.style(control).paddingEnd).toBeUndefined()
    expect(scene.style(control).borderWidth).toBeUndefined()
  }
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

test('a pre-glass iOS runtime keeps the title and press on its native UIButton', async () => {
  mockGlassPlatform('ios')
  const action = vi.fn()
  const { tree, find } = await loadGlass(
    undefined,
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
  try {
    const [button] = find('GlassButtonView')
    expect(button.props).toMatchObject({ title: 'Save', controlID: 'action' })
    expect(hostChildren(button)).toHaveLength(0)
    expect(find('BlurView')).toHaveLength(0)
    await act(async () => button.props.onActivate())
    expect(action).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a missing UIKit bridge fails on first button render and never draws a substitute', async () => {
  mockGlassPlatform('ios')
  const modules = { ...(globalThis as any).expo.modules }
  delete modules.ThestralGlass
  vi.stubGlobal('expo', { modules })
  try {
    await expect(
      loadGlass(undefined, 'light', undefined, async () => {
        const { GlassButton } = await import('@thestralui/glass/action')
        return <GlassButton title="Save" />
      })
    ).rejects.toThrow(/GlassButton on ios: Missing native module ThestralGlass.*rebuild/)
  } finally {
    vi.unstubAllGlobals()
  }
})

test.each([true, false])(
  'iOS 26 keeps the UIKit button and selects the system material with Liquid Glass active = %s',
  async (active) => {
    mockGlassPlatform('ios')
    const { Platform } = await import('react-native')
    Object.assign(Platform, { Version: '26.2' })
    const activate = vi.fn()
    vi.stubGlobal('expo', {
      modules: {
        ...(globalThis as any).expo.modules,
        ThestralGlass: { liquidGlassActive: active },
      },
    })
    try {
      const { tree, find, style } = await loadGlass(
        undefined,
        'dark',
        'regular',
        async (Glass) => {
          const { GlassButton } = await import('@thestralui/glass/action')
          return (
            <Glass.Group>
              <Glass backgroundColor="ink" borderWidth={4}>
                <GlassButton
                  title="Open"
                  systemImage="folder"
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
        expect(find('GlassContainer')).toHaveLength(1)
        expect(find('SystemMaterialView')).toHaveLength(0)
        expect(find('SystemMaterialGroupView')).toHaveLength(0)
        const [material] = find('GlassView')
        const [button] = find('GlassButtonView')
        expect(material.props).toMatchObject({
          glassEffectStyle: 'regular',
        })
        expect(material.props.colorScheme).toBeUndefined()
        expect(button.props.colorScheme).toBeUndefined()
        expect(button.props).toMatchObject({
          title: 'Open',
          systemImage: 'folder',
          prominent: true,
        })
        expect(hostChildren(button)).toHaveLength(0)
        for (const frame of [button, material]) {
          expect(style(frame).backgroundColor).toBeUndefined()
          expect(style(frame).borderTopWidth).toBeUndefined()
        }
        await act(async () => button.props.onActivate())
        expect(activate).toHaveBeenCalledOnce()
      } finally {
        await act(async () => tree.unmount())
      }
    } finally {
      vi.unstubAllGlobals()
    }
  }
)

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
    expect(small.props.controlSize).toBe('xs')
    expect(large.props.controlSize).toBe('lg')
    expect(small.props.typography).toBeUndefined()
    expect(large.props.typography).toBeUndefined()
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('a title stays inside the native button when a custom typography provider is present', async () => {
  const scene = await loadGlass(undefined, 'light', 'regular', async () => {
    const { TypographyProvider } = await import('@thestralui/web/typography')
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <TypographyProvider platform="ios" bodyFamily="Avenir Next" scale={1.5}>
        <GlassButton title="Open menu" size="sm" />
      </TypographyProvider>
    )
  })
  try {
    const buttons = scene.find('GlassButtonView')
    expect(buttons).toHaveLength(1)
    expect(buttons[0].props).toMatchObject({ title: 'Open menu', controlSize: 'sm' })
    expect(buttons[0].props.typography).toBeUndefined()
    expect(hostChildren(buttons[0])).toHaveLength(0)
    expect(scene.find('Text')).toHaveLength(0)
    expect(scene.find('BlurView')).toHaveLength(0)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('the inner UIKit control handles link traits and named accessibility actions', async () => {
  const action = vi.fn()
  const actions = [{ name: 'bookmark', label: 'Save for later' }]
  const scene = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <GlassButton
        title="Trip"
        role="link"
        accessibilityActions={actions}
        onAccessibilityAction={action}
      />
    )
  })
  try {
    const [button] = scene.find('GlassButtonView')
    expect(button.props.controlRole).toBe('link')
    expect(button.props.controlActions).toEqual(actions)
    expect(button.props.accessibilityActions).toBeUndefined()
    const event = { nativeEvent: { actionName: 'bookmark' } }
    await act(async () => button.props.onControlAction(event))
    expect(action).toHaveBeenCalledWith(event)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('a selected glass title and its backing resolve in the same palette', async () => {
  const scene = await loadGlass(
    { NativeButton: 'GlassButtonView' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton title="Save" aria-pressed />
          <GlassButton
            title="Edit"
            aria-pressed
            tint="ink"
            foregroundColor="background"
          />
          <GlassButton title="Close" aria-pressed={false} />
        </>
      )
    }
  )
  try {
    const [pressed, custom, regular] = scene.find('GlassButtonView')
    expect(pressed.props.controlSelected).toBe(true)
    expect(pressed.props.foregroundColor).toBe('#000')
    expect(pressed.props.controlTint).toBeDefined()
    expect(pressed.props.controlTint).not.toEqual(pressed.props.foregroundColor)
    expect(custom.props.controlTint).toBe('#141315')
    expect(custom.props.foregroundColor).toBe('#fff')
    expect(regular.props.foregroundColor).toBeUndefined()
    expect(regular.props.controlTint).toBeUndefined()
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('older iPhones receive the four fitted material corners without clipping badges', async () => {
  mockGlassPlatform('ios')
  const scene = await loadGlass(undefined, 'light', undefined, (Glass, View) => (
    <Glass
      width={100}
      height={30}
      direction="rtl"
      borderTopStartRadius={40}
      borderBottomEndRadius={10}
    >
      <View testID="badge" />
    </Glass>
  ))
  try {
    const [material] = scene.find('SystemMaterialView')
    expect(material.props.materialCorners).toEqual([0, 30, 0, 7.5])
    expect(scene.style(material).overflow).toBe('visible')
    expect(hostChildren(material)[0].props.testID).toBe('badge')
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('UIKit gets optical dimensions, a full hit frame, accessible fallback and contact policy', async () => {
  const scene = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <>
        <GlassButton
          systemImage="unknown.symbol"
          shape="circle"
          compactHeight={24}
          height={72}
          width={44}
          aria-label="Read"
          highlightedTint="background"
          delayPressIn={30}
          delayPressOut={80}
          pressRetentionOffset={12}
        />
        <GlassButton
          title="Read"
          compactHeight={26}
          compactWidth={70}
          width={98}
          height={52}
          foregroundColor="ink"
          highlightedTint="background"
        />
      </>
    )
  })
  try {
    const [circle, capsule] = scene.find('GlassButtonView')
    expect(circle.props).toMatchObject({
      controlShape: 'circle',
      compactHeight: 24,
      compactWidth: 24,
      controlLabel: 'Read',
      systemImage: 'unknown.symbol',
      highlightedTint: '#fff',
      delayPressIn: 30,
      delayPressOut: 80,
      pressRetentionOffset: { top: 12, right: 12, bottom: 12, left: 12 },
    })
    expect(scene.style(circle)).toMatchObject({ height: 72, width: 44 })
    expect(capsule.props).toMatchObject({
      compactHeight: 26,
      compactWidth: 70,
      foregroundColor: '#141315',
      highlightedTint: '#fff',
    })
    expect(scene.style(capsule)).toMatchObject({ height: 52, width: 98 })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('VoiceOver gets only supported adjustments, current state, and opt-outs on the child', async () => {
  const action = vi.fn()
  const scene = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <>
        <GlassButton
          title="Rate"
          accessibilityRole="adjustable"
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={action}
          aria-selected
          aria-checked="mixed"
          aria-busy
          accessibilityValue={{ text: 'Two' }}
        />
        <GlassButton
          title="Static"
          accessibilityRole="adjustable"
          aria-hidden
          tabIndex={-1}
        />
      </>
    )
  })
  try {
    const [adjustable, hidden] = scene.find('GlassButtonView')
    expect(adjustable.props).toMatchObject({
      controlSelected: true,
      controlRole: 'adjustable',
      controlStatus: ['Partially checked', 'Loading'],
      controlValue: { text: 'Two' },
    })
    const event = { nativeEvent: { actionName: 'increment' } }
    adjustable.props.onControlAction(event)
    expect(action).toHaveBeenCalledWith(event)
    expect(hidden.props).toMatchObject({
      controlRole: 'button',
      controlAccessible: false,
      controlFocusable: false,
    })
  } finally {
    await act(async () => scene.tree.unmount())
  }
})
