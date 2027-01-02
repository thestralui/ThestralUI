import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { isWeb } from '../../../runtime/environment'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'

export function GaugeLabels(props: Parameters<typeof GaugeLabelsContent>[0]) {
  if (!useDrawnControl('Gauge', 'GaugeLabels')) return null
  return <GaugeLabelsContent {...props} />
}

function GaugeLabelsContent({ label, text }: { label: string; text: string }) {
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
      <Text
        color="color"
        {...valueType.text}
        unicodeBidi={isWeb ? 'plaintext' : undefined}
      >
        {text}
      </Text>
    </View>
  )
}
