'use client'

import { useMemo, useState, type ComponentType } from 'react'
import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isWeb } from '../../../runtime/environment'
import { useDirection } from '../../../hooks/use-direction'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { getTokenValue } from '../../../styling/config'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { Text, View } from '../../../styling/types/native-view'
import type { Token } from '../../../styling/types/types'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { chartHeight, type ChartProps as HostProps } from './chart.model'
import type { ChartProps as AdaptiveProps } from './adaptive-chart.types'
import { DataDisclosure, Interval } from './inspect'
import { Plot } from './plot'
import { chartSeries, type Series } from './projection.model'

export type ChartProps = Omit<AdaptiveProps, 'native'>
export type { ChartDatum, ChartMark } from './chart.model'

export function Chart(props: ChartProps) {
  return <ChartFrame {...props} system={false} />
}

export function ChartFrame(
  props: ChartProps & {
    system: boolean
    host?: ComponentType<HostProps & { model: Series }>
  }
) {
  const { system, host: Host, label, xAxisLabel, yAxisLabel, summary, testID } = props
  const direction = useDirection(props.direction)
  const locale = props.locale ?? pageLanguage?.()
  const model = useMemo(() => chartSeries({ ...props, locale }), [props, locale])
  const theme = useTheme()
  const dark = useThemeScheme() === 'dark'
  const accent = theme.accent?.val ?? theme['accent-background']?.val
  const palette = { bar: 'blue', area: 'teal', line: 'violet', point: 'orange' }
  const swatch = getTokenValue(
    (palette[props.mark] + (dark ? '-400' : '-600')) as Token,
    'color'
  )
  const color =
    props.color ??
    (props.mark === 'bar' ? accent : undefined) ??
    (typeof swatch === 'string' ? swatch : accent) ??
    (dark ? '#60a5fa' : '#155dfc')
  const total = model.points.length
  const [selected, setSelected] = useState<number>()
  const current = selected != null && selected < total ? selected : undefined
  if (current !== selected) setSelected(current)
  const start = Math.floor((current ?? 0) / 500) * 500
  const points = model.points.slice(start, start + 500)
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const loading = useLeafMessage('kit.loading', 'Loading')
  const status =
    props.error || (props.loading ? loading : total === 0 ? empty : undefined)
  useStatus(isWeb ? '' : status)
  const title = useControlTypography('label')
  const body = useControlTypography('body')
  const height = Math.max(chartHeight(props.height), body.token.lineHeight * 5)
  const series = {
    ...props,
    color,
    direction,
    locale,
    height,
    data: points,
    model: { ...model, points },
  }
  return (
    <View direction={direction} gap={10} minWidth={0}>
      <Text {...title.text} color="color">
        {label}
      </Text>
      {summary && (
        <Text {...body.text} color="color">
          {summary}
        </Text>
      )}
      {status !== undefined ? (
        <Text
          {...body.text}
          color="color"
          role={props.error ? 'alert' : 'status'}
          aria-busy={!!(props.loading && !props.error)}
        >
          {status}
        </Text>
      ) : (
        <>
          {Host ? (
            <Host {...series} domain={[model.low, model.high]} />
          ) : (
            <SameStyle>
              <Plot
                {...series}
                index={current == null ? undefined : current - start}
                total={total}
                start={start}
                inspect={(next) => setSelected(Math.min(total - 1, Math.max(0, next)))}
              />
            </SameStyle>
          )}
          <Interval
            size={500}
            total={total}
            start={start}
            move={setSelected}
            locale={locale}
            system={system}
          />
          <DataDisclosure
            system={system}
            label={label}
            xAxisLabel={xAxisLabel}
            yAxisLabel={yAxisLabel}
            points={model.points}
            locale={locale}
            testID={testID}
          />
        </>
      )}
    </View>
  )
}
