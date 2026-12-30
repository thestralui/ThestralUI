import { resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

type Values = Record<string, string | number>
type Tokens = Record<string, Values>

export interface ThemePack {
  path: string
  themes: Record<string, Values>
  tokens: Tokens
}

// Configs re-export the packs and can supply additional tokens. Keep distinct
// config data so a new theme or a changed config default gets scanned as well.
export async function shippedPacks() {
  const packs: ThemePack[] = []
  const add = (path: string, themes: ThemePack['themes'], tokens: Tokens) => {
    if (!themes || !tokens || !Object.keys(themes).length)
      throw Error(path + ' has no theme pack')
    if (
      !packs.some(
        (pack) =>
          isDeepStrictEqual(pack.themes, themes) && isDeepStrictEqual(pack.tokens, tokens)
      )
    ) {
      packs.push({ path, themes, tokens })
    }
  }
  for (const [generated, tokenModule] of [
    ['generated', 'tokens'],
    ['generated-v5', 'v5-tokens'],
    ['generated-v5-subtle', 'v5-tokens'],
  ]) {
    const path = 'packages/content/themes/src/' + generated + '.ts'
    const { themes } = await import(resolve(path))
    const { tokens } = await import(
      resolve('packages/content/themes/src/' + tokenModule + '.ts')
    )
    add(path, themes, tokens)
  }
  for (const name of ['v6', 'v5', 'v5-subtle']) {
    const path = 'packages/content/presets/src/' + name + '.ts'
    const config = await import(resolve(path))
    add(path, config.themes, config.tokens)
    add(path, config.defaultConfig.themes, config.defaultConfig.tokens)
  }
  return packs
}

export function themeValues(pack: ThemePack, name: string) {
  const values: Values = {}
  let current = ''
  for (const part of name.split('_')) {
    current = current ? current + '_' + part : part
    Object.assign(values, pack.themes[current])
  }
  return values
}

export function resolveToken(
  tokens: Tokens,
  domain: string,
  key: string,
  theme?: Values
) {
  const seen = new Set<string>()
  let values = theme && Object.hasOwn(theme, key) ? theme : tokens[domain]
  for (;;) {
    const site = (values === theme ? 'theme' : domain) + '.' + key
    if (seen.has(site)) throw Error('alias cycle at ' + site)
    seen.add(site)
    if (!values || !Object.hasOwn(values, key))
      throw Error('missing alias target ' + site)
    const value = values[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value !== 'string' || !value.trim())
      throw Error('invalid token value at ' + site)
    if (!value.startsWith('$')) return value
    const alias = value.slice(1)
    const dot = alias.indexOf('.')
    if (dot >= 0 && alias.slice(0, dot) !== domain)
      throw Error('wrong token domain for ' + value + ' in ' + domain)
    key = dot < 0 ? alias : alias.slice(dot + 1)
    values =
      dot < 0 && values === theme && theme && Object.hasOwn(theme, key)
        ? theme
        : tokens[domain]
  }
}
