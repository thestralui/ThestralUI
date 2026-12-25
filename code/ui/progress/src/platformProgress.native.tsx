import {
  getVariableValue,
  SystemControlFrame,
  SystemProgress,
  useTheme,
  type ThestralUIElement,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { isValidElement, type Ref } from 'react'
import type { ProgressIndicator, ProgressProps } from './Progress'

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
  trackColor?: string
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
  return (
    <YStack alignSelf="stretch" width="100%" flexShrink={1} {...frame} asChild ref={ref}>
      {/* The platform owns the track, including its translucent gaps. */}
      <SystemControlFrame style={{ backgroundColor: 'transparent' }}>
        <NativeProgress
          testID={testID}
          label={ariaLabel ?? accessibilityLabel}
          value={value == null ? null : value / max}
          valueLabel={value == null ? undefined : getValueLabel(value, max)}
          tint={tintColor ?? fill}
          track={trackColor}
        />
      </SystemControlFrame>
    </YStack>
  )
}
