import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ComponentContext,
  ThestralUIProvider,
  View,
  createFont,
  createThestralUI,
} from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { Dimensions } from 'react-native'
import { ListItem } from 'thestralui'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, test, vi } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

const baseConfig = getDefaultThestralUIConfig('native')
const testFont = createFont({
  family: 'System',
  size: {
    1: 15,
    true: 18,
    10: 46,
    // the control ladder resolves its geometry from these type keys
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
  },
  lineHeight: {
    1: 20,
    true: 24,
    10: 52,
    xs: 16,
    sm: 20,
    base: 24,
    lg: 28,
    xl: 28,
  },
  transform: {},
  weight: {
    1: '400',
    true: '400',
    10: '400',
  },
  color: {
    1: 'color',
    true: 'color',
    10: 'color',
  },
  letterSpacing: {
    1: 0,
    true: 0,
    10: 0,
  },
})

const conf = createThestralUI({
  ...baseConfig,
  fonts: {
    ...baseConfig.fonts,
    body: testFont,
  },
})

async function renderListItem(element: React.ReactElement) {
  let rendered: TestRenderer.ReactTestRenderer | null = null

  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={conf} defaultTheme="light">
        {element}
      </ThestralUIProvider>
    )
  })

  return rendered!
}

function flattenStyle(style: any): Record<string, any> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle))
  }

  return style || {}
}

function findWrappedText(rendered: TestRenderer.ReactTestRenderer) {
  const text = rendered.root
    .findAll((node) => node.props.children === 'HELLO')
    .find((node) => {
      const type = node.type
      return (
        isNativeHost(node, 'Text') || (typeof type === 'function' && type.name === 'Text')
      )
    })

  if (!text) {
    throw new Error('wrapped text node not found')
  }

  return text
}

describe('ListItem native composition', () => {
  test('passes root text styles and shorthands to wrapped text', async () => {
    const rendered = await renderListItem(
      <ListItem fow="700" fontStyle="italic">
        HELLO
      </ListItem>
    )
    const style = flattenStyle(findWrappedText(rendered).props.style)

    expect(style.fontWeight).toBe(700)
    expect(style.fontStyle).toBe('italic')
  })

  test.each([false, true])(
    'a choice publishes checked=%s and one noninteractive platform accessory',
    async (checked) => {
      const rendered = await renderListItem(
        <ListItem
          role="menuitemcheckbox"
          checked={checked}
          testID="choice"
          title="Favourites"
          onPress={() => {}}
        />
      )
      const row = rendered.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'choice'
      )
      expect(row.props.role ?? row.props.accessibilityRole).toBe('checkbox')
      expect(row.props.accessibilityState.checked).toBe(checked)
      const accessory = row.find(
        (node) =>
          typeof node.type === 'string' &&
          node.props['aria-hidden'] === true &&
          node.props.accessible === false
      )
      const style = flattenStyle(accessory.props.style)
      expect(style.width).toBe(20)
      expect(style.borderTopWidth).toBe(
        process.env.TEST_NATIVE_PLATFORM === 'android' ? 2 : 0
      )
      expect(style.pointerEvents).toBe('none')
      const marks = accessory.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'symbol-check'
      )
      expect(marks).toHaveLength(checked ? 1 : 0)
      if (checked)
        expect(flattenStyle(marks[0].props.style).height).toBeLessThanOrEqual(20)
      await act(async () => rendered.unmount())
    }
  )

  test('a narrow native choice stacks its custom icon, labels and accessory until it has room', async () => {
    const onLayout = vi.fn()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const rendered = await renderListItem(
        <ListItem
          native
          testID="narrow"
          onLayout={onLayout}
          width={80}
          title="Save"
          subTitle="Details"
          icon={() => <View width={16} height={16} />}
          checked={false}
          onPress={() => {}}
        />
      )
      const row = rendered.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === 'narrow'
      )
      const accessory = row.find(
        (node) => typeof node.type === 'string' && node.props['aria-hidden'] === true
      )
      for (const width of [80, 320, 80]) {
        await act(async () => row.props.onLayout({ nativeEvent: { layout: { width } } }))
        const layout = flattenStyle(row.props.style)
        expect(layout.flexDirection).toBe(width === 80 ? 'column' : 'row')
        expect(layout.flexWrap).toBe('nowrap')
        if (width === 80) {
          expect(layout.paddingStart ?? layout.paddingLeft).toBeLessThanOrEqual(4)
          expect(layout.alignItems).toBe('stretch')
        }
      }
      expect(onLayout).toHaveBeenCalledTimes(3)
      expect(flattenStyle(accessory.props.style)).toMatchObject({
        width: 20,
        flexShrink: 0,
        pointerEvents: 'none',
      })
      expect(accessory.props.accessible).toBe(false)
      await act(async () => rendered.unmount())
    } finally {
      warn.mockRestore()
    }
  })

  test('an oversized iOS row can scroll the full accessibility-size label without losing its action', async () => {
    const onLayout = vi.fn()
    const onPress = vi.fn()
    const viewport = vi.spyOn(Dimensions, 'get').mockReturnValue({
      width: 402,
      height: 874,
      scale: 3,
      fontScale: 3.571,
    })
    const rendered = await renderListItem(
      <ComponentContext.Provider largeText>
        <ListItem
          testID="enlarged"
          title="احفظ التغييرات التي أجريتها على إعدادات الإشعارات لجميع أعضاء الفريق"
          subTitle="Details"
          onLayout={onLayout}
          onPress={onPress}
        />
      </ComponentContext.Provider>
    )
    try {
      const row = () =>
        rendered.root.find(
          (node) => typeof node.type === 'string' && node.props.testID === 'enlarged'
        )
      const scrolls = () =>
        row().findAll((node) => (node.type as string) === 'ScrollView')
      const layout = (width: number, height: number) =>
        act(async () =>
          row().props.onLayout({ nativeEvent: { layout: { width, height } } })
        )
      await layout(80, 120)
      expect(scrolls()).toHaveLength(0)
      await layout(80, 1351)
      if (process.env.TEST_NATIVE_PLATFORM === 'ios') {
        expect(scrolls()).toHaveLength(1)
        expect(scrolls()[0].props.disableScrollViewPanResponder).toBe(true)
        expect(flattenStyle(row().props.style).maxHeight).toBe(874)
        await layout(80, 874)
        expect(scrolls()).toHaveLength(1)
        await layout(160, 874)
        expect(scrolls()).toHaveLength(1)
        await layout(240, 874)
        expect(scrolls()).toHaveLength(1)
      } else {
        expect(scrolls()).toHaveLength(0)
      }
      await act(async () => row().props.onClick(pressEvent()))
      expect(onPress).toHaveBeenCalledTimes(1)
      await layout(320, 280)
      expect(scrolls()).toHaveLength(0)
      expect(flattenStyle(row().props.style).maxHeight).toBeUndefined()
      expect(onLayout).toHaveBeenCalledTimes(
        process.env.TEST_NATIVE_PLATFORM === 'ios' ? 6 : 3
      )
    } finally {
      viewport.mockRestore()
      await act(async () => rendered.unmount())
    }
  })

  test('re-provides size and color to child icons', async () => {
    const iconProps: any[] = []

    const ProbeIcon = (props: any) => {
      iconProps.push(props)
      return <View testID="probe-icon" />
    }

    await renderListItem(
      <ListItem size="xl" color="#ff0000">
        <ListItem.Icon>
          <ProbeIcon />
        </ListItem.Icon>
        <ListItem.Text>Icon child</ListItem.Text>
      </ListItem>
    )

    expect(iconProps.at(-1)).toMatchObject({
      size: 20,
      color: '#ff0000',
    })
  })
})
