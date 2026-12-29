export { makePreferenceStore } from '../../../hooks/preferences'
export type { SystemPreferences } from '../../../../../contracts/src/environment/preferences'

export type HapticFeedback =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'

export type { SymbolEffect, SystemSymbolProps } from '../../media/icon/control-symbol'
