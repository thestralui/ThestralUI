import { Text, View, useMessages, useTheme, useThemeScheme } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { I18nManager, processColor } from 'react-native'
import { optionalNativeView } from './optionalNativeView'
import { chartHeight, chartModel, type ChartProps } from './chartModel'
import { formatControlMessage } from './formatControlMessage'
import { useControlTypography } from './useControlTypography'

const NativeChart = optionalNativeView(
  (globalThis as any).expo?.modules?.ThestralChart,
  'ThestralChart'
)

export function Chart(props: ChartProps) {
  const messages = useMessages()
  const theme = useTheme()
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const caption = useControlTypography('caption')
  const model = chartModel(props)
  if (!NativeChart) {
    return (
      <View testID={props.testID} accessibilityLabel={props.label}>
        {model.points.map((datum, index) => (
          <Text key={index} {...caption.text}>
            {formatControlMessage(messages['chart.dataPoint'], {
              label: datum.label,
              value: datum.valueLabel,
            })}
          </Text>
        ))}
      </View>
    )
  }
  return (
    <NativeChart
      style={{ height: chartHeight(props.height), alignSelf: 'stretch' }}
      testID={props.testID}
      chartColor={processColor(props.color ?? theme.accent?.val)}
      configuration={{
        ...model,
        mark: props.mark,
        label: props.label,
        summary: props.summary,
        xAxisLabel: props.xAxisLabel,
        yAxisLabel: props.yAxisLabel,
        direction,
        scheme,
        typography: caption.token,
        testID: props.testID,
      }}
    />
  )
}
