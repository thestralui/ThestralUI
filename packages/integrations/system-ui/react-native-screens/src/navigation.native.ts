export type { SearchBarCommands, SearchBarProps } from 'react-native-screens'
export type SplitHost = typeof import('react-native-screens/experimental').Split

// Optional screen hosts can initialize native modules on import. Resolve
// the package only when a mounted tab actually requests its platform view.
export function screenHosts() {
  return require('react-native-screens/experimental') as typeof import('react-native-screens/experimental')
}
