// Each invocation gets a fresh runtime. Creating a second config in the same
// process would carry the first config's auto variables into its stylesheet.
import { resolve } from 'node:path'
import { createRequire } from 'node:module'

const load = createRequire(resolve('package.json'))
const { createThestralUI, getThemeClassNames } = load('thestralui/styling')
const [mode, source] = process.argv.slice(2)
if (mode === 'artifact') {
  const loaded = load(source)
  const config = loaded.default ?? loaded.config
  process.stdout.write((config.getCSS ? config : createThestralUI(config)).getCSS())
} else {
  const edition = load('thestralui/presets/' + source)
  const input = { ...edition.defaultConfig, themes: edition.themes }
  const nativeFace = 'ThestralUINativeOnlyFaceCanary'
  input.fonts = {
    ...input.fonts,
    body: { ...input.fonts.body, face: { 400: { normal: nativeFace } } },
  }
  const config = createThestralUI(input)
  const css = config.getCSS()
  if (!css || !Object.keys(config.themes).length) throw Error('Empty web configuration')
  if (mode === 'layer') {
    process.stdout.write(css)
  } else {
    type Variable = { val: string | number; variable: string; needsPx?: boolean }
    function values(vars: Record<string, Variable>, dimension = false) {
      return Object.fromEntries(
        Object.entries(vars).map(([, v]) => [
          v.variable.slice(4, -1),
          String(v.val) +
            (typeof v.val === 'number' && (v.needsPx || dimension) ? 'px' : ''),
        ])
      )
    }
    const lengths = new Set(
      'size space radius width minWidth maxWidth inlineSize minInlineSize maxInlineSize flexBasis borderWidth outlineWidth outlineOffset perspective'.split(
        ' '
      )
    )
    const tokens = Object.assign(
      {},
      ...Object.entries(config.tokens).map(([category, group]) =>
        values(group as Record<string, Variable>, lengths.has(category))
      )
    )
    const themes: Record<string, ReturnType<typeof values>> = {}
    const classes: Record<string, { explicit: string; system: string }> = {}
    for (const [name, vars] of Object.entries(config.themes)) {
      themes[name] = values(vars as Record<string, Variable>)
      classes[name] = {
        explicit: getThemeClassNames(name, false, true),
        system: getThemeClassNames(name, false, false),
      }
    }
    if (!JSON.stringify(config.fontsParsed.body.face).includes(nativeFace))
      throw Error('Native face probe was not registered')
    process.stdout.write(JSON.stringify({ css, tokens, themes, classes, nativeFace }))
  }
}
