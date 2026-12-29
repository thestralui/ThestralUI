// Styling, theme and motion write rules through the browser or server.
// Text, field, card, list item and anchor ask native styling for semantic colors.
import type { ReactNode } from 'react'
import type { StyleObject } from '../../../core/src/style/to-css/types'

export type RulesToInsert = Record<string, StyleObject>

export interface StyleRules {
  shouldInsertStyleRules(identifier: string): boolean
  insertStyleRules(rules: RulesToInsert): void
  registerLiveRules(identifier: string, rules: string[]): () => void
  claimThemeClass(name: string): () => void
  getStyleTags(styles: StyleObject[]): ReactNode
}

export interface StyleOutput<Color> {
  rules?: StyleRules
  systemColor(name: string, fallback: Color): Color
}
