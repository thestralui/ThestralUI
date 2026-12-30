import { a11y } from './glassNativeFixture'
import { render, act } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Surface } from 'thestralui'
import { expect, test } from 'vitest'

for (const syntax of ['object', 'string'] as const) {
  test.each(['light', 'dark'] as const)(
    `high contrast %s borders survive hover and press with ${syntax} styles`,
    async (scheme) => {
      const config = createThestralUI({
        ...defaultConfig,
        shorthands: { ...defaultConfig.shorthands, edgeInk: 'borderColor' },
        settings: { ...defaultConfig.settings, styleValueSyntax: syntax },
      })
      a11y.contrastInitial = Promise.resolve(false)
      const override =
        syntax === 'object'
          ? { hover: '#123456', press: '#abcdef' }
          : 'hover:#123456 press:#abcdef'
      const page = render(
        <ThestralUIProvider config={config} defaultTheme={scheme}>
          <Surface outlined interactive testID="base" />
          <Surface outlined interactive forceStyle="hover" testID="hover" />
          <Surface outlined interactive forceStyle="press" testID="press" />
          <Surface
            outlined
            interactive
            forceStyle="press"
            borderColor={override}
            testID="custom"
          />
          <Surface
            outlined
            interactive
            forceStyle="press"
            testID="shorthand"
            {...{ edgeInk: override }}
          />
        </ThestralUIProvider>
      )
      const ink = (id: string) => {
        const style = Object.assign(
          {},
          ...[page.getByTestId(id).props.style].flat(Infinity)
        )
        const color = style.borderTopColor ?? style.borderColor
        return color?.dynamic?.[scheme] ?? color
      }
      await act(async () => {
        a11y.contrastEvents.get(a11y.contrastEvent)!(true)
      })
      expect(ink('base')).toBe(config.themes[scheme].color.val)
      expect.soft(ink('hover')).toBe(ink('base'))
      expect.soft(ink('press')).toBe(ink('base'))
      expect(ink('custom')).toBe('#abcdef')
      expect(ink('shorthand')).toBe('#abcdef')
      await act(async () => {
        a11y.contrastEvents.get(a11y.contrastEvent)!(false)
      })
      expect(ink('hover')).toBe(config.themes[scheme]['border-color-hover'].val)
      expect(ink('press')).toBe(config.themes[scheme]['border-color-press'].val)
    }
  )
}
