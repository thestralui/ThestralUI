import config from '../../packages/thestralui/thestralui.config'
import { discoverSkins } from './manifests'
import type { SkinManifest } from './types'

export const skins: Record<string, SkinManifest> = Object.fromEntries(
  (await discoverSkins())
    .filter(({ file }) => file.endsWith('.tsx'))
    .map(({ base, manifest }) => [base, manifest])
)

// Print the resolved token values for reviewing changes to the skin catalog.
export function resolveSkinTokens(scheme: 'light' | 'dark') {
  const theme: Record<string, unknown> = config.themes[scheme]
  return Object.fromEntries(
    Object.entries(skins).map(([name, skin]) => [
      name,
      Object.fromEntries(
        (skin.tokens ?? []).map((token) => {
          const value = theme[token]
          if (value === undefined)
            throw Error(name + ' requires ' + token + ' in ' + scheme)
          return [token, value]
        })
      ),
    ])
  )
}

if (import.meta.main) {
  console.log(
    JSON.stringify(
      {
        light: resolveSkinTokens('light'),
        dark: resolveSkinTokens('dark'),
      },
      null,
      2
    )
  )
}
