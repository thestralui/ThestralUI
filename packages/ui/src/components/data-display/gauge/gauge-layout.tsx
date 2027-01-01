import type { ComponentType, ReactNode } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isWeb } from '../../../runtime/environment'
import { useDirection } from '../../../hooks/use-direction'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import {
  gaugeReading,
  type GaugeProps as Meter,
  type GaugeGroupProps as Group,
} from './gauge.model'
import type { GaugeGroupProps, GaugeProps, Reading } from './adaptive-gauge.types'

type Hosts = { meter: ComponentType<Meter>; group?: ComponentType<Group> }

function useReading(locale?: string) {
  const format = numberFormat({ style: 'percent' }, locale ?? pageLanguage?.())
  const unavailable = useLeafMessage('gauge.unavailable', 'Reading unavailable')
  const type = useControlTypography('body')
  function valid({ value, min = 0, max = 100 }: Reading) {
    return (
      Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && min < max
    )
  }
  function prepare(item: Reading) {
    const { value, fraction } = gaugeReading(item)
    return { ...item, value, valueLabel: item.valueLabel ?? format.format(fraction) }
  }
  function missing(item: Reading) {
    return (
      <Text {...type.text} color="color" testID={item.testID}>
        {item.label} · {unavailable}
      </Text>
    )
  }
  return { valid, prepare, missing, type }
}

export function SingleReading({ meter: Meter, ...props }: GaugeProps & Hosts) {
  const direction = useDirection(props.direction)
  const { valid, prepare, missing } = useReading(props.locale)
  return valid(props) ? (
    <Meter {...prepare(props)} direction={direction} tint={props.tint} />
  ) : (
    missing(props)
  )
}

export function Readings({
  meter: Meter,
  group: Group,
  readings,
  testID,
  spacing,
  minHeight,
  tint,
  ...props
}: GaugeGroupProps & Hosts) {
  const direction = useDirection(props.direction)
  const { valid, prepare, missing, type } = useReading(props.locale)
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const busy = useLeafMessage('kit.loading', 'Loading')
  const status =
    props.error || (props.loading ? busy : !readings.length ? empty : undefined)
  useStatus(isWeb ? '' : status)
  const blocks: ReactNode[] = []
  if (!props.error) {
    for (let start = 0; start < readings.length; start += 50) {
      const rows = readings.slice(start, start + 50)
      blocks.push(
        Group && rows.every(valid) ? (
          <Group
            key={start}
            readings={rows.map(prepare)}
            spacing={spacing}
            direction={direction}
            tint={tint}
          />
        ) : (
          <View key={start} gap={spacing} accessible={false}>
            {rows.map((item, index) =>
              valid(item) ? (
                <Meter key={index} {...prepare(item)} direction={direction} tint={tint} />
              ) : (
                <View key={index}>{missing(item)}</View>
              )
            )}
          </View>
        )
      )
    }
  }
  return (
    <View
      testID={testID}
      direction={direction}
      accessible={false}
      gap={spacing}
      minHeight={minHeight}
      justifyContent="center"
    >
      {status && (
        <Text
          {...type.text}
          role={props.error ? 'alert' : 'status'}
          aria-busy={!!(props.loading && !props.error)}
          color="color"
        >
          {status}
        </Text>
      )}
      {blocks}
    </View>
  )
}
