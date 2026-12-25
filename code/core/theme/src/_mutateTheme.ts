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

function publishThemeChange(change: { commit(): void }) {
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
  let cssRules: string[] = []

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

    cssRules = [...cssRules, ...rules]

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
    const id =
      typeof batch === 'string' ? batch : simpleHash(Object.keys(themes).join(''))
    updateStyle(`t_theme_style_${id}`, cssRules)
  }

  return cssRules
}

function updateStyle(id: string, rules: string[]) {
  const existing = document.querySelector(`#${id}`)
  const style = document.createElement('style')
  style.id = id
  if (getStyleNonce()) style.nonce = getStyleNonce()
  style.appendChild(document.createTextNode(rules.join('\n')))
  document.head.appendChild(style)
  if (existing) {
    existing.parentElement?.removeChild(existing)
  }
}
