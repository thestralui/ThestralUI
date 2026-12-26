import { ThemeUpdate } from '@thestralui/web/theme-update'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  ThestralUIProvider,
  Theme,
  View,
  useTheme,
  getCSSStylesAtomic,
  insertStyleRules,
} from '@thestralui/core'
import { createRoot } from 'react-dom/client'
import { createPortal, flushSync } from 'react-dom'

function configure(mode: string, alternate = false) {
  const base = getDefaultThestralUIConfig('web')
  const name =
    mode === 'html' || mode === 'iframe'
      ? 'html'
      : mode === 'local'
        ? false
        : mode === 'body' || mode === 'owners' || mode === 'toggle'
          ? 'body'
          : undefined
  return createThestralUI({
    ...base,
    settings: {
      ...base.settings,
      addThemeClassName: name as 'html' | 'body' | false | undefined,
      ...(mode === 'html' && { shouldAddPrefersColorThemes: false }),
      defaultFont: alternate ? 'heading' : 'body',
    },
    themes: {
      ...base.themes,
      light: { ...base.themes.light, background: '#fcfaf8', color: '#123456' },
      dark: { ...base.themes.dark, background: '#041123', color: '#fedcba' },
      archive: { background: alternate ? '#339933' : '#ab2244', color: 'white' },
      light_ocean: { background: '#005599', color: 'blue' },
      light_forest: { background: '#117744', color: 'green' },
    },
    highContrastThemes: { light: { background: '#f0ff00', color: '#000000' } },
  })
}
function Probe() {
  const current = useTheme()
  return (
    <span id="raw" style={{ background: 'var(--background)' }}>
      {current.background?.val}
    </span>
  )
}
function mount(doc: Document = document) {
  return createRoot(doc.body.appendChild(doc.createElement('main')))
}
export function show(mode: string) {
  const config = configure(mode)
  const doc =
    mode === 'iframe'
      ? document.body.appendChild(document.createElement('iframe')).contentDocument!
      : document
  const root = mount(doc)
  const theme =
    mode === 'html' || mode === 'multiple'
      ? 'archive'
      : ['owners', 'local', 'iframe', 'scheme', 'body'].includes(mode)
        ? 'dark'
        : 'light'
  const transition = getCSSStylesAtomic({ transition: 'opacity 2s' })[0]
  if (mode === 'motion') insertStyleRules({ [transition[2]]: transition })
  const render = (sub = false) =>
    flushSync(() =>
      root.render(
        <ThestralUIProvider
          {...(mode !== 'implicit' && { config })}
          isSubtreeRoot={sub}
          defaultTheme={theme}
          className="site-root"
        >
          <Probe />
          <input id="editor" defaultValue="Text" />
          {mode === 'markup' && (
            <>
              <Theme name="dark" className="night">
                <div id="caption">Custom</div>
              </Theme>
              <details id="details">
                <Theme name="dark">
                  <summary>Details</summary>
                </Theme>
                Example
              </details>
              <fieldset>
                <Theme name="dark">
                  <legend>Departure time</legend>
                </Theme>
                <input aria-label="Time" />
              </fieldset>
              <Theme name="dark" contain>
                <div id="box" style={{ height: 30 }}>
                  Bounded
                </div>
              </Theme>
              <Theme name="dark" shallow>
                <div id="surface" style={{ background: 'var(--background)' }}>
                  <span id="inner" style={{ background: 'var(--background)' }}>
                    Local
                  </span>
                </div>
              </Theme>
            </>
          )}
          {mode === 'rules' && (
            <>
              <Theme name="dark">
                <Theme name="light">
                  <View
                    id="facet"
                    width={70}
                    height={20}
                    backgroundColor="teal dark:orange"
                  />
                  <ThemeUpdate {...{ background: 'rgb(0,128,128) dark:rgb(218,88,8)' }}>
                    <div id="near" style={{ background: 'var(--background)' }}>
                      Closest scheme
                    </div>
                  </ThemeUpdate>
                </Theme>
              </Theme>
              <Theme name={'ocean' as React.ComponentProps<typeof Theme>['name']}>
                <Theme name={'forest' as React.ComponentProps<typeof Theme>['name']}>
                  <ThemeUpdate {...{ background: 'rgb(0,128,128) ocean:rgb(218,88,8)' }}>
                    <div id="family" style={{ background: 'var(--background)' }}>
                      Closest palette
                    </div>
                  </ThemeUpdate>
                </Theme>
              </Theme>
              <ThemeUpdate {...{ background: 'rgb(0,128,128) dark:rgb(218,88,8)' }}>
                <div id="pin" style={{ background: 'var(--background)' }}>
                  Pinned light
                </div>
              </ThemeUpdate>
            </>
          )}
          {mode === 'facets' && (
            <>
              <View group="plane" id="outer" width={220} height={90} padding={25}>
                <View group="plane" width={140} height={30}>
                  <View
                    id="nearby"
                    backgroundColor="teal group-hover/plane:orange"
                    width={80}
                    height={30}
                  />
                </View>
                {createPortal(
                  <View
                    id="remote"
                    width={90}
                    height={25}
                    backgroundColor="teal group-hover/plane:orange"
                  />,
                  document.body
                )}
              </View>
              <View id="contact" pointerEvents="box-only">
                <View pointerEvents="box-none">
                  <button id="captured" type="button">
                    Inner
                  </button>
                </View>
              </View>
              <View id="inlinebox" disableClassName pointerEvents="box-only">
                <button type="button" id="inline-control">
                  Nested
                </button>
              </View>
              <View id="none" disableClassName pointerEvents="box-none">
                <button type="button" id="free">
                  Free
                </button>
              </View>
              <View
                id="action"
                onPress={() => {}}
                disableClassName
                backgroundColor="teal focus:orange"
              >
                <input id="field" aria-label="Entry" />
              </View>
            </>
          )}
          {mode === 'motion' && (
            <div id="motion" className={'is_View ' + transition[2]}>
              Animated view
            </div>
          )}
        </ThestralUIProvider>
      )
    )
  render()
  if (mode === 'toggle') {
    const input = document.querySelector<HTMLInputElement>('#editor')!
    input.value = 'Updated'
    render(true)
  }
  if (mode === 'owners' || mode === 'multiple') {
    const next = mode === 'owners' ? config : configure(mode, true)
    const second = mount()
    flushSync(() =>
      second.render(
        <ThestralUIProvider config={next} defaultTheme={theme}>
          <div id="second" style={{ background: 'var(--background)' }}>
            Second
          </div>
        </ThestralUIProvider>
      )
    )
    if (mode === 'owners') flushSync(() => root.unmount())
  }
}
