// forked from Radix UI
// https://github.com/radix-ui/primitives/blob/main/packages/react/progress/src/Progress.tsx

import type { ComponentSize, GetProps, SizeTokens } from '../../../styling/types/types'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getVariableValue } from '../../../styling/createVariable'
import { type ColorTokens } from '../../../styling/types/types'
import { isWeb as runtimeIsWeb, isAndroid } from '../../../runtime/environment'
import { useReducedMotion } from '../../../styling/motion/useReducedMotion'
import { useConfiguration } from '../../../styling/ComponentContext'
import { styled } from '../../../styling/styled'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import type { Scope } from '../../../hooks/create-context'
import { createContextScope } from '../../../hooks/create-context'
import { getSize } from '../../../styling/typography/get-size'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { YStack } from '../../layout/stack'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useProgressDirection } from './progress-direction'
import { renderSystemProgress } from './platform-progress'

const isWeb = process.env.THESTRALUI_TARGET === 'web' || runtimeIsWeb

const PROGRESS_NAME = 'Progress'

const [createProgressContext, createProgressScope] = createContextScope(PROGRESS_NAME)

type ProgressContextValue = {
  value: number | null
  max: number
  width: number
  rtl: boolean
}

const [ProgressProvider, useProgressContext] =
  createProgressContext<ProgressContextValue>(PROGRESS_NAME)

/* -------------------------------------------------------------------------------------------------
 * ProgressIndicator
 * -----------------------------------------------------------------------------------------------*/

const INDICATOR_NAME = 'ProgressIndicator'

export const ProgressIndicatorFrame = styled(YStack, {
  displayName: INDICATOR_NAME,
  height: '100%',
  width: '100%',
})

export type ProgressIndicatorProps = GetProps<typeof ProgressIndicatorFrame>

const ProgressIndicator = createStyledHOC(
  ProgressIndicatorFrame,
  function ProgressIndicator(propsIn: ScopedProps<{}>, forwardedRef) {
    const props: ScopedProps<ProgressIndicatorProps> = propsIn
    const { __scopeProgress, transition, ...indicatorProps } = props
    const context = useProgressContext(INDICATOR_NAME, __scopeProgress)

    const reduced = useReducedMotion()
    const { animationDriver } = useConfiguration()
    const pending = context.value == null
    const moving = pending && !reduced && animationDriver && !animationDriver.isStub
    const [pass, setPass] = useState(0)
    useEffect(() => {
      if (!moving) return
      const timer = setInterval(() => setPass((previous) => previous + 1), 1400)
      return () => clearInterval(timer)
    }, [moving])
    const progressRatio = (context.value ?? 0) / context.max
    const previousWidth = useRef(0)
    const resized = !isWeb && previousWidth.current !== context.width
    useLayoutEffect(() => {
      previousWidth.current = context.width
    }, [context.width])

    // indicator is 2x container width so bouncy animations can overshoot
    // without visually extending past the right edge (parent has overflow:hidden)
    // translateX percentage is relative to element's own width (200% of container)
    // so we divide by 2 to get container-relative positioning:
    // at 0%: x = -100% of element = -200% of container (fully hidden left)
    // at 100%: x = -50% of element = -100% of container (right half visible)
    let x: string | number
    if (isWeb) {
      // web: use percentage-based translateX for SSR-friendly rendering
      // formula: -100% + (progressRatio * 50%) since translateX % is relative to element width
      const distance = 100 - progressRatio * 50
      x = `${context.rtl ? distance : -distance}%`
    } else {
      // native: use pixel-based transform (RN doesn't support percentage transforms reliably)
      const baseWidth = context.width || 0
      // Yoga puts the start of the oversized indicator on the right in RTL.
      // Translate toward that same edge to hide its unfilled portion.
      const distance = baseWidth * (2 - progressRatio)
      x = context.rtl ? distance : -distance
    }

    if (pending) {
      // Keep a visible band even without an animation driver or when the
      // user requests reduced motion.
      const travel = (context.rtl ? -1 : 1) * (isWeb ? 150 : context.width * 0.6)
      const unit = isWeb ? '%' : 'px'
      return (
        <ProgressIndicatorFrame
          {...(isWeb && { 'data-progress-fill': '' })}
          key={pass}
          data-state="indeterminate"
          alignSelf="center"
          width="40%"
          x={moving ? `${travel}${unit} enter:${-travel}${unit}` : 0}
          transition={moving ? 'transform 1200ms linear' : undefined}
          {...indicatorProps}
          ref={forwardedRef}
        />
      )
    }
    return (
      <ProgressIndicatorFrame
        {...(isWeb && { 'data-progress-fill': '' })}
        data-state={getProgressState(context.value, context.max)}
        data-value={context.value ?? undefined}
        data-max={context.max}
        x={x}
        width="200%"
        {...(!isWeb && context.width === 0 && { opacity: 0 })}
        {...indicatorProps}
        ref={forwardedRef}
        // only the indicator's slide transitions; `width` is a layout jump
        {...(transition !== undefined && {
          transition:
            resized || (!isWeb && !context.width) ? null : { transform: transition },
        })}
      />
    )
  }
)

/* ---------------------------------------------------------------------------------------------- */

function defaultGetValueLabel(value: number, max: number) {
  return `${Math.round((value / max) * 100)}%`
}

function getProgressState(
  value: number | undefined | null,
  maxValue: number
): ProgressState {
  return value == null ? 'indeterminate' : value === maxValue ? 'complete' : 'loading'
}

function isNumber(value: any): value is number {
  return typeof value === 'number'
}

function isValidMaxNumber(max: any): max is number {
  return isNumber(max) && Number.isFinite(max) && max > 0
}

function isValidValueNumber(value: any, max: number): value is number {
  return isNumber(value) && !Number.isNaN(value) && value <= max && value >= 0
}

/* -------------------------------------------------------------------------------------------------
 * Progress
 * -----------------------------------------------------------------------------------------------*/

const DEFAULT_MAX = 100

type ScopedProps<P> = P & { __scopeProgress?: Scope }

type ProgressState = 'indeterminate' | 'complete' | 'loading'

export type ProgressSize = ComponentSize | SizeTokens | number | boolean

// the track is a thin bar: named rungs on the xs-xl control ladder, like the
// slider track. md is the historical default track (size token 36 at quarter
// scale), so `true` and `md` agree and existing numeric sizes keep their px.
const progressTrackHeight = {
  xs: 4,
  sm: 6,
  md: 9,
  lg: 12,
  xl: 16,
} as const

const resolveProgressSize = (val: ProgressSize): number => {
  if (typeof val === 'string' && val in progressTrackHeight) {
    return progressTrackHeight[val as keyof typeof progressTrackHeight]
  }
  // getSize hands back the key itself when it is not in the size scale, so an
  // unresolvable key would multiply to NaN here. A NaN height reads as no
  // height at all, and the Indicator inside asks for 100% of it, so the track
  // stops being a bar and fills whatever it is in. Fall back to the same token
  // `true` uses.
  const resolved = Number(getVariableValue(getSize(val === true ? 36 : val)))
  const base = Number.isFinite(resolved)
    ? resolved
    : Number(getVariableValue(getSize(36)))
  return Math.round(base * 0.25)
}

const getProgressSize = styled.dynamic<ProgressSize>((val) => {
  const size = resolveProgressSize(val)
  return {
    height: size,
    maxHeight: size,
    flexShrink: 1,
  }
})

// Unstyled Progress frame: the clip (overflow hidden) + the size mechanism
// (size-derived track height) only. The pill radius and theme background live in
// the thestralui skin (progress.skin.tsx).
export const ProgressFrame = styled(YStack, {
  displayName: 'Progress',
  overflow: 'hidden',

  variants: {
    size: getProgressSize,
  } as const,
})

export interface ProgressExtraProps {
  native?: import('@thestralui/core/controls/platform').NativeValue<
    'mobile' | 'ios' | 'android'
  >
  tintColor?: ColorTokens | string
  trackColor?: ColorTokens | string
  value?: number | null | undefined
  max?: number
  getValueLabel?(value: number, max: number): string
}

export type ProgressProps = GetProps<typeof ProgressFrame> & ProgressExtraProps

function hasHorizontalMargin(props: ProgressProps) {
  return (
    props.margin ||
    props.marginHorizontal ||
    props.marginLeft ||
    props.marginRight ||
    props.marginStart ||
    props.marginEnd ||
    props.marginInline ||
    props.marginInlineStart ||
    props.marginInlineEnd
  )
}

const Progress = withStaticProperties(
  createStyledHOC(
    ProgressFrame,
    function Progress(propsIn: ScopedProps<ProgressExtraProps>, forwardedRef) {
      const props: ScopedProps<ProgressProps> = propsIn
      const {
        __scopeProgress,
        native,
        tintColor,
        trackColor,
        value: valueProp,
        max: maxProp,
        getValueLabel = defaultGetValueLabel,
        size = true,
        ...progressProps
      } = props

      const max = isValidMaxNumber(maxProp) ? maxProp : DEFAULT_MAX
      const value = isValidValueNumber(valueProp, max) ? valueProp : null

      // only needed for native where we can't use percentage-based transforms
      const [width, setWidth] = useState(0)
      const [innerWidth, setInnerWidth] = useState<number>()
      const clip = !isWeb && !progressProps.asChild && progressProps.children != null
      const track = useProgressDirection(
        progressProps.direction,
        progressProps.style,
        forwardedRef
      )

      if (
        process.env.THESTRALUI_TARGET === 'native' &&
        shouldRenderNativePlatform(native)
      ) {
        const control = renderSystemProgress(
          progressProps,
          forwardedRef,
          ProgressIndicator,
          isValidValueNumber(valueProp, max) ? valueProp : null,
          max,
          getValueLabel,
          tintColor,
          trackColor,
          props.size == null || props.size === false || typeof props.size === 'object'
            ? undefined
            : resolveProgressSize(props.size)
        )
        if (control) return control
        if (process.env.NODE_ENV !== 'production')
          console.warn(
            '[ThestralUI] Progress native requires a standard indicator without asChild. Using drawn Progress.'
          )
      }
      const { direction, trackRef, style } = track
      // The skin forwards resolved dimensions in style. Bare Progress also
      // accepts them directly. Limit vertical growth to the chosen thickness.
      const layout = style as ProgressProps | undefined
      const trackHeight = progressProps.height ?? layout?.height
      const autoWidth = (progressProps.width ?? layout?.width) == null
      // A percentage would add margins outside the column. Only that case
      // needs stretch, which would otherwise override a centered row.
      const stretch =
        autoWidth &&
        (hasHorizontalMargin(progressProps) || (layout && hasHorizontalMargin(layout)))

      // Android stores the reader range as signed integers. Preserve the
      // authored domain for layout and the spoken value formatter.
      const scaled = isAndroid && max > 2147483647
      const readerMax = scaled ? 10000 : max
      const readerValue =
        value === null
          ? undefined
          : scaled
            ? Math.round((value / max) * readerMax)
            : value
      return (
        <ProgressProvider
          rtl={direction === 'rtl'}
          scope={__scopeProgress}
          value={value}
          max={max}
          width={clip ? (innerWidth ?? width) : width}
        >
          <ProgressFrame
            {...(isWeb && { 'data-progress-track': '' })}
            {...(!isWeb && { accessible: true, direction })}
            aria-valuemax={readerMax}
            {...(value == null &&
              (isWeb
                ? { 'aria-busy': true }
                : {
                    accessibilityState: {
                      ...progressProps.accessibilityState,
                      busy: true,
                    },
                  }))}
            aria-valuemin={0}
            aria-valuenow={readerValue}
            aria-valuetext={isNumber(value) ? getValueLabel(value, max) : undefined}
            role="progressbar"
            data-state={getProgressState(value, max)}
            data-value={value ?? undefined}
            data-max={max}
            size={size}
            flexGrow={autoWidth ? 1 : 0}
            {...(autoWidth &&
              (stretch ? { alignSelf: 'stretch' as const } : { width: '100%' as const }))}
            {...(trackHeight != null && { maxHeight: trackHeight })}
            {...progressProps}
            style={style}
            {...(!isWeb && {
              onLayout: (e) => {
                const newWidth = e.nativeEvent.layout.width
                if (newWidth !== width) {
                  setWidth(newWidth)
                }
                progressProps.onLayout?.(e)
              },
            })}
            ref={trackRef}
          >
            {clip ? (
              // The track's onLayout includes its padding and borders. Measure
              // the inner clipping box in Yoga's own fractional layout units.
              <YStack
                width="100%"
                height="100%"
                overflow="hidden"
                onLayout={(event) => setInnerWidth(event.nativeEvent.layout.width)}
              >
                {progressProps.children}
              </YStack>
            ) : (
              progressProps.children
            )}
          </ProgressFrame>
        </ProgressProvider>
      )
    }
  ),
  {
    Indicator: ProgressIndicator,
  }
)

export { createProgressScope, Progress, ProgressIndicator }
