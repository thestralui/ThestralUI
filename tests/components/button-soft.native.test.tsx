import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import TestRenderer, { act } from 'react-test-renderer'
import { Button } from 'thestralui'
import { expect, test } from 'vitest'
import { paintedStyle } from './nativePaint'

const config = createThestralUI(defaultConfig)
const hostNodes = (tree: TestRenderer.ReactTestRenderer, type: string) =>
  tree.root.findAll((node) => node.type === type)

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

    const hostStyle = (node: TestRenderer.ReactTestInstance) =>
      paintedStyle(node.props.style, scheme)
    const [enabled, disabled] = hostNodes(rendered, 'View')
      .filter((node) => node.props.role === 'button')
      .map(hostStyle)
    expect(enabled).toMatchObject({
      width: '100%',
      borderTopWidth: 1,
      borderTopColor: theme['border-color'],
      backgroundColor: theme.background,
    })
    expect(disabled.borderTopColor).toBe(theme['border-color-disabled'])
    expect(disabled.backgroundColor).not.toBe(enabled.backgroundColor)
    expect(disabled.opacity).toBe(1)
    const texts = hostNodes(rendered, 'Text').map(hostStyle)
    expect(texts.map((style) => style.fontWeight)).toEqual([400, 400])
    expect(texts[1].color).toBe(theme['placeholder-color'])
    await act(async () => rendered.unmount())
  }
)
