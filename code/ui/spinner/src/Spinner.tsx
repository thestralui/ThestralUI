import type { ColorTokens, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  Slottable,
  getTokens,
  useDidFinishSSR,
  useReducedMotion,
  useTheme,
  variableToString,
} from '@thestralui/core'
import type { YStackProps } from '@thestralui/stacks'
import { YStack } from '@thestralui/stacks'
import * as React from 'react'
import { spinnerSize } from './spinnerSize'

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
  const theme = useTheme()
  // svg's default stroke is `none`, so an unset color has to land on something.
  // react-native-web's ActivityIndicator picks this same blue
  let color = (colorProp as string) || '#1976D2'
  // svg attributes skip the style resolver, so theme keys and palette tokens resolve here
  const token = theme[color] ?? getTokens().color[color]
  if (token) {
    color = variableToString(token)
  }

  const hydrated = useDidFinishSSR()
  const reducedMotion = useReducedMotion()
  const svg = React.useCallback(
    (node: SVGSVGElement | null) => {
      if (!node || !hydrated || reducedMotion) return
      const animation = node.animate?.(
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
        { duration: 750, iterations: Number.POSITIVE_INFINITY, easing: 'linear' }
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
      <svg ref={svg} width={px} height={px} viewBox="0 0 32 32">
        <circle
          cx="16"
          cy="16"
          r="14"
          fill="none"
          strokeWidth="4"
          stroke={color}
          opacity={0.2}
        />
        <circle
          cx="16"
          cy="16"
          r="14"
          fill="none"
          strokeWidth="4"
          stroke={color}
          strokeDasharray={80}
          strokeDashoffset={60}
        />
      </svg>
      {stackProps.asChild ? <Slottable>{props.children}</Slottable> : props.children}
    </YStack>
  )
})
