// forked from radix-ui

import { composeRefs, useComposedRefs } from '@thestralui/compose-refs'
import { isIos, isWeb } from '@thestralui/constants'
import type { GestureReponderEvent, GetProps, ThestralUIElement } from '@thestralui/core'
import {
  createStyledHOC,
  createRefComponent,
  getConfig,
  getVariableValue,
  resolveTextMetrics,
  styled,
  useConfiguration,
  useCreateShallowSetState,
  useEvent,
  useMessages,
} from '@thestralui/core'
import { clamp, composeEventHandlers, withStaticProperties } from '@thestralui/helpers'
import { YStack } from '@thestralui/stacks'
import { useControllableState } from '@thestralui/use-controllable-state'
import { useDirection } from '@thestralui/use-direction'
import * as React from 'react'
import type {
  AccessibilityActionEvent,
  ViewInstance as View,
} from '@thestralui/react-native-types'

import {
  ARROW_KEYS,
  BACK_KEYS,
  PAGE_KEYS,
  SLIDER_NAME,
  SliderOrientationProvider,
  SliderProvider,
  useSliderContext,
  useSliderOrientationContext,
} from './constants'
import {
  convertValueToPercentage,
  getClosestValueIndex,
  getDecimalCount,
  getLabel,
  getNextSortedValues,
  getThumbInBoundsOffset,
  hasMinStepsBetweenValues,
  linearScale,
  roundValue,
} from './helpers'
import { SliderFrame, SliderImpl } from './SliderImpl'
import type {
  ScopedProps,
  SliderContextValue,
  SliderHorizontalProps,
  SliderImplProps,
  SliderProps,
  SliderTrackProps,
  SliderVerticalProps,
} from './types'

const activeSliderMeasureListeners = new Set<Function>()
let activeSliderMeasureInterval: ReturnType<typeof setInterval> | undefined

// run an interval on web as using translate can move things at any moment
// without triggering layout or intersection observers
function addActiveSliderMeasureListener(listener: Function) {
  activeSliderMeasureListeners.add(listener)
  if (
    process.env.THESTRALUI_TARGET === 'web' &&
    activeSliderMeasureInterval === undefined &&
    !process.env.THESTRALUI_DISABLE_SLIDER_INTERVAL
  ) {
    activeSliderMeasureInterval = setInterval(() => {
      activeSliderMeasureListeners.forEach((cb) => cb())
    }, 1000)
  }
}

function removeActiveSliderMeasureListener(listener: Function) {
  activeSliderMeasureListeners.delete(listener)
  if (!activeSliderMeasureListeners.size && activeSliderMeasureInterval !== undefined) {
    clearInterval(activeSliderMeasureInterval)
    activeSliderMeasureInterval = undefined
  }
}

// on web a responder event's pageX/pageY come straight off the DOM event and are
// document-relative, while `measure` reports the track through getBoundingClientRect
// and is viewport-relative. subtracting the cached offset therefore mixes origins and
// the thumb lags the cursor by exactly the page scroll (#4146). locationX/locationY
// are `client - track.getBoundingClientRect()`, read fresh on every event, so they
// need no offset at all - which is why onSlideStart was already correct. that also
// closes the window where the cached offset is stale: nothing re-measures on scroll,
// only on resize, an IntersectionObserver threshold crossing, and a 1s interval.
// native measures the track and the touch against the screen, so it keeps the offset.
function getSlideHandlers(
  { onSlideStart, onSlideMove, onSlideEnd }: SliderHorizontalProps,
  { size, offset }: { size: number; offset: number },
  orientation: SliderImplProps['orientation'],
  range: [number, number]
): Pick<SliderImplProps, 'onSlideStart' | 'onSlideMove' | 'onSlideEnd'> {
  const horizontal = orientation === 'horizontal'
  const scale = linearScale([0, size], range)
  function getValue(event: GestureReponderEvent, start = false) {
    const touch = event.nativeEvent
    const position =
      isWeb || start
        ? touch[horizontal ? 'locationX' : 'locationY']
        : touch[horizontal ? 'pageX' : 'pageY'] - offset
    const value = scale(position)
    return size > 0 && Number.isFinite(value) ? value : undefined
  }
  return {
    onSlideStart(event, target) {
      const value = getValue(event, true)
      if (value !== undefined) onSlideStart?.(value, target, event)
    },
    onSlideMove(event) {
      const value = getValue(event)
      if (value !== undefined) onSlideMove?.(value, event)
    },
    onSlideEnd(event) {
      const value = getValue(event)
      if (value !== undefined) onSlideEnd?.(event, value)
    },
  }
}

/* -------------------------------------------------------------------------------------------------
 * SliderHorizontal
 * -----------------------------------------------------------------------------------------------*/

const SliderHorizontal = createRefComponent<View, SliderHorizontalProps>(
  (props: ScopedProps<SliderHorizontalProps>, forwardedRef) => {
    const { min, max, dir, onStepKeyDown, ...sliderProps } = props
    const direction = useDirection(dir)
    const isDirectionLTR = direction === 'ltr'
    const sliderRef = React.useRef<View>(null)
    const [state, setState_] = React.useState(() => ({ size: 0, offset: 0 }))
    const setState = useCreateShallowSetState(setState_)

    const measure = () => {
      sliderRef.current?.measure((_x, _y, width, _height, pageX, _pageY) => {
        setState({
          size: width,
          offset: pageX,
        })
      })
    }

    if (process.env.THESTRALUI_TARGET === 'web') {
      useSliderMeasure(sliderRef, measure)
    }

    return (
      <SliderOrientationProvider
        scope={props.__scopeSlider}
        startEdge={isDirectionLTR ? 'left' : 'right'}
        endEdge={isDirectionLTR ? 'right' : 'left'}
        direction={isDirectionLTR ? 1 : -1}
        sizeProp="width"
        size={state.size}
      >
        <SliderImpl
          ref={composeRefs(forwardedRef, sliderRef) as any}
          dir={direction}
          {...sliderProps}
          orientation="horizontal"
          onLayout={measure}
          {...getSlideHandlers(
            props,
            state,
            'horizontal',
            isDirectionLTR ? [min, max] : [max, min]
          )}
          onStepKeyDown={(event) => {
            const isBackKey = BACK_KEYS[direction].includes(event.key)
            onStepKeyDown?.({ event, direction: isBackKey ? -1 : 1 })
          }}
        />
      </SliderOrientationProvider>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * SliderVertical
 * -----------------------------------------------------------------------------------------------*/

const SliderVertical = createRefComponent<View, SliderVerticalProps>(
  (props: ScopedProps<SliderVerticalProps>, forwardedRef) => {
    const { min, max, onStepKeyDown, ...sliderProps } = props
    const [state, setState_] = React.useState(() => ({ size: 0, offset: 0 }))
    const setState = useCreateShallowSetState(setState_)
    const sliderRef = React.useRef<View>(null)
    const { insets } = useConfiguration()
    const insetTop = isIos ? (insets?.top ?? 0) : 0

    const measure = () => {
      sliderRef.current?.measure((_x, _y, _width, height, _pageX, pageY) => {
        setState({
          size: height,
          offset: pageY + insetTop,
        })
      })
    }

    if (process.env.THESTRALUI_TARGET === 'web') {
      useSliderMeasure(sliderRef, measure)
    }

    return (
      <SliderOrientationProvider
        scope={props.__scopeSlider}
        startEdge="bottom"
        endEdge="top"
        sizeProp="height"
        size={state.size}
        direction={1}
      >
        <SliderImpl
          ref={composeRefs(forwardedRef, sliderRef) as any}
          {...sliderProps}
          orientation="vertical"
          onLayout={measure}
          {...getSlideHandlers(props, state, 'vertical', [max, min])}
          onStepKeyDown={(event) => {
            const isBackKey = BACK_KEYS.ltr.includes(event.key)
            onStepKeyDown?.({ event, direction: isBackKey ? -1 : 1 })
          }}
        />
      </SliderOrientationProvider>
    )
  }
)

function useSliderMeasure(sliderRef: React.RefObject<View | null>, measure: () => void) {
  const measureLayout = useEvent(measure)
  React.useEffect(() => {
    const node = sliderRef.current as any as HTMLDivElement
    if (!node) return

    let measureTm: ReturnType<typeof setTimeout> | undefined
    const debouncedMeasure = () => {
      clearTimeout(measureTm)
      measureTm = setTimeout(measureLayout, 200)
    }

    const io = new IntersectionObserver(
      (entries) => {
        debouncedMeasure()
        if (entries?.[0].isIntersecting) {
          addActiveSliderMeasureListener(debouncedMeasure)
        } else {
          removeActiveSliderMeasureListener(debouncedMeasure)
        }
      },
      {
        root: null,
        rootMargin: '0px',
        threshold: [0, 0.5, 1.0],
      }
    )

    io.observe(node)
    window.addEventListener('resize', debouncedMeasure)

    return () => {
      clearTimeout(measureTm)
      window.removeEventListener('resize', debouncedMeasure)
      removeActiveSliderMeasureListener(debouncedMeasure)
      io.disconnect()
    }
  }, [sliderRef, measureLayout])
}

/* -------------------------------------------------------------------------------------------------
 * SliderTrack
 * -----------------------------------------------------------------------------------------------*/

type SliderTrackElement = ThestralUIElement

// Unstyled track frame: fill + clip only. Track color and radius live in the
// thestralui skin (code/ui/thestralui/src/components/Slider.tsx).
export const SliderTrackFrame = styled(SliderFrame, {
  displayName: 'Slider',
  height: '100%',
  width: '100%',
  position: 'relative',
  overflow: 'hidden',
})

// createStyledHOC (not createRefComponent) so the thestralui skin can layer track
// color/radius via styled(Slider.Track, { ... }); the render body is unchanged.
const SliderTrack = createStyledHOC(
  SliderTrackFrame,
  function SliderTrack(props: ScopedProps<SliderTrackProps>, forwardedRef) {
    const { __scopeSlider, ...trackProps } = props
    const context = useSliderContext(__scopeSlider)
    return (
      <SliderTrackFrame
        data-disabled={context.disabled ? '' : undefined}
        data-orientation={context.orientation}
        orientation={context.orientation}
        {...trackProps}
        ref={forwardedRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * SliderActive
 * -----------------------------------------------------------------------------------------------*/

// Unstyled active-range frame: positioning only. Fill color and radius live in
// the thestralui skin.
export const SliderActiveFrame = styled(SliderFrame, {
  displayName: 'SliderActive',
  position: 'absolute',
  pointerEvents: 'box-none',
})

type SliderActiveProps = GetProps<typeof SliderActiveFrame>

// createStyledHOC so the thestralui skin can layer active-range color/radius via
// styled(Slider.TrackActive, { ... }); the render body is unchanged.
const SliderActive = createStyledHOC(
  SliderActiveFrame,
  function SliderActive(props: ScopedProps<SliderActiveProps>, forwardedRef) {
    const { __scopeSlider, ...rangeProps } = props
    const context = useSliderContext(__scopeSlider)
    const orientation = useSliderOrientationContext(__scopeSlider)
    const valuesCount = context.values.length
    const percentages = context.values.map((value) =>
      convertValueToPercentage(value, context.min, context.max)
    )
    const offsetStart = valuesCount > 1 ? Math.min(...percentages) : 0
    const offsetEnd = valuesCount ? 100 - Math.max(...percentages) : 100

    return (
      <SliderActiveFrame
        orientation={context.orientation}
        data-orientation={context.orientation}
        data-disabled={context.disabled ? '' : undefined}
        {...rangeProps}
        ref={forwardedRef}
        {...{
          [orientation.startEdge]: `${offsetStart}%`,
          [orientation.endEdge]: `${offsetEnd}%`,
        }}
        {...(orientation.sizeProp === 'width'
          ? {
              height: '100%',
            }
          : {
              left: 0,
              right: 0,
            })}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * SliderThumb
 * -----------------------------------------------------------------------------------------------*/

// the thumb's px before its first layout: a number as given, a font size key
// measured as that font's line height, otherwise 20. skins pass px through the
// root's `size`; the thumb re-measures itself on layout either way.
const thumbSize = (val: string | number | boolean | null | undefined) => {
  if (typeof val === 'number') return val
  if (typeof val === 'string') {
    const conf = getConfig()
    const font = conf.fontsParsed[conf.defaultFontToken]
    const fontSize = font?.size[val]
    if (fontSize != null) {
      const metrics: Record<string, unknown> = {
        fontSize: Number.parseFloat(String(getVariableValue(fontSize))),
      }
      const lineHeight = font?.lineHeight?.[val]
      resolveTextMetrics(
        metrics,
        typeof lineHeight === 'number' ? `${lineHeight}px` : lineHeight
      )
      return (metrics.lineHeight ?? metrics.fontSize) as number
    }
  }
  return 20
}

// Unstyled thumb frame: positioning + the circular shape modifier (opt-in, off
// by default). Hit-target dimensions, border, background, and hover/press/focus
// color styling live in the thestralui skin.
export const SliderThumbFrame = styled(YStack, {
  displayName: 'SliderThumb',
  position: 'absolute',

  variants: {
    circular: {
      true: {
        borderRadius: 100_000,
        padding: 0,
      },
    },

    // opt-in v2-compat elevate (formerly from ThemeableStack), off by default.
    // On the frame (the animated node), not a skin wrapper — a variant block on a
    // wrapper breaks the native animation driver's interpolation.
    elevate: {
      true: {
        shadowColor: 'shadow-color',
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
      },
    },
  } as const,
})

export interface SliderThumbExtraProps {
  index?: number
  /** thumb px before its first layout: a number, or a font size key */
  size?: string | number | boolean
}

export type SliderThumbProps = GetProps<typeof SliderThumbFrame> & SliderThumbExtraProps

function spokenValueFormatter(style: 'decimal' | 'percent', language?: string) {
  const options: Intl.NumberFormatOptions =
    style === 'percent'
      ? { style, maximumFractionDigits: 3 }
      : { style, maximumSignificantDigits: 21 }
  try {
    return new Intl.NumberFormat(language, options)
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    return new Intl.NumberFormat(undefined, options)
  }
}

const SliderThumb = createStyledHOC(
  SliderThumbFrame,
  function SliderThumb(props: ScopedProps<SliderThumbProps>, forwardedRef) {
    const { __scopeSlider, index = 0, circular, size: sizeProp, ...thumbProps } = props
    const context = useSliderContext(__scopeSlider)
    const orientation = useSliderOrientationContext(__scopeSlider)
    const [thumb, setThumb] = React.useState<ThestralUIElement | null>(null)
    const composedRefs = useComposedRefs(forwardedRef, setThumb as any)

    // We cast because index could be `-1` which would return undefined
    const value = context.values[index] as number | undefined
    const percent =
      value === undefined ? 0 : convertValueToPercentage(value, context.min, context.max)
    // Fabric truncates the numeric fields to integers, then divides now by
    // (max - min) without subtracting min. Preserve the actual spoken position.
    let valueStyle: 'decimal' | 'percent' | undefined
    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      isIos &&
      thumbProps['aria-valuetext'] == null &&
      thumbProps.accessibilityValue?.text == null &&
      value !== undefined &&
      Number.isFinite(value) &&
      Number.isFinite(percent)
    ) {
      if (context.max === context.min) {
        valueStyle = 'decimal'
      } else if (
        context.min !== 0 ||
        !Number.isInteger(value) ||
        !Number.isInteger(context.max) ||
        context.max > 2_147_483_647
      ) {
        valueStyle = 'percent'
      }
    }
    const { accessibilityLanguage } = thumbProps
    const formatter = React.useMemo(
      () => valueStyle && spokenValueFormatter(valueStyle, accessibilityLanguage),
      [valueStyle, accessibilityLanguage]
    )
    const valueText =
      formatter && value !== undefined
        ? formatter.format(valueStyle === 'percent' ? percent / 100 : value)
        : thumbProps['aria-valuetext']
    const messages = useMessages()
    const label = getLabel(index, context.values.length, messages)
    const sizeIn = (sizeProp ?? context.size ?? true) as string | number | boolean
    // for SSR
    const [size, setSize] = React.useState(() => thumbSize(sizeIn))

    const thumbInBoundsOffset = size
      ? getThumbInBoundsOffset(size, percent, orientation.direction)
      : 0

    React.useEffect(() => {
      if (thumb) {
        context.thumbs.set(thumb, index)
        return () => {
          context.thumbs.delete(thumb)
        }
      }
    }, [thumb, context.thumbs, index])

    if (value === undefined) return null

    const positionalStyles =
      context.orientation === 'horizontal'
        ? {
            x: (thumbInBoundsOffset - size / 2) * orientation.direction,
            y: -size / 2,
            top: '50%',
            ...(size === 0 && {
              top: 'auto',
              bottom: 'auto',
            }),
          }
        : {
            x: -size / 2,
            y: size / 2,
            left: '50%',
            ...(size === 0 && {
              left: 'auto',
              right: 'auto',
            }),
          }

    return (
      <SliderThumbFrame
        ref={composedRefs}
        {...(process.env.THESTRALUI_TARGET === 'native' && isIos
          ? {
              accessibilityRole: 'adjustable' as const,
              onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
                if (thumbProps.disabled) return
                if (nativeEvent.actionName === 'increment') context.stepThumb(index, 1)
                if (nativeEvent.actionName === 'decrement') context.stepThumb(index, -1)
              },
            }
          : { role: 'slider' as const })}
        aria-label={props['aria-label'] || label}
        aria-valuemin={context.min}
        aria-valuenow={value}
        aria-valuemax={context.max}
        aria-orientation={context.orientation}
        disabled={context.disabled}
        data-orientation={context.orientation}
        data-disabled={context.disabled ? '' : undefined}
        tabIndex={context.disabled ? undefined : 0}
        {...positionalStyles}
        {...{
          [orientation.startEdge]: `${percent}%`,
        }}
        circular={circular}
        {...thumbProps}
        aria-valuetext={valueText}
        onLayout={(e) => {
          setSize(e.nativeEvent.layout[orientation.sizeProp])
        }}
        onFocus={composeEventHandlers(props.onFocus, () => {
          context.valueIndexToChangeRef.current = index
        })}
      />
    )
  },
  {
    staticConfig: {
      memo: true,
    },
  }
)

/* -------------------------------------------------------------------------------------------------
 * Slider
 * -----------------------------------------------------------------------------------------------*/

const SliderComponent = createRefComponent(
  (props: ScopedProps<SliderProps>, forwardedRef) => {
    const {
      name,
      min = 0,
      max = 100,
      step = 1,
      orientation = 'horizontal',
      disabled: disabledProp = false,
      minStepsBetweenThumbs = 0,
      defaultValue = [min],
      value,
      onValueChange = () => {},
      size: sizeProp,
      onSlideEnd,
      onSlideMove,
      onSlideStart,
      ...sliderProps
    } = props
    const sliderRef = React.useRef<View>(null)
    const composedRefs = useComposedRefs(sliderRef, forwardedRef)
    const thumbRefs = React.useRef<SliderContextValue['thumbs']>(new Map())
    const valueIndexToChangeRef = React.useRef<number>(0)
    const isHorizontal = orientation === 'horizontal'
    // We set this to true by default so that events bubble to forms without JS (SSR)
    // const isFormControl =
    //   sliderRef.current instanceof HTMLElement ? Boolean(sliderRef.current.closest('form')) : true

    const [values = [], setValues] = useControllableState({
      prop: value,
      defaultProp: defaultValue,
      transition: true,
      onChange: (value: number[]) => {
        updateThumbFocus(valueIndexToChangeRef.current)
        onValueChange(value)
      },
    })

    const disabled =
      disabledProp ||
      !values.length ||
      !(max > min) ||
      !(step > 0 && Number.isFinite(step))

    if (isWeb) {
      React.useEffect(() => {
        // @ts-ignore
        const node = sliderRef.current as HTMLElement
        if (!node) return
        const preventDefault = (e: TouchEvent) => {
          e.preventDefault()
        }
        node.addEventListener('touchstart', preventDefault)
        return () => {
          node.removeEventListener('touchstart', preventDefault)
        }
      }, [])
    }

    function updateThumbFocus(focusIndex: number) {
      // Thumbs are not focusable on native
      if (!isWeb) return
      // onChange runs after a deferred commit: don't pull back focus the user has
      // since moved to another control
      const active = document.activeElement
      const root = sliderRef.current as unknown as HTMLElement | null
      if (active && active !== document.body && root && !root.contains(active)) return

      for (const [node, index] of thumbRefs.current.entries()) {
        if (index === focusIndex) {
          node.focus()
          return
        }
      }
    }

    function handleSlideMove(value: number, event: GestureReponderEvent) {
      updateValues(value, valueIndexToChangeRef.current)
      onSlideMove?.(event, value)
    }

    function updateValues(
      value: number | ((previous: number) => number),
      atIndex: number
    ) {
      const decimalCount = Math.max(getDecimalCount(min), getDecimalCount(step))
      setValues((prevValues = []) => {
        if (prevValues[atIndex] === undefined) {
          return prevValues
        }
        const requested = typeof value === 'function' ? value(prevValues[atIndex]) : value
        const snapToStep = roundValue(
          Math.round((requested - min) / step) * step + min,
          decimalCount
        )
        const nextValue = clamp(snapToStep, [min, max])
        const nextValues = getNextSortedValues(prevValues, nextValue, atIndex)
        if (hasMinStepsBetweenValues(nextValues, minStepsBetweenThumbs * step)) {
          valueIndexToChangeRef.current = nextValues.indexOf(nextValue)
          return String(nextValues) === String(prevValues) ? prevValues : nextValues
        }
        return prevValues
      })
    }

    const stepThumb = useEvent((index: number, steps: number) => {
      if (!disabled) updateValues((previous) => previous + step * steps, index)
    })

    const SliderOriented = isHorizontal ? SliderHorizontal : SliderVertical

    return (
      <SliderProvider
        scope={props.__scopeSlider}
        disabled={disabled}
        min={min}
        max={max}
        valueIndexToChangeRef={valueIndexToChangeRef}
        thumbs={thumbRefs.current}
        values={values}
        stepThumb={stepThumb}
        orientation={orientation}
        size={sizeProp}
      >
        <SliderOriented
          aria-disabled={disabled}
          data-disabled={disabled ? '' : undefined}
          {...sliderProps}
          ref={composedRefs as any}
          min={min}
          max={max}
          onSlideEnd={disabled ? undefined : onSlideEnd}
          onSlideStart={
            disabled
              ? undefined
              : (value: number, target, event) => {
                  // when starting on the track, move it right away
                  // when starting on thumb, dont jump until movemenet as it feels weird
                  if (target !== 'thumb') {
                    const closestIndex = getClosestValueIndex(values, value)
                    updateValues(value, closestIndex)
                  }
                  onSlideStart?.(event, value, target)
                }
          }
          onSlideMove={disabled ? undefined : handleSlideMove}
          onHomeKeyDown={() => !disabled && updateValues(min, 0)}
          onEndKeyDown={() => !disabled && updateValues(max, values.length - 1)}
          onStepKeyDown={({ event, direction: stepDirection }) => {
            if (!disabled) {
              const isPageKey = PAGE_KEYS.includes(event.key)
              const isSkipKey =
                isPageKey || (event.shiftKey && ARROW_KEYS.includes(event.key))
              const multiplier = isSkipKey ? 10 : 1
              stepThumb(valueIndexToChangeRef.current, multiplier * stepDirection)
            }
          }}
        />
        {isWeb &&
          name &&
          values.map((value, index) => (
            <input key={index} type="hidden" name={name} value={value} />
          ))}
      </SliderProvider>
    )
  }
)

const Slider = withStaticProperties(SliderComponent, {
  Track: SliderTrack,
  TrackActive: SliderActive,
  Thumb: SliderThumb,
})

Slider.displayName = SLIDER_NAME

const Track = SliderTrack
const Range = SliderActive
const Thumb = SliderThumb

export {
  Range,
  Slider,
  SliderThumb,
  SliderTrack,
  SliderActive,
  Thumb,
  //
  Track,
}

export type { SliderProps, SliderActiveProps, SliderTrackProps }
