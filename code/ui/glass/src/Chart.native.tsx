import { useThemeScheme } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { I18nManager, PixelRatio, processColor } from 'react-native'
import { getNativeCapabilities } from '@thestralui/constants'
import { nativeControlView } from '@thestralui/native'
import { chartHeight, chartModel, type ChartProps } from './chartModel'

const NativeChart = nativeControlView('Chart')

export function Chart(props: ChartProps) {
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const model = chartModel(props)
  return (
    <NativeChart
      style={{
        height: chartHeight(props.height ?? 184 * Math.max(1, PixelRatio.getFontScale())),
        alignSelf: 'stretch',
      }}
      testID={props.testID}
      chartColor={processColor(props.color)}
      configuration={{
        explicitDomain:
          !!props.domain &&
          props.domain.every(Number.isFinite) &&
          props.domain[0] < props.domain[1],
        yAxisPosition: props.yAxisPosition,
        ...model,
        mark: props.mark,
        label: props.label,
        summary: props.summary,
        xAxisLabel: props.xAxisLabel,
        yAxisLabel: props.yAxisLabel,
        direction,
        ...(getNativeCapabilities().platform === 'android' && { scheme }),
        testID: props.testID,
      }}
    />
  )
}
