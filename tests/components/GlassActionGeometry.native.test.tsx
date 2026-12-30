import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { loadGlass, mockGlassPlatform } from './glassNativeFixture'

test.each(['ios', 'android'] as const)(
  '%s grouped actions share borders and retain only the exterior corners',
  async (platform) => {
    mockGlassPlatform(platform)
    vi.stubGlobal('expo', {
      modules: { ThestralMaterialControls: {}, ThestralGlass: {} },
    })
    const { tree, style, find } = await loadGlass(
      undefined,
      'light',
      undefined,
      async () => {
        const { XGroup, YGroup } =
          await import('@thestralui/ui/components/layout/group/index')
        const { GlassButton } = await import('thestralui/glass/action')
        const item = (title: string) => (
          <GlassButton
            title={title}
            borderRadius={14}
            borderWidth={1}
            buttonVariant="bordered"
          />
        )
        return (
          <>
            <XGroup>
              <XGroup.Item>{item('First')}</XGroup.Item>
              <XGroup.Item>{item('Last')}</XGroup.Item>
            </XGroup>
            <YGroup>
              <YGroup.Item>{item('Top')}</YGroup.Item>
              <YGroup.Item>{item('Bottom')}</YGroup.Item>
            </YGroup>
            <GlassButton title="Standalone" buttonVariant="filled" borderRadius={0} />
          </>
        )
      }
    )
    try {
      const actions = find(platform === 'ios' ? 'GlassButtonView' : 'MaterialActionView')
      expect(actions).toHaveLength(5)
      const standalone = actions.pop()!
      expect(
        standalone.props.configuration?.buttonVariant ?? standalone.props.buttonVariant
      ).toBe('filled')
      const [first, last, top, bottom] = actions.map(style)
      expect(first).toMatchObject({
        borderTopLeftRadius: 14,
        borderBottomLeftRadius: 14,
        borderTopRightRadius: 0,
        borderBottomRightRadius: 0,
        borderWidth: 1,
      })
      expect(last).toMatchObject({
        borderTopRightRadius: 14,
        borderBottomRightRadius: 14,
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: 0,
        borderLeftWidth: 0,
      })
      expect(top).toMatchObject({ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 })
      expect(bottom).toMatchObject({
        borderTopLeftRadius: 0,
        borderTopRightRadius: 0,
        borderTopWidth: 0,
      })
      for (const action of actions) {
        expect(
          action.props.configuration?.buttonVariant ?? action.props.buttonVariant
        ).toBe('plain')
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('Android ordinary actions retain a standalone leading symbol and both disclosure symbols', async () => {
  mockGlassPlatform('android')
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const activate = vi.fn()
  const { tree, find } = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('thestralui/glass/action')
    return (
      <>
        <GlassButton title="Save" leadingSystemImage="star.fill" />
        <GlassButton
          title="Order"
          leadingSystemImage="star.fill"
          systemImage="chevron.down"
          imagePlacement="trailing"
          onPress={activate}
        />
      </>
    )
  })
  try {
    const [single, dual] = find('MaterialActionView')
    expect(single.props.configuration).toMatchObject({
      systemImage: 'star.fill',
      imagePlacement: 'leading',
    })
    expect(dual.props.configuration).toMatchObject({
      systemImage: 'chevron.down',
      imagePlacement: 'trailing',
      filterChip: false,
    })
    const [symbol] = find('MaterialSymbolView')
    expect(symbol.props).toMatchObject({
      symbolName: 'star.fill',
      accessible: false,
      pointerEvents: 'none',
    })
    await act(async () => dual.props.onActivate())
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a spaced Material group keeps each outlined button’s native contour', async () => {
  mockGlassPlatform('android')
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const { tree, find } = await loadGlass(undefined, 'light', undefined, async () => {
    const { Group } = await import('@thestralui/ui/components/layout/group/index')
    const { Button } = await import('thestralui/button')
    return (
      <Group orientation="horizontal">
        {['Day', 'Week', 'Month'].map((period) => (
          <Group.Item key={period}>
            <Button native variant="outlined" onPress={() => {}}>
              {period}
            </Button>
          </Group.Item>
        ))}
      </Group>
    )
  })
  try {
    const variants = find('MaterialActionView').map(
      (action) => action.props.configuration.buttonVariant
    )
    expect(variants).toEqual(['bordered', 'bordered', 'bordered'])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android standalone glass actions use the requested symbol size without a variant', async () => {
  mockGlassPlatform('android')
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const { tree, find } = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('thestralui/glass/action')
    return (
      <>
        <GlassButton title="Pin" systemImage="star.fill" systemImageSize={25} />
        <GlassButton title="Extra large" size="xl" />
      </>
    )
  })
  try {
    const [pin, extra] = find('MaterialActionView')
    expect(pin.props.configuration.systemImageSize).toBe(25)
    // Material already has a separate XL title role.
    expect(extra.props.configuration.controlSize).toBe('xl')
    expect(extra.props.configuration.typography).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an extra large UIKit action uses a larger title without overriding explicit roles', async () => {
  mockGlassPlatform('ios')
  vi.stubGlobal('expo', { modules: { ThestralGlass: {} } })
  const { tree, find } = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('thestralui/glass/action')
    return (
      <>
        <GlassButton title="Large" size="lg" />
        <GlassButton title="Extra large" size="xl" />
        <GlassButton title="Custom" size="xl" typographyRole="body" />
      </>
    )
  })
  try {
    const [large, extra, custom] = find('GlassButtonView')
    expect(extra.props.typography?.size).toBeGreaterThan(custom.props.typography.size)
    expect(large.props.typography?.size ?? custom.props.typography.size).toBeLessThan(
      extra.props.typography.size
    )
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android passes each symbol replacement effect to the Material action', async () => {
  mockGlassPlatform('android')
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const effects = ['bounce', 'pulse', 'replace', undefined] as const
  const { tree, find } = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('thestralui/glass/action')
    return (
      <>
        {effects.map((effect) => (
          <GlassButton
            key={effect ?? 'default'}
            title="Save"
            systemImage="star.fill"
            symbolEffect={effect}
          />
        ))}
      </>
    )
  })
  try {
    expect(
      find('MaterialActionView').map((row) => row.props.configuration.symbolEffect)
    ).toEqual(effects)
  } finally {
    await act(async () => tree.unmount())
  }
})
