import '@testing-library/jest-dom'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, Theme, createThestralUI } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const base = getDefaultThestralUIConfig()

// the site model: the document element carries the scheme class (the v6 config
// default), so the root theme defers to it and server output stays neutral.
// a root that owns its class instead (isSubtreeRoot, or addThemeClassName unset)
// takes the forceClassName path, covered by the last test here.
const conf = createThestralUI({
  ...base,
  settings: { ...base.settings, addThemeClassName: 'html' },
  themes: {
    ...base.themes,
    light_blue: { background: 'lightblue', color: 'navy' },
    light_blue_Button: { background: 'skyblue', color: 'navy' },
    dark_blue_Button: { background: 'navy', color: 'skyblue' },
  },
})

// the server does not know the reader's scheme, so it renders under a guessed
// root theme. a scheme-qualified class like t_light_blue outranks the root
// class the blocking scheme script sets on <html>, so an inherited scheme must
// never produce one: the markup has to read correctly under either root.
function themeClasses(ui: React.ReactElement) {
  const { container } = render(
    <ThestralUIProvider config={conf} defaultTheme="light">
      {ui}
    </ThestralUIProvider>
  )
  return [...container.querySelectorAll('span')].map((el) => el.className)
}

const flat = (classes: string[]) => classes.join(' ').split(/\s+/).filter(Boolean)

describe('theme classes under a server-guessed scheme', () => {
  it('a bare name inherits the scheme and stays scheme-relative', () => {
    const classes = flat(themeClasses(<Theme name="blue">x</Theme>))
    expect(classes).toContain('t_blue')
    expect(classes).not.toContain('t_light_blue')
    expect(classes).not.toContain('t_light')
  })

  it('an explicitly scheme-named theme pins its scheme', () => {
    const classes = flat(themeClasses(<Theme name="light_blue">x</Theme>))
    expect(classes).toContain('t_light_blue')
  })

  it('a bare scheme name pins the scheme it names', () => {
    const classes = flat(themeClasses(<Theme name="light">x</Theme>))
    expect(classes).toContain('t_light')
  })

  it('pinning is cumulative through descendants', () => {
    const classes = flat(
      themeClasses(
        <Theme name="dark_blue">
          <Theme name="Button">x</Theme>
        </Theme>
      )
    )
    expect(classes).toContain('t_dark_blue')
    expect(classes).toContain('t_dark_blue_Button')
  })

  it('an inherited scheme stays relative all the way down', () => {
    const classes = flat(
      themeClasses(
        <Theme name="blue">
          <Theme name="Button">x</Theme>
        </Theme>
      )
    )
    expect(classes).toContain('t_blue_Button')
    expect(classes).not.toContain('t_light_blue_Button')
    expect(classes).not.toContain('t_light_blue')
  })

  it('pins even when the name resolves to the one the parent already has', () => {
    // resolveThemeName returns null for a name that lands on the parent's own
    // name, so validity has to be read from the authored name itself
    const classes = flat(
      themeClasses(
        <Theme name="light_blue">
          <Theme name="light_blue">x</Theme>
        </Theme>
      )
    )
    expect(classes).toContain('t_light_blue')
  })

  it('a scheme-named theme that does not exist pins nothing', () => {
    const classes = flat(themeClasses(<Theme name="light_missing">x</Theme>))
    expect(classes).not.toContain('t_light_missing')
    expect(classes).not.toContain('t_light')
  })

  it('naming the scheme the parent only inherited gets its own scope', () => {
    // resolves to the same name its parent already has, but this node is the
    // one that pins, so it needs its own state and its own classes
    const classes = flat(
      themeClasses(
        <Theme name="blue">
          <Theme name="light_blue">x</Theme>
        </Theme>
      )
    )
    expect(classes).toContain('t_blue')
    expect(classes).toContain('t_light_blue')
  })

  it('pinning follows the authored name in both directions', () => {
    function App({ inner }: { inner: string }) {
      return (
        <ThestralUIProvider config={conf} defaultTheme="light">
          <Theme name="blue">
            <Theme name={inner}>
              <Theme name="Button">x</Theme>
            </Theme>
          </Theme>
        </ThestralUIProvider>
      )
    }
    const { container, rerender } = render(<App inner="light_blue" />)
    const read = () =>
      flat([...container.querySelectorAll('span')].map((el) => el.className))

    expect(read()).toContain('t_light_blue')
    expect(read()).toContain('t_light_blue_Button')

    // back to a bare name: nothing pins any more, so neither may the descendants
    rerender(<App inner="blue" />)
    expect(read()).not.toContain('t_light_blue')
    expect(read()).not.toContain('t_light_blue_Button')
    expect(read()).toContain('t_blue_Button')

    rerender(<App inner="light_blue" />)
    expect(read()).toContain('t_light_blue_Button')
  })

  it('a subtree root keeps its own scheme classes', () => {
    // nothing above a subtree root carries a theme class, so its scheme has to
    // survive: a dark subtree inside a light document stays dark
    const { container } = render(
      <ThestralUIProvider config={conf} defaultTheme="dark" isSubtreeRoot>
        <Theme name="blue">x</Theme>
      </ThestralUIProvider>
    )
    const classes = flat(
      [...container.querySelectorAll('span')].map((el) => el.className)
    )
    expect(classes).toContain('t_dark')
    expect(classes).toContain('t_dark_blue')
  })
})

describe('server paint before hydration', () => {
  for (const placement of ['html', 'body'] as const) {
    it(`leaves the ${placement} scheme to the generated media rules`, () => {
      const config = createThestralUI({
        ...base,
        themes: { ...base.themes, light_blue: { color: 'navy' } },
        settings: { ...base.settings, addThemeClassName: placement },
      })
      const css = config.getCSS()
      for (const scheme of ['light', 'dark'] as const) {
        expect(css).toContain(`@media(prefers-color-scheme:${scheme})`)
        const markup = renderToString(
          <ThestralUIProvider config={config} defaultTheme={scheme} disableInjectCSS>
            <Theme name="blue">Inbox</Theme>
          </ThestralUIProvider>
        )
        expect(markup).toContain('t_blue')
        expect(markup).not.toMatch(/\bt_(light|dark)\b/)
      }
    })
  }

  it('still paints a custom palette or a scheme with no media fallback', () => {
    for (const [name, useMedia] of [
      ['blue', true],
      ['dark', false],
    ] as const) {
      const config = createThestralUI({
        ...base,
        themes: { ...base.themes, blue: { color: 'blue' } },
        settings: {
          ...base.settings,
          addThemeClassName: 'html',
          shouldAddPrefersColorThemes: useMedia,
        },
      })
      const markup = renderToString(
        <ThestralUIProvider config={config} defaultTheme={name} disableInjectCSS>
          Inbox
        </ThestralUIProvider>
      )
      expect(markup).toContain(`t_${name}`)
    }
  })
})
