import { defaultConfig as v6 } from 'thestralui/presets/v6'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import TestRenderer, { act } from 'react-test-renderer'
import { Button, Input } from 'thestralui'
import { describe, expect, test } from 'vitest'
import { isNativeHost } from './nativeRendererHost'

const config = createThestralUI(v6)

function flattenStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle))
  }
  return (style as Record<string, unknown>) || {}
}

async function renderDefaultControls() {
  let rendered: TestRenderer.ReactTestRenderer | null = null

  await act(async () => {
    rendered = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Button>Save</Button>
        <Input accessibilityLabel="Name" />
      </ThestralUIProvider>
    )
  })

  return rendered!
}

describe('v6 default component size on native', () => {
  test('keeps Tailwind numeric tokens', () => {
    expect({
      size4: config.tokensParsed.size['4'].val,
      space4: config.tokensParsed.space['4'].val,
    }).toEqual({
      size4: 16,
      space4: 16,
    })
  })

  test('an enlarged field grows above its target and an unsized field keeps its authored frame', async () => {
    let tree!: TestRenderer.ReactTestRenderer
    await act(async () => {
      tree = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme="light">
          <Input testID="large" fontSize={41} minHeight="web:44px" allowFontScaling />
          <Input testID="unsized" size={false} height={23} />
          <Input testID="lines" multiline rows={3} fontSize={32} lineHeight="40px" />
        </ThestralUIProvider>
      )
    })
    const field = (id: string) =>
      tree.root.find((node) => typeof node.type === 'string' && node.props.testID === id)
    const minimum = process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
    const enlarged = field('large')
    const largeStyle = flattenStyle(enlarged.props.style)
    expect(enlarged.props.allowFontScaling).toBe(true)
    expect(largeStyle).toMatchObject({ fontSize: 41, minHeight: minimum })
    expect(largeStyle.height).toBeUndefined()
    expect(largeStyle.maxHeight).toBeUndefined()
    expect(flattenStyle(field('unsized').props.style)).toMatchObject({ height: 23 })
    expect(flattenStyle(field('unsized').props.style).minHeight).toBeUndefined()
    expect(flattenStyle(field('lines').props.style).height).toBe(120)
    await act(async () => tree.unmount())
  })

  test('renders usable Button and Input geometry around the default type', async () => {
    const rendered = await renderDefaultControls()
    const button = rendered.root.find(
      (node) => isNativeHost(node, 'View') && node.props.role === 'button'
    )
    const buttonText = rendered.root.find(
      (node) => isNativeHost(node, 'Text') && node.props.children === 'Save'
    )
    const input = rendered.root.find(
      (node) =>
        node.props.accessibilityLabel === 'Name' &&
        typeof flattenStyle(node.props.style).fontSize === 'number'
    )
    const buttonStyle = flattenStyle(button.props.style)
    const buttonTextStyle = flattenStyle(buttonText.props.style)
    const inputStyle = flattenStyle(input.props.style)

    const minimum = process.env.TEST_NATIVE_PLATFORM === 'android' ? 48 : 44
    expect(inputStyle).toMatchObject({ minWidth: minimum, minHeight: minimum })
    // the default named size (md) never sets a height: line-height plus padding
    expect({
      buttonHeight: buttonStyle.height,
      buttonPadding: buttonStyle.paddingStart,
      buttonPaddingBlock: buttonStyle.paddingTop,
      buttonRadius: buttonStyle.borderTopLeftRadius,
      buttonFontSize: buttonTextStyle.fontSize,
      buttonLineHeight: buttonTextStyle.lineHeight,
      inputHeight: inputStyle.height,
      inputPadding: inputStyle.paddingStart,
      inputPaddingBlock: inputStyle.paddingTop,
      inputRadius: inputStyle.borderTopLeftRadius,
      inputFontSize: inputStyle.fontSize,
      inputLineHeight: inputStyle.lineHeight,
    }).toEqual({
      buttonHeight: undefined,
      buttonPadding: 16,
      buttonPaddingBlock: 8,
      buttonRadius: 6,
      buttonFontSize: 14,
      buttonLineHeight: 20,
      inputHeight: undefined,
      inputPadding: 16,
      inputPaddingBlock: 8,
      inputRadius: 6,
      inputFontSize: 14,
      inputLineHeight: undefined,
    })
  })
})
