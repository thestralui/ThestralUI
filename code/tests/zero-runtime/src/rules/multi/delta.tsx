import { Text, View } from 'thestralui'

// Rule 2, reported by reference erasure, so this module carries nothing else.
const isWide = typeof window !== 'undefined' && window.innerWidth > 600
type DeltaHost = React.ComponentType<{ id?: string; 'data-testid': string }>
const Which: DeltaHost = isWide ? View : Text

export function Delta() {
  return <Which data-testid="delta" />
}
