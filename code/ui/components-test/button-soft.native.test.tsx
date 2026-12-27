import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import TestRenderer, { act } from 'react-test-renderer'
import { Button } from 'thestralui'
import { expect, test } from 'vitest'
import { paintedColor } from './nativePaint'

const config = createThestralUI(defaultConfig)
const hostNodes = (tree: TestRenderer.ReactTestRenderer, type: string) =>
  tree.root.findAll((node) => node.type === type)
const hostStyle = (node: TestRenderer.ReactTestInstance) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test.each(['light', 'dark'] as const)(
  'soft Button follows the %s palette',
  async (scheme) => {
    const theme = defaultConfig.themes[`${scheme}_level2`]
    let rendered!: TestRenderer.ReactTestRenderer
    await act(async () => {
      rendered = TestRenderer.create(
        <ThestralUIProvider config={config} defaultTheme={scheme}>
          <Button variant="soft" size="lg">
            Explore all
          </Button>
          <Button variant="soft" disabled>
            <Button.Text>Unavailable</Button.Text>
          </Button>
        </ThestralUIProvider>
      )
    })

    const [enabled, disabled] = hostNodes(rendered, 'View')
      .filter((node) => node.props.role === 'button')
      .map(hostStyle)
    expect(enabled).toMatchObject({
      width: '100%',
      borderTopWidth: 1,
    })
    expect(paintedColor(enabled.borderTopColor, scheme)).toBe(theme['border-color'])
    expect(paintedColor(enabled.backgroundColor, scheme)).toBe(theme.background)
    expect(paintedColor(disabled.borderTopColor, scheme)).toBe(
      theme['border-color-disabled']
    )
    expect(paintedColor(disabled.backgroundColor, scheme)).not.toBe(
      paintedColor(enabled.backgroundColor, scheme)
    )
    expect(disabled.opacity).toBe(1)
    const texts = hostNodes(rendered, 'Text').map(hostStyle)
    expect(texts.map((style) => style.fontWeight)).toEqual([400, 400])
    expect(paintedColor(texts[1].color, scheme)).toBe(theme['placeholder-color'])
    await act(async () => rendered.unmount())
  }
)
