import type { MediaQueryObject } from './schema'
import { serializeMediaQuery } from './media'

export type ConfigRevisionPart =
  | 'media'
  | 'themeNames'
  | 'themeVariables'
  | 'tokens'
  | 'fonts'
  | 'shorthands'

export type ConfigRevisionParts = Readonly<Record<ConfigRevisionPart, string>>

export interface ConfigRevisionSnapshot {
  revision: string
  parts: ConfigRevisionParts
}

export function revisionSnapshot(
  config: {
    media?: Record<string, MediaQueryObject>
    themes?: Record<string, object>
    tokensParsed?: Record<string, object | undefined>
    fontsParsed?: Record<string, object>
    shorthands?: Record<string, string>
  },
  simpleHash: (key: string, policy: 'strict') => string
) {
  const media = config.media || {}
  const themes = config.themes || {}
  const tokensParsed = config.tokensParsed || {}
  const fontsParsed = config.fontsParsed || {}
  const shorthands: Record<string, string> = config.shorthands || {}
  const sections: Record<ConfigRevisionPart, string[]> = {
    media: [],
    themeNames: [],
    themeVariables: [],
    tokens: [],
    fonts: [],
    shorthands: [],
  }
  for (const name of Object.keys(media).sort()) {
    sections.media.push(`m:${name}=${serializeMediaQuery(media[name])}`)
  }
  const themeNames = Object.keys(themes).sort()
  sections.themeNames.push(`t:${themeNames.join(',')}`)
  const themeKeys = new Set<string>()
  for (const name of themeNames) {
    for (const key of Object.keys(themes[name] || {})) themeKeys.add(key)
  }
  sections.themeVariables.push(`v:${[...themeKeys].sort().join(',')}`)
  for (const category of Object.keys(tokensParsed).sort()) {
    const tokens = tokensParsed[category]
    sections.tokens.push(
      `${category}:${tokens ? Object.keys(tokens).sort().join(',') : ''}`
    )
  }
  for (const family of Object.keys(fontsParsed).sort()) {
    const font = fontsParsed[family]
    sections.fonts.push(`f:${family}=${font ? Object.keys(font).sort().join(',') : ''}`)
  }
  sections.shorthands.push(
    `s:${Object.keys(shorthands)
      .sort()
      .map((key) => `${key}>${shorthands[key]}`)
      .join(',')}`
  )

  const snapshot: ConfigRevisionSnapshot = {
    revision: simpleHash(Object.values(sections).flat().join('|'), 'strict') || '0',
    parts: Object.fromEntries(
      Object.entries(sections).map(([name, values]) => [
        name,
        simpleHash(values.join('|'), 'strict') || '0',
      ])
    ) as Record<ConfigRevisionPart, string>,
  }
  return snapshot
}
