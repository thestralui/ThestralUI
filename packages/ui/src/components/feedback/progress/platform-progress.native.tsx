import { getVariableValue } from '../../../styling/createVariable'
import { SystemControlFrame, SystemProgress } from '../../../styling/systemComponents'
import { useTheme } from '../../../styling/theme/useTheme'
import { type ThestralUIElement } from '../../../styling/types/types'
import { YStack } from '../../layout/stack'
import { isValidElement, type Ref } from 'react'
import type { ProgressIndicator, ProgressProps } from './progress.parts'

function NativeProgress({
  tint,
  track,
  ...props
}: React.ComponentProps<typeof SystemProgress>) {
  const theme = useTheme()
  const resolve = (token?: string) =>
    token == null
      ? undefined
      : String(theme[token]?.val ?? getVariableValue(token, 'color'))
  return <SystemProgress {...props} tint={resolve(tint)} track={resolve(track)} />
}

export function renderSystemProgress(
  props: ProgressProps,
  ref: Ref<ThestralUIElement> | null,
  Indicator: typeof ProgressIndicator,
  value: number | null,
  max: number,
  getValueLabel: (value: number, max: number) => string,
  tintColor?: string,
  trackColor?: string,
  trackThickness?: number
) {
  const {
    children: indicator,
    testID,
    'aria-label': ariaLabel,
    accessibilityLabel,
    ...frame
  } = props
  if (frame.asChild) return null
  let fill: string | undefined
  if (indicator != null) {
    if (!isValidElement<Record<string, unknown>>(indicator)) return null
    const type = indicator.type as { staticConfig?: { displayName?: string } }
    if (
      indicator.type !== Indicator &&
      type.staticConfig?.displayName !== 'ProgressIndicator'
    )
      return null
    // A plain fill maps to the platform track's tint. Richer indicator
    // content needs its own React view.
    for (const key in indicator.props) {
      if (key !== 'backgroundColor' && key !== 'bg') return null
      const color = indicator.props[key]
      if (typeof color !== 'string' || color.includes(':')) return null
      fill = color
    }
  }
  const label = ariaLabel ?? accessibilityLabel
  const valueLabel = value == null ? undefined : getValueLabel(value, max)
  const hidden =
    frame['aria-hidden'] === true ||
    frame.accessibilityElementsHidden ||
    frame.importantForAccessibility === 'no-hide-descendants'
  // UIKit and Material expose an inner indicator. When the caller needs
  // relationships or a hint, let the React Native frame be the sole reader
  // element so those props and the spoken value belong to the same node.
  const reader =
    !hidden &&
    !!(
      frame.accessibilityHint ||
      frame.accessibilityLabelledBy ||
      frame['aria-labelledby']
    )
  const control = (
    <NativeProgress
      testID={testID}
      label={label}
      value={value == null ? null : value / max}
      valueLabel={valueLabel}
      tint={tintColor ?? fill}
      track={trackColor}
      trackThickness={trackThickness}
    />
  )
  return (
    <YStack
      alignSelf="stretch"
      width="100%"
      flexShrink={1}
      {...(reader && {
        accessible: true,
        accessibilityRole: 'progressbar' as const,
        accessibilityLabel: label,
        accessibilityValue: value == null ? undefined : { text: valueLabel },
        accessibilityState: { ...frame.accessibilityState, busy: value == null },
      })}
      {...frame}
      {...(hidden && {
        accessible: false,
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants' as const,
      })}
      asChild
      ref={ref}
    >
      {/* The platform owns the track, including its translucent gaps. */}
      <SystemControlFrame style={{ backgroundColor: 'transparent' }}>
        {reader ? (
          <YStack
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {control}
          </YStack>
        ) : (
          control
        )}
      </SystemControlFrame>
    </YStack>
  )
}
