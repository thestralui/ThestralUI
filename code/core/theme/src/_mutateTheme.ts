import { isServer } from '@thestralui/constants'
import { startTransition } from '@thestralui/start-transition'
import type { ThemeDefinition, ThemeParsed } from '@thestralui/web'
import {
  forceUpdateThemes,
  getConfig,
  getMutatedAutoVariableCSS,
  simpleHash,
  updateConfig,
} from '@thestralui/web'
import { getThemeCSSRules, getStyleNonce } from '@thestralui/web/internal-runtime'

type MutateThemeOptions = {
  mutationType: 'replace' | 'update' | 'add'
  insertCSS?: boolean
  avoidUpdate?: boolean
}

type PartialTheme = Partial<Record<keyof ThemeDefinition, any>>

export type MutateOneThemeProps = {
  name: string
  theme: PartialTheme
}

// need to name the batch in case the theme amount changes so it removes properly
type Batch = boolean | string

// more advanced helper used only internally in studio for now
export function mutateThemes({
  themes,
  batch,
  insertCSS = true,
  avoidUpdate,
}: Omit<MutateThemeOptions, 'mutationType'> & {
  themes: MutateOneThemeProps[] // if using batch, know that if you later on do addTheme/etc it will break things
  // batch is only useful if you know youre only ever going to change these themes using batch
  // aka only in studio as a preview mode
  batch?: Batch
}) {
  const allThemesProxied: Record<string, ThemeParsed> = {}
  const allThemesRaw: Record<string, ThemeParsed> = {}
  // An empty named batch still removes the themes previously published by it.
  if (isServer || (!themes.length && !(typeof batch === 'string' && batch)))
    return { themes: allThemesProxied, themesRaw: allThemesRaw, cssRules: [] }
  const change = getConfig().themeConfig.prepareThemes(
    themes,
    false,
    typeof batch === 'string' ? batch : undefined
  )
  for (const { name } of themes) {
    allThemesProxied[name] = change.expanded[name]
    allThemesRaw[name] = change.raw[name]
  }
  const cssRules = !avoidUpdate && insertCSS ? insertThemeCSS(allThemesRaw, batch) : []

  if (!avoidUpdate) startTransition(() => publishThemeChange(change))

  return {
    themes: allThemesProxied,
    themesRaw: allThemesRaw,
    cssRules,
  }
}

export function _mutateTheme(props: MutateThemeOptions & MutateOneThemeProps) {
  if (isServer) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Theme mutation is not supported on server side')
    }
    return
  }
  const config = getConfig()
  const { name: themeName, theme: themeIn, insertCSS, mutationType } = props

  if (process.env.NODE_ENV === 'development') {
    if (!config) {
      throw new Error('No config')
    }
    const theme = config.themes[props.name]

    if (mutationType !== 'add' && !theme) {
      throw new Error(
        `${mutationType === 'replace' ? 'Replace' : 'Update'} theme failed! Theme ${
          props.name
        } does not exist`
      )
    }
  }

  const change = config.themeConfig.prepareThemes(
    [{ name: themeName, theme: themeIn }],
    mutationType === 'update'
  )
  const theme: ThemeParsed = change.raw[themeName]
  const themeProxied: ThemeParsed = change.expanded[themeName]
  const response: {
    themeRaw: ThemeParsed
    theme: ThemeParsed
    cssRules: string[]
  } = {
    themeRaw: theme,
    theme: themeProxied,
    cssRules: [] as string[],
  }

  if (props.avoidUpdate) {
    return response
  }

  if (insertCSS) {
    response.cssRules = insertThemeCSS({
      [themeName]: theme,
    })
  }

  publishThemeChange(change)

  return response
}

// The initial stylesheet remains mounted when a theme is replaced. Retain
// the original table for each config, even across silent and repeated edits.
// Never publish CSS reset values into the theme data read by components.
const initialThemes = new WeakMap<object, Record<string, ThemeParsed>>()

function originalThemes(config: ReturnType<typeof getConfig>) {
  let themes = initialThemes.get(config)
  if (!themes) {
    themes = config.themes
    initialThemes.set(config, themes)
  }
  return themes
}

function publishThemeChange(change: { commit(): void }) {
  if (process.env.THESTRALUI_TARGET === 'web') originalThemes(getConfig())
  change.commit()
  // Refresh the grammar snapshot once, after replacing the whole table.
  updateConfig('themes', {})
  forceUpdateThemes()
}

function insertThemeCSS(themes: Record<string, PartialTheme>, batch: Batch = false) {
  if (process.env.THESTRALUI_TARGET !== 'web') {
    return []
  }

  const config = getConfig()
  const original = originalThemes(config)
  const cssRules: string[] = []

  for (const themeName in themes) {
    const theme = themes[themeName]

    const rules = getThemeCSSRules({
      config,
      themeName,
      names: [themeName],
      hasDarkLight: true,
      theme,
      // Use mutated variable creator which starts from high index to avoid conflicts
      useMutatedVariables: true,
    })

    // Omission alone would expose the old declaration at equal specificity.
    // Restore CSS inheritance for removed keys in both explicit and automatic
    // color-scheme selectors, leaving any contrast or selection rules intact.
    let resets = ''
    for (const key of Object.keys(original[themeName] ?? {})) {
      if (!(key in theme)) {
        const prefix = process.env.THESTRALUI_CSS_VARIABLE_PREFIX || ''
        resets += `--${prefix}${simpleHash(key, 40)}:inherit;`
      }
    }
    if (resets) {
      for (let i = 0; i < rules.length; i++) {
        const rule = rules[i]
        if (i !== 0 && !rule.startsWith('@media(prefers-color-scheme:')) continue
        const start = rule.lastIndexOf('{') + 1
        rules[i] = rule.slice(0, start) + resets + rule.slice(start)
      }
    }
    cssRules.push(...rules)

    if (!batch) {
      updateStyle(`t_theme_style_${themeName}`, rules)
    }
  }

  // output all mutated auto variables because updateStyle replaces the element
  const mutatedAutoVariableCSS = getMutatedAutoVariableCSS()
  if (mutatedAutoVariableCSS) {
    const autoVarCSS = `:root{${mutatedAutoVariableCSS}}`
    updateStyle(`t_mutate_vars`, [autoVarCSS])
  }

  if (batch) {
    // Preserve boundaries between names, including names containing separators.
    const id =
      typeof batch === 'string' ? batch : 'batch:' + JSON.stringify(Object.keys(themes))
    updateStyle(`t_theme_style_${id}`, cssRules)
  }

  return cssRules
}

function updateStyle(id: string, rules: string[]) {
  if (typeof document === 'undefined') return
  const existing = document.getElementById(id)
  const style = document.createElement('style')
  style.id = id
  if (getStyleNonce()) style.nonce = getStyleNonce()
  const css = rules.join('\n')
  const layer = process.env.THESTRALUI_CSS_LAYER
  style.textContent = layer && css ? `@layer ${layer} {\n${css}\n}` : css
  document.head.appendChild(style)
  if (existing) {
    existing.parentElement?.removeChild(existing)
  }
}
