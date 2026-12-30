// A direct require in a try block makes the peer optional in Metro.
// Navigation and Sheet must receive the same provider and context.
export function loadContexts():
  | typeof import('react-native-safe-area-context')
  | undefined {
  try {
    return require('react-native-safe-area-context')
  } catch {
    return undefined
  }
}
