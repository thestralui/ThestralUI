import type { ColorTokens, ThemeTokens } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { Slottable } from '../../../styling/Slot'
import { html } from '../../../styling/html/html'
import { getConfig } from '../../../styling/config'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { useReducedMotion } from '../../../styling/motion/useReducedMotion'
import type { YStackProps } from '../../layout/stack'
import { YStack } from '../../layout/stack'
import * as React from 'react'
import { spinnerSize } from './spinner-size'

const activityIndicator = { tint: '#1976D2', turnDuration: 750 }

type SpinnerExtraProps = {
  size?: 'small' | 'large'
  color?: (ColorTokens | ThemeTokens | (string & {})) | null
}

export type SpinnerProps = Omit<YStackProps, keyof SpinnerExtraProps> & SpinnerExtraProps

/**
 * The same two circles react-native-web draws, at the same sizes and the same
 * 0.75s linear turn, so the web spinner looks like it always has without going
 * through react-native.
 *
 * The turn is driven by the web animations api rather than a keyframe rule: a
 * keyframe would have to reach a stylesheet this package does not own, and the
 * compiled-CSS build strips the one place components can insert rules at
 * runtime.
 */
export const Spinner = createStyledHOC(YStack, (props: SpinnerProps, ref) => {
  const { size = 'small', color: colorProp, ...stackProps } = props
  const aliases: Readonly<Record<string, string>> = getConfig().shorthands
  let color = colorProp
  for (const key in stackProps) {
    if (aliases[key] === 'color') {
      color ??= Reflect.get(stackProps, key)
      Reflect.deleteProperty(stackProps, key)
    }
  }

  const hydrated = useDidFinishSSR()
  const reducedMotion = useReducedMotion()
  const ring = React.useCallback(
    (node: SVGSVGElement | null) => {
      if (!node || !hydrated || reducedMotion) return
      const animation = node.animate?.(
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
        {
          duration: activityIndicator.turnDuration,
          iterations: Number.POSITIVE_INFINITY,
          easing: 'linear',
        }
      )
      return () => animation?.cancel()
    },
    [hydrated, reducedMotion]
  )

  const { diameter: px } = spinnerSize(size)

  return (
    <YStack
      ref={ref}
      role={
        stackProps.accessibilityRole == null
          ? stackProps.onPress
            ? 'button'
            : 'progressbar'
          : undefined
      }
      color={color ?? activityIndicator.tint}
      alignItems="center"
      justifyContent="center"
      {...stackProps}
      {...(stackProps.onPress && {
        tabIndex: stackProps.disabled ? -1 : (stackProps.tabIndex ?? 0),
        onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
          stackProps.onKeyDown?.(event)
          if (
            event.defaultPrevented ||
            stackProps.disabled ||
            event.repeat ||
            event.target !== event.currentTarget
          )
            return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            event.currentTarget.click()
          }
        },
      })}
    >
      {/* Clip the rotating square without clipping children or the press target. */}
      <html.span style={{ display: 'flex', width: px, height: px, overflow: 'clip' }}>
        <svg ref={ring} width={px} height={px} viewBox="0 0 32 32">
          <circle
            cx="16"
            cy="16"
            r="14"
            fill="none"
            strokeWidth="4"
            stroke="currentColor"
            opacity={0.2}
          />
          <circle
            cx="16"
            cy="16"
            r="14"
            fill="none"
            strokeWidth="4"
            stroke="currentColor"
            strokeDasharray={80}
            strokeDashoffset={60}
          />
        </svg>
      </html.span>
      {stackProps.asChild ? <Slottable>{props.children}</Slottable> : props.children}
    </YStack>
  )
})
