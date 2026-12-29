export { makePreferenceStore } from './preferences'
export type { SystemPreferences } from './contracts/preferences'

export type HapticFeedback =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'

export type {
  SymbolEffect,
  SystemSymbolProps,
} from '@thestralui/helpers-thestralui/ControlSymbol'
