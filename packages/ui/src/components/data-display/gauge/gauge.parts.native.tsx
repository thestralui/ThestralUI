'use client'

import { View } from '../../../styling/types/native-view'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { useDirection } from '../../../hooks/use-direction'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { useState } from 'react'
import {
  I18nManager,
  processColor,
  type NativeSyntheticEvent,
} from '../../../styling/ports/native-host'
import { nativeControlView } from '../../../styling/ports/native-controls'
import {
  getNativeCapabilities,
  resolveControl,
} from '../../../runtime/ports/control-mode'
import { gaugeReading, type GaugeGroupProps, type GaugeProps } from './gauge.model'

// React Native converts Android ranges to signed integers, then floats.
// Keep exact public units where possible and otherwise use the Material
// track's resolution. The spoken text still comes from the original value.
function fitsReaderRange(value: number) {
  return (
    Number.isInteger(value) &&
    value >= -2147483648 &&
    value <= 2147483647 &&
    Math.fround(value) === value
  )
}

const Track = nativeControlView('Gauge')
const GroupTrack = nativeControlView('GaugeGroup')

// A single SwiftUI stack preserves fractional text baselines between readings.
// Material exposes each range as its own native accessibility node.
export function GaugeGroup(props: GaugeGroupProps) {
  const { readings, spacing, minHeight, testID, tint } = props
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const entry = resolveControl('GaugeGroup')
  if (entry.kind !== 'native' || !readings.length) return null
  if (entry.module === 'react-native') {
    return (
      <View testID={testID} style={{ gap: spacing, minHeight, justifyContent: 'center' }}>
        {readings.map((reading, index) => (
          <Gauge
            key={reading.testID ?? index}
            {...reading}
            direction={direction}
            tint={tint}
          />
        ))}
      </View>
    )
  }
  return (
    <GroupTrack
      testID={testID}
      accessible={false}
      configuration={{
        direction,
        spacing,
        minHeight,
        readings: readings.map((item) => {
          const { fraction, text } = gaugeReading(item)
          return {
            fraction,
            label: item.label,
            currentValueLabel: text,
            variant: item.variant,
            testID: item.testID,
          }
        }),
      }}
      controlAccent={processColor(tint)}
      style={{ alignSelf: 'stretch', minHeight }}
    />
  )
}

export function Gauge(props: GaugeProps) {
  const { label, variant = 'linear', testID } = props
  const { min, max, value, fraction, text } = gaugeReading(props)
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const [measuredHeight, setMeasuredHeight] = useState<number>()
  const { fontScale } = useWindowDimensions()
  const initialHeight = variant === 'circular' ? 78 : variant === 'capacity' ? 38 : 34
  const android = getNativeCapabilities().platform === 'android'
  const reading =
    android && !(fitsReaderRange(min) && fitsReaderRange(max) && fitsReaderRange(value))
      ? { min: 0, max: 10000, now: Math.round(fraction * 10000), text }
      : { min, max, now: value, text }
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={reading}
      {...(android && ({ padding: '2', margin: '-2' } as const))}
      gap="1.5"
      style={{ direction, alignSelf: 'stretch' }}
    >
      <Track
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        configuration={{
          variant,
          fraction,
          ...(android && { scheme }),
          direction,
          label,
          currentValueLabel: text,
        }}
        controlAccent={processColor(props.tint)}
        {...(android && {
          onGaugeSize: ({ nativeEvent }: NativeSyntheticEvent<{ height: number }>) =>
            setMeasuredHeight(nativeEvent.height),
        })}
        // Reserve the scaled label and indicator until SwiftUI reports its
        // fitting size. Circular indicators have a fixed platform diameter.
        style={{
          alignSelf: 'stretch',
          ...(android
            ? { height: measuredHeight ?? initialHeight }
            : {
                minHeight:
                  initialHeight +
                  (variant === 'circular' ? 24 : initialHeight) *
                    Math.max(0, fontScale - 1),
              }),
        }}
      />
    </View>
  )
}
