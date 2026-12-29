'use client'

import { getToken } from '../../../styling/config'
import { html } from '../../../styling/html/html'
import { useTheme } from '../../../styling/theme/useTheme'
import { type Token } from '../../../styling/types/types'
import { Svg, Circle } from '../../../runtime/ports/vector'
import { useDirection } from '../../../hooks/use-direction'
import { GaugeLabels } from './gauge-labels'
import {
  gaugeReading,
  gaugeTrack,
  type GaugeGroupProps,
  type GaugeProps,
} from './gauge.model'

export function GaugeGroup({
  readings,
  direction,
  tint,
  testID,
  spacing,
  minHeight,
}: GaugeGroupProps) {
  if (!readings.length) return null
  return (
    <html.div
      data-testid={testID}
      style={{ display: 'grid', gap: spacing, minHeight, alignContent: 'center' }}
    >
      {readings.map((reading, index) => (
        <Gauge
          key={reading.testID ?? index}
          {...reading}
          direction={direction}
          tint={tint}
        />
      ))}
    </html.div>
  )
}

export function Gauge(props: GaugeProps) {
  const { label, tint, variant = 'linear', testID } = props
  const { min, max, value, fraction, text } = gaugeReading(props)
  const theme = useTheme()
  const direction = useDirection(props.direction)
  const trackHeight = gaugeTrack[variant === 'capacity' ? 'capacity' : 'linear']
  const accent = tint ?? theme.accent?.val ?? 'Highlight'
  const track = 'color-mix(in srgb, currentColor 18%, transparent)'
  return (
    <html.div
      data-testid={testID}
      role="meter"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={text}
      dir={direction}
      style={{
        display: 'grid',
        gap: getToken('1.5' as Token, 'space'),
        minWidth: 0,
        color: theme.color?.val,
      }}
    >
      <GaugeLabels label={label} text={text} />
      {variant === 'circular' ? (
        <Svg aria-hidden={true} width="48" height="48" viewBox="0 0 48 48">
          <Circle cx="24" cy="24" r="20" fill="none" stroke={track} strokeWidth="4" />
          {fraction > 0 && (
            <Circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke={accent}
              strokeWidth="4"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray={`${fraction} 1`}
              transform="rotate(-90 24 24)"
            />
          )}
        </Svg>
      ) : (
        <html.div
          aria-hidden={true}
          style={{
            height: trackHeight,
            borderRadius: getToken('md' as Token, 'radius') ?? trackHeight,
            overflow: 'hidden',
            background: track,
          }}
        >
          <html.div
            style={{
              height: '100%',
              width: `${fraction * 100}%`,
              borderRadius: 'inherit',
              background: accent,
            }}
          />
        </html.div>
      )}
    </html.div>
  )
}
