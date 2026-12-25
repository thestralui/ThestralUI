import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, View, createFont, createThestralUI } from '@thestralui/core'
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

  test('a narrow native choice with a custom icon can wrap its labels and accessory', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const rendered = await renderListItem(
        <ListItem
          native
          testID="narrow"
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
      expect(flattenStyle(row.props.style)).toMatchObject({ width: 80, flexWrap: 'wrap' })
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
