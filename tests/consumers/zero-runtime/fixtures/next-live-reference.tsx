import { getTokens } from 'thestralui/styling'
import { Text, View } from 'thestralui'

/**
 * The compiler-local gate's independent variable: a statically imported design
 * state read that lowering cannot consume.
 */
export default function LiveReferencePage() {
  return (
    <View data-testid="zero-root" p={24}>
      <Text data-testid="zero-text">
        space tokens: {Object.keys(getTokens().space).length}
      </Text>
    </View>
  )
}
