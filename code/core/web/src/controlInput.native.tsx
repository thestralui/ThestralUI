import { getNativeCapabilities } from '@thestralui/constants'
import { nativeControlView } from '@thestralui/native'
import type { GestureResponderEvent } from '@thestralui/react-native-types'
import {
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactElement,
} from 'react'
import { processColor, useColorScheme } from 'react-native'
import { useThemeScheme } from './hooks/useThemeName'
import type { InputProps, InputValue } from './controlInput'
import { getVariableValue } from './createVariable'

type HostProps = Pick<
  InputProps,
  'style' | 'onLayout' | 'testID' | 'ref' | 'pointerEvents'
> & {
  configuration: object
  onInputSlide?: (
    event: GestureResponderEvent & {
      nativeEvent: { phase: 'start' | 'move' | 'end'; position: number; slideID: string }
    }
  ) => void
  onInputSize: (event: { nativeEvent: { height: number; width?: number } }) => void
  onInputChange: (
    event: GestureResponderEvent & {
      nativeEvent: {
        value: InputValue
        previousValue?: string
        stepContext?: string
        inputID?: string
        checkboxID?: string
        checkboxEventCount?: number
        sliderID?: string
        sliderEventCount?: number
      }
    }
  ) => void
}

const inputHosts = {
  Select: nativeControlView<HostProps>('Select'),
  Slider: nativeControlView<HostProps>('Slider'),
  SliderRange: nativeControlView<HostProps>('SliderRange'),
  ToggleGroup: nativeControlView<HostProps>('ToggleGroup'),
  ToggleGroupMultiple: nativeControlView<HostProps>('ToggleGroupMultiple'),
  Switch: nativeControlView<HostProps>('SystemToggle'),
  Checkbox: nativeControlView<HostProps>('Checkbox'),
  RadioGroup: nativeControlView<HostProps>('RadioGroup'),
} satisfies Record<InputProps['component'], React.ComponentType<HostProps>>

// Like the native search field, record the latest edit without scheduling a render.
function createInputEvents() {
  let count = 0
  return {
    get count() {
      return count
    },
    record(next: number) {
      count = next
    },
  }
}

/** Shared by the composable UI primitives, which must not import their skins. */
export function ControlInput({
  component,
  accentColor,
  ref,
  onLayout,
  style,
  layoutProps,
  hostProps,
  pointerEvents,
  onChange: listener,
  onSlide,
  onPress,
  ...props
}: InputProps): ReactElement | null {
  const deviceScheme = useColorScheme()
  const scheme = useThemeScheme() ?? deviceScheme ?? undefined
  const Host = inputHosts[component]
  const android = getNativeCapabilities().platform === 'android'
  const { disabled, testID, options } = props
  const [size, setSize] = useState<{ height: number; width?: number }>()
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  const current = useRef<{
    token: string
    field: string
    onChange: InputProps['onChange']
    onPress: InputProps['onPress']
  } | null>(null)
  const iosCheckbox = !android && component === 'Checkbox'
  const queued =
    iosCheckbox ||
    (android &&
      (component === 'SliderRange' ||
        component === 'ToggleGroupMultiple' ||
        component === 'Switch' ||
        component === 'Slider'))
  const field = JSON.stringify([
    component,
    testID,
    hostProps?.nativeID,
    disabled,
    options,
    props.min,
    props.max,
    props.step,
    props.orientation,
    props.minStepsBetweenThumbs,
    props.disabledThumbs,
    props.allowDeselect,
    queued && props.direction,
  ])
  const instance = useId()
  const sliderID = !android && component === 'Slider' ? instance + ':' + field : undefined
  const checkboxID = iosCheckbox ? instance + ':' + field : undefined
  const [inputEvents] = useState(createInputEvents)
  // Slider supplies a new listener with each owner render, including when
  // it rejects an edit. Size and appearance updates keep the previous pair.
  const { value, onChange, sliderEventCount } = useMemo(
    () => ({
      value: props.value,
      onChange: listener,
      sliderEventCount: inputEvents.count,
    }),
    [props.value, listener, inputEvents]
  )
  const [binding, setBinding] = useState({ field, value, revision, generation: 0 })
  if (
    binding.field !== field ||
    !Object.is(binding.value, value) ||
    binding.revision !== revision
  )
    setBinding({ field, value, revision, generation: binding.generation + 1 })
  const token = instance + ':' + binding.generation
  const edits = useRef<
    | {
        field: string
        token: string
        previous: Map<string, string>
        proposed?: string
        onChange: InputProps['onChange']
      }
    | undefined
  >(undefined)
  useLayoutEffect(() => {
    current.current = { token, field, onChange, onPress }
    if (queued) {
      const prior = edits.current
      if (prior?.token === token) {
        prior.onChange = onChange
      } else {
        // Native controls may have emitted the rest of the gesture before
        // receiving this commit. A veto or a different field ends the chain.
        const previous =
          prior?.field === field && prior.proposed === String(value)
            ? prior.previous
            : new Map<string, string>()
        previous.set(token, String(value))
        edits.current = { field, token, previous, onChange }
      }
    } else edits.current = undefined
    return () => {
      current.current = null
    }
  }, [token, field, value, queued, onChange, onPress])
  const radio = component === 'RadioGroup'
  const accent = radio && accentColor != null ? processColor(accentColor) : undefined
  const checkbox = component === 'Checkbox'
  const picker = component === 'Select'
  const slider = component === 'Slider' || component === 'SliderRange'
  const vertical = slider && android && props.orientation === 'vertical'
  const segments = component === 'ToggleGroup' || component === 'ToggleGroupMultiple'
  const stretch = (slider && !vertical) || segments || (radio && !android)
  const kind = {
    Select: android ? 'picker' : 'menu',
    Slider: 'slider',
    SliderRange: 'range',
    ToggleGroup: 'segments',
    ToggleGroupMultiple: 'multiSegments',
    Switch: 'toggle',
    Checkbox: 'checkbox',
    RadioGroup: android ? 'radio' : 'inline',
  }[component]
  const configuration = {
    ...props,
    ...(accent != null && {
      accentColor: android && typeof accent === 'number' ? accent | 0 : accent,
    }),
    scheme,
    ...(android && { dark: scheme === 'dark' }),
    // VoiceOver focuses the inner UISwitch, not its Expo host.
    ...(!android &&
      component === 'Switch' && { accessibilityHint: hostProps?.accessibilityHint }),
    kind,
    revision,
    stepContext: token,
    ...(slider && onSlide && { slideID: instance + ':' + field }),
    ...(sliderID && { sliderID, sliderEventCount }),
    ...(checkboxID && { checkboxID, checkboxEventCount: inputEvents.count }),
    ...(picker && { presentation: android ? 'dropdown' : 'menu' }),
    value: android || checkbox ? String(value) : value,
    ...(radio &&
      !android && {
        // A single-choice list marks just the chosen row. Keep the visible
        // radio circle when each option owns a separate control.
        inlineIndicator: options ? 'checkmark' : 'radio',
        // A whole inline list carries the group's string selection. A single
        // independently mounted radio exposes a boolean checked state.
        ...(!options && {
          // UIKit puts the configuration ID on the list. The single cell
          // is the accessible action and must own that ID instead.
          testID: undefined,
          options: [{ label: props.label ?? '', value: 'true', disabled, testID }],
          value: value ? 'true' : '',
        }),
      }),
  }
  // A compact title can be shorter than the platform tap target. Keep the
  // menu anchor large enough to tap, and grow it for a wrapped title.
  const targetHeight = android ? 48 : 44
  const measuredHeight = size?.height ?? targetHeight
  const frame = {
    height: vertical
      ? 160
      : picker
        ? Math.max(targetHeight, measuredHeight)
        : measuredHeight,
    width: stretch
      ? undefined
      : (size?.width ?? (picker ? 160 : component === 'Switch' ? 56 : 48)),
    // Stretch alone sizes the cross axis. An inline radio beside its
    // caption still needs a measurable width before UIKit reports a size.
    ...(radio && !android && { minWidth: targetHeight }),
    alignSelf: stretch ? 'stretch' : 'auto',
    maxWidth: '100%',
  }
  const layout: Record<string, unknown> = {}
  for (const [name, entry] of Object.entries(layoutProps ?? {})) {
    if (
      entry != null &&
      /^(alignSelf|aspectRatio|display|flex|flexBasis|flexGrow|flexShrink|position|left|right|top|bottom|start|end|zIndex|transform|transformOrigin|width|height|minWidth|maxWidth|minHeight|maxHeight|margin[A-Za-z]*|inset[A-Za-z]*)$/.test(
        name
      )
    ) {
      layout[name] = getVariableValue(entry)
    }
  }
  return (
    <Host
      {...hostProps}
      ref={ref}
      testID={
        !android && (radio || checkbox || component === 'Switch') ? undefined : testID
      }
      onLayout={onLayout}
      pointerEvents={pointerEvents}
      configuration={configuration}
      style={layoutProps ? [frame, layout, style] : [frame, style]}
      onInputSlide={
        slider && onSlide
          ? (event) => {
              const { slideID, phase, position } = event.nativeEvent
              if (
                disabled ||
                current.current?.field !== field ||
                slideID !== configuration.slideID ||
                !Number.isFinite(position)
              )
                return
              onSlide(event, phase, position)
            }
          : undefined
      }
      onInputSize={({ nativeEvent: { width, height } }) => {
        if (height > 0)
          setSize((prev) =>
            prev?.height === height && prev?.width === width ? prev : { width, height }
          )
      }}
      onInputChange={(input) => {
        const event = input.nativeEvent
        if (event.inputID != null && event.inputID !== (testID ?? '')) return
        const committed = current.current
        if (!committed || committed.field !== field) return
        if (sliderID && event.stepContext != null) {
          // UISlider emits absolute positions continuously. A commit of the
          // previous sample must not invalidate the rest of the same drag.
          if (event.sliderID != null && event.sliderID !== sliderID) return
          // Acknowledge with the owner's next render. Rendering here would
          // send its old value back as an accepted correction after release.
          if (event.sliderEventCount != null) inputEvents.record(event.sliderEventCount)
          if (!disabled) committed.onChange?.(event.value)
          return
        }
        if (iosCheckbox && event.checkboxID != null) {
          const count = event.checkboxEventCount
          if (
            event.checkboxID !== checkboxID ||
            count == null ||
            count <= inputEvents.count
          )
            return
          // Acknowledge even vetoed proposals, so UIKit can return to the
          // owner's value after the last outstanding activation.
          inputEvents.record(count)
          reconcile()
        }
        if (
          queued &&
          event.stepContext != null &&
          (!iosCheckbox || event.checkboxID != null)
        ) {
          const live = edits.current
          const source = event.stepContext
          if (!live || live.field !== field || !live.previous.has(source)) return
          if (
            event.previousValue == null
              ? source !== live.token
              : event.previousValue !== live.previous.get(source)
          )
            return
          // Once the host has echoed a newer binding, earlier ones are stale.
          for (const key of live.previous.keys()) {
            if (key === source) break
            live.previous.delete(key)
          }
          live.previous.set(source, String(event.value))
          if (iosCheckbox) {
            if (disabled) return
            committed.onPress?.(input)
            if (input.defaultPrevented) {
              live.proposed = undefined
              return
            }
            live.proposed = String(event.value)
            live.onChange?.(event.value)
            return
          }
          // Material reports scalar edits as strings. Match the accepted
          // owner value, keeping the raw previousValue for the next sample.
          live.proposed =
            component === 'Switch'
              ? String(event.value)
              : component === 'Slider'
                ? String(Number(event.value))
                : undefined
          reconcile()
          if (!disabled)
            live.onChange?.(event.value, (next) => {
              live.proposed = next
            })
          return
        }
        if (
          committed.token !== token ||
          (event.stepContext != null && event.stepContext !== token)
        )
          return
        reconcile()
        if (
          disabled ||
          (options &&
            component !== 'ToggleGroupMultiple' &&
            !(props.allowDeselect && event.value === '') &&
            !options.some((x) => x.value === event.value && !x.disabled))
        )
          return
        if (onPress) {
          onPress(input)
          if (input.defaultPrevented) return
        }
        onChange?.(event.value)
      }}
    />
  )
}
