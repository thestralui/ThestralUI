import { createElement } from 'react'
import { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import {
  loadGlass,
  loadSameStyle,
  nativeBlur,
  a11y,
  pressControl,
} from './glassNativeFixture'

const android = process.env.TEST_NATIVE_PLATFORM === 'android'
let scene: Awaited<ReturnType<typeof loadGlass>> | undefined
afterEach(async () => {
  await act(async () => scene?.tree.unmount())
  scene = undefined
  a11y.initial = false
})
async function button(props: Record<string, unknown> = {}, drawn = false) {
  scene = await (drawn ? loadSameStyle : loadGlass)(
    drawn ? {} : { NativeButton: 'AuditAction' },
    'light',
    'regular',
    async () => {
      const { GlassButton } = drawn
        ? await import('@thestralui/glass/same-style')
        : await import('@thestralui/glass/action')
      return <GlassButton testID="target" {...props} />
    }
  )
  const host = scene.tree.root.find(
    (n) =>
      typeof n.type === 'string' &&
      (n.props.testID === 'target' ||
        n.props.controlID === 'target' ||
        n.props.configuration?.testID === 'target')
  )
  return {
    ...scene,
    host,
    props: host.props,
    config: host.props.configuration ?? host.props,
    style: scene.style(host),
  }
}
async function material(props: Record<string, unknown> = {}, drawn = false) {
  scene = await (drawn ? loadSameStyle : loadGlass)(
    drawn ? nativeBlur : { GlassView: 'GlassView' },
    'light',
    'regular',
    (Glass) => <Glass testID="outer" {...props} />
  )
  const host = scene.tree.root.find(
    (n) => typeof n.type === 'string' && n.props.testID === 'outer'
  )
  return { ...scene, host, props: host.props, style: scene.style(host) }
}

test('disabled conditions tint the real action style', async () => {
  const { style } = await button({
    disabled: true,
    title: 'Save',
    opacity: '1 disabled:0.4',
  })
  expect(style.opacity).toBe(0.4)
})

if (!android)
  test('the glass group installs a responder for press activation', async () => {
    const onPress = vi.fn()
    scene = await loadGlass({ GlassView: 'GlassView' }, 'light', 'regular', (Glass) => (
      <Glass.Group testID="target" onPress={onPress} />
    ))
    const group = scene.tree.root.find(
      (n) => typeof n.type === 'string' && n.props.testID === 'target'
    )
    expect(group.props.onResponderRelease ?? group.props.onClick).toBeTypeOf('function')
    await pressControl(group)
    expect(onPress).toHaveBeenCalledOnce()
  })

if (android)
  test('the compact drawn material action exposes keyboard focus outlines', async () => {
    const { host } = await button(
      {
        shape: 'circle',
        compactHeight: 24,
        children: createElement('icon'),
        onPress: vi.fn(),
      },
      true
    )
    expect(host.props.onFocus).toBeTypeOf('function')
    await act(async () => host.props.onFocus({ target: host, currentTarget: host }))
    expect(scene!.style(host)).toMatchObject({ outlineWidth: 2, outlineStyle: 'solid' })
    await act(async () => host.props.onBlur({ target: host, currentTarget: host }))
    expect(scene!.style(host).outlineWidth ?? 0).toBe(0)
  })

test('explicit focus outlines survive native material filtering', async () => {
  const { style } = await button({
    title: 'Open',
    outlineWidth: 3,
    outlineStyle: 'solid',
    outlineColor: '#112233',
  })
  expect(style.outlineWidth).toBe(3)
})

test('drawn string button children are placed in a text host', async () => {
  const { find } = await button({ children: 'Continue', filled: true }, true)
  expect(find('Text').some((n) => n.children.includes('Continue'))).toBe(true)
})

test('a children-only native button keeps its title', async () => {
  const { config } = await button({ title: undefined, children: 'Continue' })
  expect(config).toMatchObject({ title: 'Continue' })
})

if (android)
  test('negative string tab indices remove Android hardware focus', async () => {
    const { config } = await button({ title: 'Save', tabIndex: '-1' })
    expect(config).toMatchObject({ focusable: false })
  })

test('filled compact actions honor an explicit optical width', async () => {
  const { find } = await button(
    { filled: true, title: 'Run', compactHeight: 28, compactWidth: 74 },
    true
  )
  expect(find('View').some((n) => scene!.style(n).width === 74)).toBe(true)
})

test('compact fill and title share the same padded center', async () => {
  const { find } = await button(
    { filled: true, title: 'Save', compactHeight: 30, paddingLeft: 12, paddingRight: 4 },
    true
  )
  const layer = find('View').find((n) => scene!.style(n).position === 'absolute')!
  expect(scene!.style(layer)).toMatchObject({ left: 12, right: 4 })
})

if (!android)
  test('an older iPhone keeps the solid fallback color', async () => {
    a11y.initial = true
    const { props, style } = await material({ surface: '#123456' })
    expect(style.backgroundColor ?? props.surfaceColor ?? props.tintColor).toBe('#123456')
  })

if (android)
  test('Android material leaves room for its own elevation by default', async () => {
    const { style } = await material()
    expect(style.overflow).toBe('visible')
  })

if (android)
  test('Android material respects caller foreground clipping', async () => {
    const { style } = await material({ overflow: 'hidden' })
    expect(style.overflow).toBe('hidden')
  })

test('a decorative child cannot displace the spoken glass title', async () => {
  const { props } = await button(
    { title: 'Download', children: createElement('icon'), filled: true },
    true
  )
  expect(props.accessibilityLabel ?? props['aria-label']).toBe('Download')
})

if (android)
  test('hidden Android controls exclude the complete accessibility subtree', async () => {
    const { props } = await button({
      title: 'Save',
      importantForAccessibility: 'no-hide-descendants',
    })
    expect(props.importantForAccessibility).toBe('no-hide-descendants')
  })

if (!android)
  test('a small measured UIKit action retains its touch target', async () => {
    const { host } = await button({ title: 'Go' })
    await act(async () =>
      host.props.onIntrinsicSize({ nativeEvent: { width: 22, height: 22 } })
    )
    const style = scene!.style(host)
    expect(Math.max(style.width ?? 0, style.minWidth ?? 0)).toBeGreaterThanOrEqual(44)
    expect(Math.max(style.height ?? 0, style.minHeight ?? 0)).toBeGreaterThanOrEqual(44)
  })

if (android)
  test.each([
    [{}, undefined],
    [{ prominent: true }, 'tinted'],
    [{ filled: true }, 'filled'],
  ] as const)('Android material action %j uses variant %s', async (props, variant) => {
    const { config } = await button({ title: 'Go', ...props })
    expect(config.buttonVariant).toBe(variant)
  })

test('an explicit narrow width bounds the drawn press target', async () => {
  const { style } = await button(
    { filled: true, title: 'LongUnbrokenAction', width: 28 },
    true
  )
  expect(style.minWidth ?? 0).toBeLessThanOrEqual(28)
})

test('the drawn material honors its own dark appearance', async () => {
  const { find } = await material({ materialAppearance: 'dark' }, true)
  expect(find('BlurView')[0].props.tint).toBe('systemUltraThinMaterialDark')
})
