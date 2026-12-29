import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { Text } from '../../../styling/Text'
import { View } from '../../../styling/View'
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
      <Text color="color" {...valueType.text}>
        {text}
      </Text>
    </View>
  )
}
