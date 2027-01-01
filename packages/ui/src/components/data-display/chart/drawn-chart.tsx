'use client'

import { useMemo, useState, type ComponentType } from 'react'
import { SameStyle } from '../../../behaviors/control-mode/drawnDesign'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isWeb } from '../../../runtime/environment'
import { useDirection } from '../../../hooks/use-direction'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { chartHeight, chartModel, type ChartProps as HostProps } from './chart.model'
import type { ChartProps as AdaptiveProps } from './adaptive-chart.types'
import { DataDisclosure, Interval } from './inspect'
import { Plot } from './plot'

export type ChartProps = Omit<AdaptiveProps, 'native'>
export type { ChartDatum, ChartMark } from './chart.model'

export function Chart(props: ChartProps) {
  return <ChartFrame {...props} system={false} />
}

export function ChartFrame({
  system,
  host: Host,
  ...props
}: ChartProps & { system: boolean; host?: ComponentType<HostProps> }) {
  const { data, domain, mark, label, xAxisLabel, yAxisLabel, summary, testID } = props
  const direction = useDirection(props.direction)
  const locale = props.locale ?? pageLanguage?.()
  const model = useMemo(
    () => chartModel({ label, mark, xAxisLabel, yAxisLabel, data, domain, locale }),
    [label, mark, xAxisLabel, yAxisLabel, data, domain, locale]
  )
  const total = model.points.length
  const [selected, setSelected] = useState(0)
  const current = selected < total ? selected : 0
  if (current !== selected) setSelected(current)
  const start = Math.floor(current / 500) * 500
  const points = model.points.slice(start, start + 500)
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const loading = useLeafMessage('kit.loading', 'Loading')
  const status =
    props.error || (props.loading ? loading : total === 0 ? empty : undefined)
  useStatus(isWeb ? '' : status)
  const title = useControlTypography('label')
  const body = useControlTypography('body')
  const height = Math.max(chartHeight(props.height), body.token.lineHeight * 5)
  const series = { ...props, direction, locale, height, data: points }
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
                model={{ ...model, points }}
                index={current - start}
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
