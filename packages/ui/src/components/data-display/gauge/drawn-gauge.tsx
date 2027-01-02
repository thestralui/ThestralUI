'use client'

import { useState } from 'react'
import { SameStyle, useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { Svg, Circle } from '../../../runtime/ports/vector'
import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { useTheme } from '../../../styling/theme/useTheme'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { GaugeLabels } from './gauge-labels'
import { Readings, SingleReading } from './gauge-layout'
import { gaugeReading, gaugeTrack, type GaugeProps as Meter } from './gauge.model'
import type * as Adaptive from './adaptive-gauge.types'

export type GaugeProps = Omit<Adaptive.GaugeProps, 'native'>
export type GaugeGroupProps = Omit<Adaptive.GaugeGroupProps, 'native'>
export type { Reading } from './adaptive-gauge.types'

const circumference = 40 * Math.PI
const contrast = `@media (forced-colors: active) {
  [data-meter-track] { outline: 1px solid CanvasText; }
  [data-meter-fill] { background: Highlight !important; forced-color-adjust: none; }
  [role=meter] circle { stroke: CanvasText; }
  [role=meter] circle + circle { stroke: Highlight; }
}`

function DrawnMeter(props: Meter) {
  const { variant = 'linear', testID, label, direction } = props
  const theme = useTheme()
  const { min, max, value, fraction, text } = gaugeReading(props)
  const ink = props.tint ?? theme.accent?.val ?? theme.color?.val ?? '#777777'
  const scale =
    isAndroid &&
    ![min, max, value].every((n) => Number.isInteger(n) && Math.abs(n) <= 16777216)
  if (!useDrawnControl('Gauge', 'DrawnMeter')) return null
  return (
    <View
      direction={direction}
      testID={testID}
      gap={6}
      accessible
      {...(isWeb
        ? {
            role: 'meter' as const,
            'aria-label': label,
            'aria-valuemin': min,
            'aria-valuemax': max,
            'aria-valuenow': value,
            'aria-valuetext': text,
          }
        : {
            accessibilityRole: 'progressbar' as const,
            accessibilityLabel: label,
            accessibilityValue: scale
              ? { min: 0, max: 10000, now: Math.round(fraction * 10000), text }
              : { min, max, now: value, text },
          })}
    >
      {isWeb && getStyleTags([['', '', 'gauge-contrast', undefined, [contrast]]])}
      <View
        gap={6}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {variant === 'circular' ? (
          <Ring
            label={label}
            text={text}
            fraction={fraction}
            ink={ink}
            track={theme.color?.val ?? '#777777'}
          />
        ) : (
          <>
            <GaugeLabels label={label} text={text} />
            <View
              data-meter-track={isWeb ? '' : undefined}
              height={gaugeTrack[variant]}
              borderRadius={8}
              overflow="hidden"
              backgroundColor="color/15"
            >
              <View
                data-meter-fill={isWeb ? '' : undefined}
                height="100%"
                width={`${fraction * 100}%`}
                borderRadius={8}
                backgroundColor={ink}
              />
            </View>
          </>
        )}
      </View>
    </View>
  )
}

function Ring({
  label,
  text,
  fraction,
  ink,
  track,
}: {
  label: string
  text: string
  fraction: number
  ink: string
  track: string
}) {
  const title = useControlTypography('label')
  const large = useAccessibleLayout()
  const [crowded, setCrowded] = useState<string>()
  const inside = !large && text.length <= 8 && crowded !== text
  return (
    <View flexDirection="row" alignItems="center" gap={12}>
      <View width={72} height={72} position="relative">
        <Svg width={72} height={72} viewBox="0 0 48 48" aria-hidden>
          <Circle
            cx={24}
            cy={24}
            r={20}
            fill="none"
            stroke={track}
            strokeWidth={4}
            opacity={0.18}
          />
          {fraction > 0 && (
            <Circle
              cx={24}
              cy={24}
              r={20}
              fill="none"
              stroke={ink}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${fraction * circumference} ${circumference}`}
              transform="rotate(-90 24 24)"
            />
          )}
        </Svg>
        {inside && (
          <View position="absolute" inset={0} alignItems="center" justifyContent="center">
            <Text
              color="color"
              {...title.text}
              numberOfLines={1}
              onLayout={({ nativeEvent: { layout } }) => {
                // Keep all four corners of the line inside the 54-point opening.
                if (Math.hypot(layout.width, layout.height) > 51) setCrowded(text)
              }}
            >
              {text}
            </Text>
          </View>
        )}
      </View>
      <View flex={1}>
        {inside ? (
          <Text color="color" {...title.text}>
            {label}
          </Text>
        ) : (
          <GaugeLabels label={label} text={text} />
        )}
      </View>
    </View>
  )
}

export function Gauge(props: GaugeProps) {
  return (
    <SameStyle>
      <SingleReading {...props} meter={DrawnMeter} />
    </SameStyle>
  )
}

export function GaugeGroup(props: GaugeGroupProps) {
  return (
    <SameStyle>
      <Readings {...props} meter={DrawnMeter} />
    </SameStyle>
  )
}
