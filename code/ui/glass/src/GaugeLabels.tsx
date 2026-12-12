import { Text, View } from '@thestralui/core'
import { useControlTypography } from './useControlTypography'

export function GaugeLabels({ label, text }: { label: string; text: string }) {
  const labelType = useControlTypography('label')
  const valueType = useControlTypography('footnote')
  return (
    <View
      flexDirection="row"
      alignItems="baseline"
      justifyContent="space-between"
      flexWrap="wrap"
      gap="1.5"
    >
      <Text color="color" {...labelType.text}>
        {label}
      </Text>
      <Text color="color" {...valueType.text}>
        {text}
      </Text>
    </View>
  )
}
