import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { useDirection } from '../../../hooks/use-direction'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { I18nManager, PixelRatio, processColor } from '../../../styling/ports/native-host'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { chartHeight, chartModel, type ChartProps } from './chart.model'
import { formatControlMessage } from '@thestralui/core/messages'

const NativeChart = nativeControlView('Chart')

export function Chart(props: ChartProps) {
  return <ChartHost {...props} model={chartModel(props)} />
}

type PlotProps = ChartProps & { model: ReturnType<typeof chartModel> }

export function SystemPlot(props: PlotProps) {
  const { fontScale } = useWindowDimensions()
  const { token } = useControlTypography('caption')
  // Reserve a line for the categories and room for the two outer tick labels.
  const lines = props.model.ticks.length + 2
  const minimum = Math.ceil(lines * token.lineHeight * Math.max(1, fontScale) * 1.2)
  return (
    <ChartHost
      {...props}
      adaptiveAxes
      yAxisPosition={props.yAxisPosition ?? 'leading'}
      height={Math.max(chartHeight(props.height), minimum)}
    />
  )
}

function ChartHost({
  model,
  adaptiveAxes,
  ...props
}: PlotProps & { adaptiveAxes?: boolean }) {
  const messages = useMessages()
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  return (
    <NativeChart
      style={{
        height: chartHeight(props.height ?? 184 * Math.max(1, PixelRatio.getFontScale())),
        alignSelf: 'stretch',
      }}
      testID={props.testID}
      chartColor={processColor(props.color)}
      configuration={{
        ...(adaptiveAxes && { adaptiveAxes }),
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
        ...(getNativeCapabilities().platform === 'android' && {
          scheme,
          points: model.points.map((point) => ({
            ...point,
            spokenValue: formatControlMessage(messages['chart.dataPoint'], {
              label: point.label,
              value: point.valueLabel,
            }),
          })),
        }),
        testID: props.testID,
      }}
    />
  )
}
