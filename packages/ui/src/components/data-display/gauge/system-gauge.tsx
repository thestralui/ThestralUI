import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { gaugeReading, type GaugeProps } from './gauge.model'

export function SystemMeter(props: GaugeProps) {
  const { label, testID, direction, tint } = props
  const { min, max, value, text } = gaugeReading(props)
  const type = useControlTypography('label')
  return (
    <View direction={direction} gap={4}>
      <Text {...type.text} aria-hidden color="color">
        {label} · {text}
      </Text>
      <meter
        data-testid={testID}
        dir={direction}
        aria-label={label}
        aria-valuetext={text}
        min={min}
        max={max}
        value={value}
        style={{ width: '100%', accentColor: tint }}
      />
    </View>
  )
}

export const SystemGroup = undefined
