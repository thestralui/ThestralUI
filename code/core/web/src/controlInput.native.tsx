import { getNativeCapabilities } from '@thestralui/constants'
import { nativeControlView } from '@thestralui/native'
import {
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactElement,
} from 'react'
import { useColorScheme } from 'react-native'
import type { InputProps, InputValue } from './controlInput'

type HostProps = Pick<
  InputProps,
  'style' | 'onLayout' | 'testID' | 'ref' | 'pointerEvents'
> & {
  configuration: object
  onInputSize: (event: { nativeEvent: { height: number; width?: number } }) => void
  onInputChange: (event: {
    nativeEvent: { value: InputValue; stepContext?: string; inputID?: string }
  }) => void
}

const inputHosts = {
  Select: nativeControlView<HostProps>('Select'),
  Slider: nativeControlView<HostProps>('Slider'),
  Switch: nativeControlView<HostProps>('Switch'),
  Checkbox: nativeControlView<HostProps>('Checkbox'),
  RadioGroup: nativeControlView<HostProps>('RadioGroup'),
  ListItem: nativeControlView<HostProps>('ListItem'),
  Progress: nativeControlView<HostProps>('Progress'),
} satisfies Record<InputProps['component'], React.ComponentType<HostProps>>

/** Shared by the composable UI primitives, which must not import their skins. */
export function ControlInput({
  component,
  ref,
  onLayout,
  style,
  pointerEvents,
  onChange,
  ...props
}: InputProps): ReactElement | null {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  const Host = inputHosts[component]
  const android = getNativeCapabilities().platform === 'android'
  const { value, disabled, testID, options } = props
  const [size, setSize] = useState<{ height: number; width?: number }>()
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  const current = useRef('')
  const identity = JSON.stringify([
    component,
    testID,
    disabled,
    value,
    options,
    props.min,
    props.max,
    props.step,
    revision,
  ])
  const instance = useId()
  const [binding, setBinding] = useState({ identity, generation: 0 })
  if (binding.identity !== identity)
    setBinding({ identity, generation: binding.generation + 1 })
  const token = instance + ':' + binding.generation
  useLayoutEffect(() => {
    current.current = token
    return () => {
      current.current = ''
    }
  }, [token])
  const radio = component === 'RadioGroup'
  const accessory = component === 'ListItem' && !android
  const checkbox = component === 'Checkbox' || (component === 'ListItem' && android)
  const picker = component === 'Select'
  const progress = component === 'Progress'
  const stretch = component === 'Slider' || progress || radio
  const kind = picker
    ? android
      ? 'picker'
      : 'menu'
    : radio
      ? android
        ? 'radio'
        : 'inline'
      : checkbox
        ? 'checkbox'
        : progress
          ? 'progress'
          : component === 'Switch'
            ? 'toggle'
            : 'slider'
  const configuration = {
    ...props,
    ...(android && { dark: scheme === 'dark', scheme }),
    kind,
    revision,
    stepContext: token,
    ...(picker && { presentation: 'menu' }),
    ...(progress && { fraction: value, variant: 'linear' }),
    value: android || checkbox ? String(value) : value,
    ...((accessory || (radio && !android)) && {
      kind: 'inline',
      inlineIndicator: accessory ? 'checkmark' : 'radio',
      options: [{ label: props.label ?? '', value: 'true', disabled }],
      value: value ? 'true' : '',
    }),
  }
  const frame = {
    height: size?.height ?? (progress ? 8 : android ? 48 : 44),
    width: stretch
      ? undefined
      : (size?.width ?? (picker ? 160 : component === 'Switch' ? 56 : 48)),
    alignSelf: stretch ? 'stretch' : 'auto',
    maxWidth: '100%',
  }
  return (
    <Host
      ref={ref}
      testID={testID}
      onLayout={onLayout}
      pointerEvents={pointerEvents}
      configuration={configuration}
      style={[frame, style]}
      onInputSize={({ nativeEvent: { width, height } }) => {
        if (height > 0)
          setSize((prev) =>
            prev?.height === height && prev?.width === width ? prev : { width, height }
          )
      }}
      onInputChange={({ nativeEvent: event }) => {
        if (
          current.current !== token ||
          (event.stepContext != null && event.stepContext !== token)
        )
          return
        if (event.inputID != null && event.inputID !== (testID ?? '')) return
        reconcile()
        if (
          disabled ||
          (options && !options.some((x) => x.value === event.value && !x.disabled))
        )
          return
        onChange?.(event.value)
      }}
    />
  )
}
