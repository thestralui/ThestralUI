import { Text as NativeText } from 'react-native'
import { Text } from 'thestralui'
import type { SheetIntegrationStatusProps } from './SheetIntegrationStatus'

// These are the character mappings of the inline icons in SheetStatusSymbols.ttf.
// Keeping the icon in the text run preserves the plain-text form of the status.
const symbols = { check: 0x2713, cross: 0x2717, circle: 0x25cb }
const symbolStyle = { fontFamily: 'SheetStatusSymbols' }

export function SheetIntegrationStatus({
  name,
  enabled,
  showState,
  testID,
}: SheetIntegrationStatusProps) {
  const state = enabled ? 'enabled' : 'disabled'
  const description = `${name}: ${state}`
  const inactive = name === 'RNGH' ? symbols.cross : symbols.circle
  return (
    <Text testID={testID} accessibilityLabel={description}>
      {name}:{' '}
      <NativeText style={symbolStyle}>
        {String.fromCodePoint(enabled ? symbols.check : inactive)}
      </NativeText>
      {showState && ` ${state}`}
    </Text>
  )
}
