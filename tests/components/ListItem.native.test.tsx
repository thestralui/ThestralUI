/// <reference path="./fixtureTypes.d.ts" />
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ComponentContext,
  ThestralUIProvider,
  View,
  createFont,
  createThestralUI,
} from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { useContext } from 'react'
import { Dimensions } from 'react-native'
import { ListItem, ListItemAccessoryContext } from 'thestralui'
import TestRenderer, { act } from 'react-test-renderer'
import { describe, expect, test, vi } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
}))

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
  test('iOS custom accessories keep the system title and row insets unless authored', async () => {
    if (process.env.TEST_NATIVE_PLATFORM === 'android') return
    function RowIcon() {
      const isAccessory = useContext(ListItemAccessoryContext)
      return <View testID={isAccessory ? 'accessory' : 'icon'} width={16} />
    }
    const rendered = await renderListItem(
      <>
        <ListItem testID="trailing" title="Saved" iconAfter={<RowIcon />} />
        <ListItem
          testID="leading"
          icon={<RowIcon />}
          title="Unread"
          fontSize={19}
          paddingBlock={8}
          minHeight={60}
        />
        <ListItem testID="compact" size="sm" title="Notes" iconAfter={<View />} />
      </>
    )
    try {
      const row = (id: string) =>
        rendered.root.find(
          (node) => typeof node.type === 'string' && node.props.testID === id
        )
      const title = (id: string) =>
        flattenStyle(row(id).find((node) => isNativeHost(node, 'Text')).props.style)
      expect(row('trailing').findByProps({ testID: 'accessory' })).toBeDefined()
      expect(row('leading').findByProps({ testID: 'icon' })).toBeDefined()
      expect(flattenStyle(row('trailing').props.style)).toMatchObject({
        minHeight: 44,
        paddingTop: 15,
        paddingBottom: 15,
      })
      expect(title('trailing')).toMatchObject({
        fontFamily: 'System',
        fontSize: 17,
        lineHeight: 22,
      })
      expect(flattenStyle(row('leading').props.style)).toMatchObject({
        minHeight: 60,
        paddingTop: 8,
        paddingBottom: 8,
      })
      expect(title('leading').fontSize).toBe(19)
      expect(title('compact').fontSize).not.toBe(17)
    } finally {
      await act(async () => rendered.unmount())
    }
  })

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

  test('an oversized row can scroll the full accessibility-size label without losing its action', async () => {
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
      await layout(80, 760)
      expect(scrolls()).toHaveLength(0)
      await layout(80, 1080)
      expect(scrolls()).toHaveLength(1)
      expect(scrolls()[0].props.disableScrollViewPanResponder).toBe(true)
      expect(scrolls()[0].props.nestedScrollEnabled).toBe(true)
      expect(flattenStyle(row().props.style).maxHeight).toBe(874)
      for (const width of [80, 160, 240]) {
        await layout(width, 874)
        expect(scrolls()).toHaveLength(1)
        expect(onLayout).toHaveBeenLastCalledWith({
          nativeEvent: { layout: { width, height: 874 } },
        })
      }
      await act(async () => row().props.onClick(pressEvent()))
      expect(onPress).toHaveBeenCalledTimes(1)
      await layout(320, 280)
      expect(scrolls()).toHaveLength(0)
      expect(flattenStyle(row().props.style).maxHeight).toBeUndefined()
      expect(onLayout).toHaveBeenCalledTimes(6)
    } finally {
      viewport.mockRestore()
      await act(async () => rendered.unmount())
    }
  })

  test('scrolling Android rows keep both labels unless the caller supplies a name', async () => {
    const viewport = vi.spyOn(Dimensions, 'get').mockReturnValue({
      width: 412,
      height: 800,
      scale: 2,
      fontScale: 2,
    })
    const title = 'Änderungen der Benachrichtigungseinstellungen speichern'
    const common = { title, subTitle: 'Details', onPress: vi.fn() }
    const rendered = await renderListItem(
      <ComponentContext.Provider largeText>
        <ListItem {...common} testID="derived" />
        <ListItem {...common} testID="named" accessibilityLabel="Settings" />
        <ListItem {...common} testID="aria-named" aria-label="Custom" />
        <ListItem {...common} testID="reference" accessibilityLabelledBy="heading" />
        <ListItem {...common} testID="aria-reference" aria-labelledby="heading" />
        <ListItem {...common} testID="static" onPress={undefined} />
      </ComponentContext.Provider>
    )
    try {
      const host = (id: string) =>
        rendered.root.find(
          (node) => typeof node.type === 'string' && node.props.testID === id
        )
      const name = (id: string) => {
        const props = host(id).props
        return props.accessibilityLabel ?? props['aria-label']
      }
      // A plain pressable already derives its name from the inline text.
      expect(name('derived')).toBe(`${title} Details`)
      await act(async () => {
        for (const id of [
          'derived',
          'named',
          'aria-named',
          'reference',
          'aria-reference',
          'static',
        ]) {
          host(id).props.onLayout({
            nativeEvent: { layout: { width: 80, height: 1080 } },
          })
        }
      })
      expect(name('derived')).toBe(
        process.env.TEST_NATIVE_PLATFORM === 'android' ? `${title}, Details` : undefined
      )
      expect(name('named')).toBe('Settings')
      expect(name('aria-named')).toBe('Custom')
      expect(name('reference')).toBeUndefined()
      expect(name('aria-reference')).toBeUndefined()
      expect(name('static')).toBeUndefined()
      await act(async () =>
        host('derived').props.onLayout({
          nativeEvent: { layout: { width: 320, height: 280 } },
        })
      )
      expect(name('derived')).toBe(`${title} Details`)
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
