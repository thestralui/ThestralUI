'use client'

import { View, useTheme, useThemeScheme } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { I18nManager, Platform, processColor } from 'react-native'
import { optionalNativeView } from './optionalNativeView'
import { GaugeLabels } from './GaugeLabels'
import { gaugeReading, gaugeTrack, type GaugeProps } from './gaugeModel'

const gaugeModule = Platform.OS === 'ios' ? 'ThestralGlass' : 'ThestralMaterial'
const Track = optionalNativeView(
  (globalThis as any).expo?.modules?.[gaugeModule]?.gaugeAvailable,
  gaugeModule,
  'GaugeTrackView'
)

export function Gauge(props: GaugeProps) {
  const { label, variant = 'linear', testID } = props
  const { min, max, value, fraction, text } = gaugeReading(props)
  const theme = useTheme()
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const tint = props.tint ?? theme.accent?.val ?? theme.color?.val
  const trackHeight = gaugeTrack[variant === 'capacity' ? 'capacity' : 'linear']
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text }}
      gap="1.5"
      style={{ direction, alignSelf: 'stretch' }}
    >
      <GaugeLabels label={label} text={text} />
      {Track ? (
        <Track
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          configuration={{ variant, fraction, scheme, direction }}
          controlAccent={processColor(tint)}
          style={
            variant === 'circular'
              ? Platform.OS === 'ios'
                ? { alignSelf: 'flex-start', aspectRatio: 1, height: 52 }
                : { width: 52, height: 52 }
              : { alignSelf: 'stretch', height: 18 }
          }
        />
      ) : (
        <View
          height={trackHeight}
          borderRadius={trackHeight}
          style={{
            backgroundColor: theme.borderColor?.val,
            overflow: 'hidden',
          }}
        >
          <View
            style={{ height: '100%', width: `${fraction * 100}%`, backgroundColor: tint }}
          />
        </View>
      )}
    </View>
  )
}
