// forked from radix-ui

import { composeRefs, useComposedRefs } from '@thestralui/compose-refs'
import { isAndroid, isIos, isWeb } from '@thestralui/constants'
import type { GestureReponderEvent, GetProps, ThestralUIElement } from '@thestralui/core'
import {
  createStyledHOC,
  createRefComponent,
  getConfig,
  getVariableValue,
  guardDrawnControl,
  ControlInput,
  useThemeScheme,
  resolveTextMetrics,
  styled,
  shouldRenderNativePlatform,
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
  snapValueToStep,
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

const iosRangeThumbSize = 28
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
// On Android, a parent scroll changes the page origin without a new layout.
// Move and release can hit different children, so only trust the local position
// on grant and keep one page origin for the entire contact.
function useSlideHandlers(
  {
    __scopeSlider,
    onSlideStart,
    onSlideMove,
    onSlideEnd,
  }: ScopedProps<SliderHorizontalProps>,
  sliderRef: React.RefObject<View | null>,
  { size, offset }: { size: number; offset: number },
  orientation: SliderImplProps['orientation'],
  range: [number, number]
): Pick<SliderImplProps, 'onSlideStart' | 'onSlideMove' | 'onSlideEnd'> {
  const context = useSliderContext(__scopeSlider)
  const contact = React.useRef<
    { page: number; local: number; position: number } | 'cancelled' | null
  >(null)
  const horizontal = orientation === 'horizontal'
  const edge = context.iosRange ? Math.min(iosRangeThumbSize / 2, size / 2) : 0
  const scale = linearScale([edge, size - edge], range)
  // A contact is tied to a physical frame. Once the rail moves or
  // resizes, samples in the previous coordinate system are stale.
  React.useInsertionEffect(() => {
    if (isAndroid && contact.current) contact.current = 'cancelled'
  }, [size, offset])
  function getValue(event: GestureReponderEvent, target?: 'track' | 'thumb') {
    const touch = event.nativeEvent
    const page = touch[horizontal ? 'pageX' : 'pageY']
    let position =
      isWeb || target ? touch[horizontal ? 'locationX' : 'locationY'] : page - offset
    if (isAndroid && target) {
      if (!(size > 0)) {
        contact.current = 'cancelled'
        return
      }
      // Fabric measures synchronously in the same root coordinates as pageX/Y.
      // Older hosts may answer later. Never let a late callback move the origin.
      let measured: number | undefined
      if (Number.isFinite(page)) {
        sliderRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
          if ((horizontal ? width : height) > 0) measured = horizontal ? pageX : pageY
        })
      }
      if (target === 'thumb') {
        // The contact can start anywhere on the mark, and an endpoint can
        // be inset from the edge. Start movement at the bound value.
        const value = context.values[context.valueIndexToChangeRef.current]
        if (value === undefined) return
        const percent = convertValueToPercentage(value, context.min, context.max)
        position = ((range[0] === context.min ? percent : 100 - percent) * size) / 100
      } else if (measured !== undefined) {
        position = page - measured
      }
      contact.current = Number.isFinite(page)
        ? { page, position, local: measured === undefined ? position : page - measured }
        : null
    } else if (isAndroid && !target && contact.current) {
      const start = contact.current
      if (start === 'cancelled') return
      const delta = page - start.page
      // An inset or off-center grip leaves a different amount of physical
      // travel to each edge. Map that distance to the remaining value range.
      const end = delta < 0 ? 0 : size
      const travel = end - start.local
      position =
        start.position === start.local || delta * travel <= 0
          ? start.position + delta
          : start.position + (delta / travel) * (end - start.position)
    }
    // Preserve continuous values inside the rail. A gesture can finish
    // well beyond either edge, even though the committed tick is bounded.
    if (isAndroid && !Number.isFinite(position)) return
    const value = scale(isAndroid ? clamp(position, [0, size]) : position)
    return size > 0 && Number.isFinite(value) ? value : undefined
  }
  return {
    onSlideStart(event, target) {
      const value = getValue(event, target)
      if (value !== undefined) onSlideStart?.(value, target, event)
    },
    onSlideMove(event) {
      const value = getValue(event)
      if (value !== undefined) onSlideMove?.(value, event)
    },
    onSlideEnd(event) {
      const value = getValue(event)
      contact.current = null
      if (value !== undefined) onSlideEnd?.(event, value)
    },
  }
}

/* -------------------------------------------------------------------------------------------------
 * SliderHorizontal
 * -----------------------------------------------------------------------------------------------*/

const SliderHorizontal = createRefComponent<View, SliderHorizontalProps>(
  (props: ScopedProps<SliderHorizontalProps>, forwardedRef) => {
    const { min, max, dir: direction = 'ltr', onStepKeyDown, ...sliderProps } = props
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
          {...useSlideHandlers(
            props,
            sliderRef,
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

    const measure = () => {
      sliderRef.current?.measure((_x, _y, _width, height, _pageX, pageY) => {
        setState({
          size: height,
          offset: pageY,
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
          {...useSlideHandlers(props, sliderRef, state, 'vertical', [max, min])}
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

const adjustmentActions = [{ name: 'increment' }, { name: 'decrement' }] as const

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
    const position =
      value === undefined ? 0 : convertValueToPercentage(value, context.min, context.max)
    const percent = context.iosRange ? clamp(position, [0, 100]) : position
    // Native range metadata truncates fractional values to integers. Preserve the
    // actual spoken position when that metadata cannot describe the range.
    let valueStyle: 'decimal' | 'percent' | undefined
    if (
      process.env.THESTRALUI_TARGET === 'native' &&
      (isIos || isAndroid) &&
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
    const [dimensions, setDimensions] = React.useState(() => {
      const size = thumbSize(sizeIn)
      return { size, crossSize: size, targetInset: 0 }
    })
    const { size, crossSize, targetInset } = dimensions
    const updateDimensions = useCreateShallowSetState(setDimensions)

    React.useEffect(() => {
      if (thumb) {
        context.thumbs.set(thumb, index)
        return () => {
          context.thumbs.delete(thumb)
        }
      }
    }, [thumb, context.thumbs, index])

    // Android may deliver an action queued before this thumb was disabled,
    // removed or assigned another index. Consult the last committed binding.
    const activeIndex = React.useRef<number | undefined>(undefined)
    const adjustable = value !== undefined && !thumbProps.disabled && !context.disabled
    const { androidDrag } = context
    const present = value !== undefined
    React.useInsertionEffect(() => {
      if (!androidDrag || !present) return
      if (thumbProps.disabled) androidDrag.locked.add(index)
      return () => {
        androidDrag.locked.delete(index)
        // Re-enabling or replacing an endpoint cannot resume its old drag.
        if (androidDrag.index === index) androidDrag.index = null
      }
    }, [androidDrag, present, thumbProps.disabled, index])
    React.useInsertionEffect(() => {
      if (!adjustable) return
      activeIndex.current = index
      return () => {
        activeIndex.current = undefined
      }
    }, [adjustable, index])

    if (value === undefined) return null

    // Measure from the logical start, then mirror the complete translation
    // once. Keep the centered touch host inside the rail at either limit.
    const horizontal = context.orientation === 'horizontal'
    let inset =
      horizontal && size
        ? getThumbInBoundsOffset(size, percent, isAndroid ? 1 : orientation.direction)
        : 0
    if (context.iosRange) {
      // Keep the complete knob inside both ends of the track, including RTL.
      inset = (0.5 - percent / 100) * size
    }
    if (isAndroid && orientation.size > 0) {
      const length = orientation.size
      const position = (percent / 100) * length
      const radius = Math.min(length / 2, size / 2 + targetInset)
      inset = clamp(position + inset, [radius, length - radius]) - position
    }

    const positionalStyles = horizontal
      ? {
          x: (inset - size / 2) * orientation.direction,
          y: -crossSize / 2,
          top: '50%',
          ...(size === 0 && {
            top: 'auto',
            bottom: 'auto',
          }),
        }
      : {
          x: -crossSize / 2,
          y: size / 2 - inset,
          left: '50%',
          ...(size === 0 && {
            left: 'auto',
            right: 'auto',
          }),
        }

    return (
      <SliderThumbFrame
        ref={composedRefs}
        {...(process.env.THESTRALUI_TARGET === 'native' && (isIos || isAndroid)
          ? {
              // Android's legacy adjustable tag dispatches the action but returns
              // the View's failed scroll result. The slider role also maps to SeekBar.
              ...(isIos
                ? { accessibilityRole: 'adjustable' as const }
                : { role: 'slider' as const }),
              ...(isAndroid && {
                accessible: true,
                accessibilityActions: adjustable ? adjustmentActions : [],
              }),
              onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
                if (activeIndex.current !== index) return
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
          const { layout } = e.nativeEvent
          const main = layout[orientation.sizeProp]
          // With a compact skin, layout is the mark inside the larger
          // host. A direct mark reports its position relative to the rail.
          updateDimensions({
            size: main,
            crossSize: isAndroid ? layout[horizontal ? 'height' : 'width'] : main,
            targetInset:
              isAndroid && thumbProps.render && e.currentTarget !== thumb
                ? Math.max(0, layout[horizontal ? 'x' : 'y'])
                : 0,
          })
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

function IOSRangeParts({ scope, count }: { scope?: string; count: number }) {
  const dark = useThemeScheme() === 'dark'
  const { orientation } = useSliderContext(scope)
  return (
    <>
      <SliderTrack
        __scopeSlider={scope}
        {...(orientation === 'horizontal' ? { height: 4 } : { width: 4 })}
        borderRadius={2}
        backgroundColor="#78788033"
      >
        <SliderActive
          __scopeSlider={scope}
          backgroundColor={dark ? '#0A84FF' : '#007AFF'}
        />
      </SliderTrack>
      {Array.from({ length: count }, (_, index) => (
        <SliderThumb
          key={index}
          __scopeSlider={scope}
          index={index}
          size={iosRangeThumbSize}
          width={iosRangeThumbSize}
          height={iosRangeThumbSize}
          circular
          backgroundColor="#FFFFFF"
          shadowColor="#000000"
          shadowOpacity={0.16}
          shadowRadius={3}
          shadowOffset={{ width: 0, height: 1 }}
        />
      ))}
    </>
  )
}

const SliderComponent = createRefComponent(
  (props: ScopedProps<SliderProps>, forwardedRef) => {
    const {
      name,
      native,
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
    // Reader adjustments and focus events must never retarget an active drag.
    const dragRef = React.useRef<SliderContextValue['androidDrag']>(undefined)
    if (isAndroid && !dragRef.current) {
      dragRef.current = { index: 0, locked: new Set() }
    }
    const androidDrag = dragRef.current
    const lockedThumbs = androidDrag?.locked
    const valueIndexToChangeRef = React.useRef<number>(0)
    const isHorizontal = orientation === 'horizontal'
    const direction = useDirection(sliderProps.dir)
    // We set this to true by default so that events bubble to forms without JS (SSR)
    // const isFormControl =
    //   sliderRef.current instanceof HTMLElement ? Boolean(sliderRef.current.closest('form')) : true

    const [values = [], setValues] = useControllableState({
      prop: value,
      defaultProp: defaultValue,
      transition: true,
      onChange: (next: number[]) => {
        // A controlled setter forwards even a rejected edit. updateValues
        // returns the owner's original array when no thumb can move.
        if (next === value) return
        updateThumbFocus(valueIndexToChangeRef.current)
        onValueChange(next)
      },
    })

    const platform = !isWeb && shouldRenderNativePlatform(native)
    const range = values.length > 1
    const iosRange = platform === 'ios' && range
    const systemSlider = !!platform && !iosRange
    const unsupportedGestures = !!(onSlideStart || onSlideMove || onSlideEnd)
    const customParts =
      process.env.NODE_ENV !== 'production' &&
      !!platform &&
      React.Children.toArray(sliderProps.children).some(
        (child) =>
          React.isValidElement<SliderTrackProps>(child) &&
          !!(child.props.style || child.props.backgroundColor || child.props.borderColor)
      )
    React.useEffect(() => {
      if (process.env.NODE_ENV === 'production') return
      if (customParts) {
        console.warn(
          '[ThestralUI] Native Slider uses platform styling. Omit native for custom tracks and thumbs.'
        )
      }
      if (!systemSlider) return
      if (platform === 'ios' && !isHorizontal) {
        console.warn(
          '[ThestralUI] UISlider only supports a horizontal track. Using horizontal orientation.'
        )
      }
      if (unsupportedGestures) {
        console.warn(
          '[ThestralUI] Native Slider delivers onValueChange. Omit native for onSlideStart, onSlideMove and onSlideEnd.'
        )
      }
    }, [systemSlider, platform, isHorizontal, unsupportedGestures, customParts])

    // The last partial interval has no additional tick. Clamping a rounded
    // step to the raw maximum would emit an off-grid value. Keep the
    // authored bounds for rendering and continuous gesture coordinates.
    const decimalCount = Math.max(getDecimalCount(min), getDecimalCount(step))
    const lastTick =
      (isAndroid || platform) && max > min && step > 0
        ? Math.min(
            max,
            roundValue(snapValueToStep(max, min, step, 'floor'), decimalCount)
          )
        : max
    const disabled =
      disabledProp ||
      !values.length ||
      !(lastTick > min) ||
      !(step > 0 && Number.isFinite(step))

    // Keep ordinary controlled value updates in the same gesture, but retire
    // a contact whose field, domain, or physical axis has been replaced.
    React.useInsertionEffect(() => {
      if (!androidDrag) return
      return () => {
        androidDrag.index = null
      }
    }, [
      androidDrag,
      name,
      min,
      max,
      step,
      minStepsBetweenThumbs,
      values.length,
      orientation,
      direction,
    ])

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
      const index = androidDrag ? androidDrag.index : valueIndexToChangeRef.current
      if (index == null) return
      updateValues(value, index)
      onSlideMove?.(event, value)
    }

    function snappedValue(requested: number) {
      const snapped = roundValue(snapValueToStep(requested, min, step), decimalCount)
      return clamp(snapped, [min, lastTick])
    }

    function updateValues(
      value: number | ((previous: number) => number | undefined),
      atIndex: number
    ) {
      setValues((prevValues = []) => {
        if (prevValues[atIndex] === undefined || lockedThumbs?.has(atIndex)) {
          return prevValues
        }
        const requested = typeof value === 'function' ? value(prevValues[atIndex]) : value
        if (requested === undefined) return prevValues
        const nextValue = snappedValue(requested)
        const nextValues = getNextSortedValues(prevValues, nextValue, atIndex)
        // Sorting a moving thumb past a locked neighbour changes that
        // neighbour's bound value even when it wasn't the active thumb.
        if (lockedThumbs?.size) {
          for (const index of lockedThumbs) {
            if (nextValues[index] !== prevValues[index]) return prevValues
          }
        }
        if (hasMinStepsBetweenValues(nextValues, minStepsBetweenThumbs, step)) {
          const nextIndex =
            androidDrag && nextValues[atIndex] === nextValue
              ? atIndex
              : nextValues.indexOf(nextValue)
          if (androidDrag && typeof value === 'number') androidDrag.index = nextIndex
          valueIndexToChangeRef.current = nextIndex
          return String(nextValues) === String(prevValues) ? prevValues : nextValues
        }
        return prevValues
      })
    }

    const stepThumb = useEvent((index: number, steps: number) => {
      if (disabled) return
      updateValues((previous) => {
        if (!isAndroid) return previous + step * steps
        // A restored value may predate a change to the step. Count the
        // nearest tick as the first move only when it lies ahead, and
        // never pull a value above the last tick down on an increment.
        if (steps > 0 ? previous >= lastTick : previous <= min) return
        const nearest = roundValue(snapValueToStep(previous, min, step), decimalCount)
        const direction = Math.sign(steps)
        const first = (nearest - previous) * direction > 0 ? direction : 0
        return nearest + step * (steps - first)
      }, index)
    })

    if (systemSlider) {
      const { width, height, style } = sliderProps
      // Coalesce samples at the same step within this binding. The owner's
      // rendered value can lag the drag, including when the thumb returns to it.
      let proposed: number | undefined
      return (
        <ControlInput
          component={range ? 'SliderRange' : 'Slider'}
          ref={composedRefs}
          label={sliderProps['aria-label'] ?? sliderProps.accessibilityLabel ?? name}
          testID={sliderProps.testID}
          onLayout={sliderProps.onLayout}
          style={[
            width != null && { width },
            height != null && { height },
            style,
            { maxWidth: '100%' },
          ]}
          disabled={disabled}
          value={range ? JSON.stringify(values) : (values[0] ?? min)}
          min={min}
          max={lastTick}
          step={step}
          minStepsBetweenThumbs={range ? minStepsBetweenThumbs : undefined}
          orientation={isAndroid ? orientation : 'horizontal'}
          direction={direction}
          onChange={(next, propose) => {
            if (!range) {
              const requested = Number(next)
              if (!Number.isFinite(requested)) return
              if (platform === 'ios' && value !== undefined) {
                const position = snappedValue(requested)
                if (position === proposed) return
                proposed = position
                setValues([position])
              } else updateValues(requested, 0)
              return
            }
            // Material reports all thumbs in a single edit. Never apply just
            // one endpoint of a rejected range or a previous field's edit.
            let positions: unknown
            try {
              positions = JSON.parse(String(next))
            } catch {
              return
            }
            if (
              !Array.isArray(positions) ||
              positions.length !== values.length ||
              !positions.every(Number.isFinite)
            )
              return
            const snapped = positions.map(snappedValue)
            // Material already filters unchanged native edits. A queued edit
            // back to the rendered range still supersedes the previous one.
            if (
              snapped.every((x, i) => !i || x >= snapped[i - 1]) &&
              hasMinStepsBetweenValues(snapped, minStepsBetweenThumbs, step)
            ) {
              propose?.(JSON.stringify(snapped))
              setValues(snapped)
            }
          }}
        />
      )
    }
    if (iosRange) {
      if (!guardDrawnControl('SliderRange', 'UIKit has no multi-thumb slider.'))
        return null
    } else if (!guardDrawnControl('Slider', 'same-style Slider', 'same-style'))
      return null
    const SliderOriented = isHorizontal ? SliderHorizontal : SliderVertical

    return (
      <SliderProvider
        scope={props.__scopeSlider}
        disabled={disabled}
        min={min}
        max={max}
        valueIndexToChangeRef={valueIndexToChangeRef}
        thumbs={thumbRefs.current}
        androidDrag={androidDrag}
        iosRange={iosRange}
        onRangeLayout={iosRange ? sliderProps.onLayout : undefined}
        values={values}
        stepThumb={stepThumb}
        orientation={orientation}
        size={sizeProp}
      >
        <SliderOriented
          aria-disabled={disabled}
          data-disabled={disabled ? '' : undefined}
          {...sliderProps}
          {...(iosRange && {
            maxWidth: '100%',
            opacity: disabled ? 0.4 : 1,
            ...(isHorizontal
              ? { height: sliderProps.height ?? 44, alignSelf: 'stretch' as const }
              : { width: sliderProps.width ?? 44, height: sliderProps.height ?? 160 }),
            children: <IOSRangeParts scope={props.__scopeSlider} count={values.length} />,
          })}
          dir={isHorizontal ? direction : sliderProps.dir}
          ref={composedRefs as any}
          min={min}
          max={max}
          onSlideEnd={
            disabled
              ? undefined
              : (event, value) => {
                  if (androidDrag?.index !== null) onSlideEnd?.(event, value)
                }
          }
          onSlideStart={
            disabled
              ? undefined
              : (value: number, target, event) => {
                  const index =
                    target === 'thumb'
                      ? valueIndexToChangeRef.current
                      : getClosestValueIndex(values, value)
                  if (androidDrag) {
                    androidDrag.index = androidDrag.locked.has(index) ? null : index
                    if (androidDrag.index === null) return
                  }
                  // A track press moves immediately. A thumb waits for movement.
                  if (target !== 'thumb') updateValues(value, index)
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
