import { useDirection } from '../../../hooks/use-direction'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import {
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import type { NativeSyntheticEvent } from '../../../styling/ports/native-host'
import { formatControlMessage } from '../../../../../core/src/messages'
import { inputRange } from '../../../../../core/src/controls/range'
import type {
  SystemDatePickerProps,
  SystemPickerProps,
  SystemSliderProps,
} from './input-control-types'

import { nativeControlView } from '../../../styling/ports/native-controls'
import { ReaderGroupInset } from '../../../behaviors/accessibility/readerGroupInset'

const materialInputs = {
  picker: nativeControlView('SystemPicker'),
  segments: nativeControlView('SystemSegmentedControl'),
  date: nativeControlView('SystemDatePicker'),
  toggle: nativeControlView('SystemToggle'),
  color: nativeControlView('SystemColorWell'),
  slider: nativeControlView('SystemSlider'),
  stepper: nativeControlView('SystemStepper'),
}

type Common = Pick<
  SystemPickerProps,
  'typographyRole' | 'label' | 'disabled' | 'testID' | 'style' | 'direction'
>
type Configuration = Common & {
  kind: 'picker' | 'segments' | 'date' | 'toggle' | 'color' | 'slider' | 'stepper'
  value: string
  options?: SystemPickerProps['options']
  mode?: SystemDatePickerProps['mode']
  presentation?: string
  min?: number
  max?: number
  step?: number
  showValue?: boolean
  increaseLabel?: string
  decreaseLabel?: string
  androidValueText?: string
  androidFitContent?: boolean
  androidInlineColumns?: SystemPickerProps['androidInlineColumns']
  inlineIndicator?: SystemPickerProps['inlineIndicator']
  fullWidth?: boolean
}

type InputChange = (value: string, previousValue?: string) => string | undefined
type InputScope = {
  token: string
  ownerValue: string
  binding: string
  proposal?: { value: string }
}
type InputRevision = { scope: InputScope; previous: string }
type InputStream = {
  current: InputRevision
  pending: InputRevision[]
  onChange?: InputChange
  precedingSlider?: InputRevision
}

// Material echoes the token of the latest configuration received from React.
// Once a newer token arrives, no earlier configuration can issue more edits.
function inputRevision(stream: InputStream, token?: string, previous?: string) {
  if (token == null) return stream.current
  if (token === stream.current.scope.token) {
    stream.precedingSlider = undefined
    stream.pending.length = 0
    return stream.current
  }
  // A slider can report a move just after the owner adopted the preceding tick.
  // Unrelated retired fields cannot consume that move.
  const preceding = stream.precedingSlider
  if (token === preceding?.scope.token) {
    stream.precedingSlider = undefined
    if (Number(previous) !== Number(stream.current.scope.ownerValue)) return
    stream.pending.push(preceding)
    return preceding
  }
  const index = stream.pending.findIndex((item) => item.scope.token === token)
  if (index < 0) return
  if (index > 0) stream.pending.splice(0, index)
  return stream.pending[0]
}

export function InputHost({
  style,
  onChange,
  typographyRole,
  ...config
}: Configuration & {
  onChange: InputChange
}) {
  const typography = useControlTypography(typographyRole)
  const title = useControlTypography('title')
  const dark = useThemeScheme() === 'dark'
  const inset = useContext(ReaderGroupInset)
  const [size, setSize] = useState<{ height: number; width?: number }>({ height: 48 })
  // Reserve each radio row on the first frame and when choices are added.
  // Native measurement can still grow the group for wrapping or a fallback
  // to one column. The reader inset belongs to the group only once.
  const rows =
    config.kind === 'picker' && config.presentation === 'inline'
      ? Math.ceil(
          (config.options?.length || 1) / (config.androidInlineColumns === 2 ? 2 : 1)
        )
      : 1
  const fitContent =
    (config.kind === 'picker' && (config.presentation ?? 'menu') === 'menu') ||
    (config.kind === 'color' && config.androidFitContent)
  const width =
    config.kind === 'stepper'
      ? (size.width ?? (config.showValue === false ? 96 : 144))
      : fitContent
        ? size.width
        : undefined
  const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
  // Android echoes this token with each edit. Rebinding a field and then
  // restoring it must not make the first field's queued events current again.
  const numeric = config.kind === 'stepper' || config.kind === 'slider'
  const menu = config.kind === 'picker' && (config.presentation ?? 'menu') === 'menu'
  const dialog =
    (config.kind === 'date' &&
      !['wheels', 'inline'].includes(config.presentation ?? 'compact')) ||
    config.kind === 'color' ||
    menu
  const ownerValue = config.kind === 'color' ? config.value.toLowerCase() : config.value
  const binding = JSON.stringify([
    config.kind,
    config.testID,
    !!config.disabled,
    config.mode ?? 'date',
    config.presentation ?? 'menu',
    config.options?.map(({ value, testID }) => [value, testID]),
    numeric && config.min,
    numeric && config.max,
    numeric && config.step,
  ])
  // Even a veto of the first edit must retire its native token. The value
  // alone cannot distinguish that commit from an unrelated label refresh.
  const instance = useId()
  const [nextToken] = useState(() => {
    let sequence = 0
    return () => instance + ':' + ++sequence
  })
  const [proposal, setProposal] = useState<{ value: string }>()
  const scope = useMemo(
    () => ({ binding, ownerValue, proposal, token: nextToken() }),
    [binding, ownerValue, proposal, nextToken]
  )
  const stream = useRef<InputStream>({
    current: { scope, previous: ownerValue },
    pending: [],
  })
  // Only edits delivered together can build on an uncommitted step.
  // Each new render starts from the owner's current value.
  const pendingStep = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    const live = stream.current
    if (live.current.scope !== scope) {
      // Keep in-flight edits through an acknowledged gesture. An unrelated
      // owner value or field replacement ends the entire sequence.
      const prior = live.current.scope
      const sameField = prior.binding === scope.binding
      const edit = prior.proposal === proposal ? undefined : proposal?.value
      if (config.kind !== 'stepper' && sameField && edit === scope.ownerValue) {
        live.pending.push(live.current)
      } else {
        live.pending.length = 0
        live.precedingSlider =
          sameField && config.kind === 'slider' && edit == null ? live.current : undefined
      }
      live.current = { scope, previous: scope.ownerValue }
    }
    pendingStep.current = undefined
    // A native listener retained through a render must use the current
    // owner's callback and limits, and cannot issue edits after unmount.
    live.onChange = onChange
    return () => {
      live.onChange = undefined
    }
  })
  const MaterialInput = materialInputs[config.kind]
  return (
    <MaterialInput
      testID={config.testID}
      configuration={{
        ...config,
        typography: typographyRole ? typography.token : undefined,
        titleTypography: typographyRole ? title.token : undefined,
        dark,
        revision,
        stepContext: scope.token,
      }}
      style={[
        {
          height: Math.max(size.height, 48 * rows + inset),
          width,
          maxWidth: '100%',
          minWidth: config.kind === 'toggle' ? 56 : 48,
          // A stepper owns its width and height. Let the row align it with
          // its field, including when large text makes the field taller.
          alignSelf: config.kind === 'stepper' ? 'auto' : 'stretch',
        },
        style,
      ]}
      onInputSize={({
        nativeEvent,
      }: NativeSyntheticEvent<{ height: number; width?: number }>) =>
        setSize({
          height: Math.max(48, Math.ceil(nativeEvent.height)),
          width: nativeEvent.width ? Math.ceil(nativeEvent.width) : undefined,
        })
      }
      onInputChange={({
        nativeEvent,
      }: NativeSyntheticEvent<{
        value: string
        previousValue?: string
        dialogValue?: string
        inputID?: string
        stepContext?: string
      }>) => {
        const live = stream.current
        if (!live.onChange || live.current.scope.binding !== binding) return
        // Older hosts do not echo a token. The listener then belongs only
        // to the configuration that installed it.
        if (nativeEvent.stepContext == null && live.current.scope !== scope) return
        // Reapply the controlled value even when the owner declines this edit.
        reconcile()
        if (config.disabled) return
        // A recycled host can receive an edit sent by a different field.
        // Older Material hosts omit this identifier.
        if (nativeEvent.inputID != null && nativeEvent.inputID !== (config.testID ?? ''))
          return
        const { stepContext: context, dialogValue, previousValue, value } = nativeEvent
        const color = config.kind === 'color'
        const origin = inputRevision(live, context, previousValue)
        if (!origin) return
        if (config.kind === 'stepper') {
          const source = nativeEvent.previousValue
          if (
            source != null &&
            source !== pendingStep.current &&
            Number(source) !== Number(config.value)
          )
            return
          pendingStep.current = nativeEvent.value
        } else if (dialog) {
          // Two confirmations can share an opening value while the second
          // builds on a different native edit. Check each against its source.
          const source =
            dialogValue ?? (color || config.kind === 'date' ? previousValue : undefined)
          if (
            source != null &&
            (color ? source.toLowerCase() : source) !== origin.scope.ownerValue
          )
            return
          if (
            origin !== live.current &&
            (dialogValue == null ||
              (color ? previousValue?.toLowerCase() : previousValue) !== origin.previous)
          )
            return
        }
        const accepted = live.onChange(value, previousValue)
        if (context != null && accepted != null) {
          // The owner receives a snapped tick or legal day boundary. The
          // next native event still refers to the unadjusted gesture.
          origin.previous = color ? value.toLowerCase() : value
          setProposal({ value: accepted })
        }
      }}
    />
  )
}

export function ChoiceInput({
  kind,
  props,
}: {
  kind: 'picker' | 'segments'
  props: SystemPickerProps
}) {
  const direction = useDirection(props.direction, null)
  const { onValueChange, ...rest } = props
  return (
    <InputHost
      {...rest}
      {...(kind === 'picker' && { direction })}
      kind={kind}
      onChange={(v, previous = props.value) => {
        if (v === previous || !props.options.some((o) => o.value === v && !o.disabled))
          return
        onValueChange(v)
        return v
      }}
    />
  )
}

export function NumericInput({
  kind,
  props,
}: {
  kind: 'stepper' | 'slider'
  props: SystemSliderProps
}) {
  const messages = useMessages()
  const { onValueChange, step, androidValueText, ...rest } = props
  const range = inputRange(
    props.value,
    props.min,
    props.max,
    step ?? (kind === 'stepper' ? 1 : undefined)
  )
  return (
    <InputHost
      {...rest}
      {...range}
      {...(kind === 'stepper' && {
        increaseLabel: formatControlMessage(messages['stepper.increaseNative'], {
          label: props.label,
        }),
        decreaseLabel: formatControlMessage(messages['stepper.decreaseNative'], {
          label: props.label,
        }),
      })}
      value={String(range.value)}
      androidValueText={range.value === props.value ? androidValueText : undefined}
      kind={kind}
      onChange={(v, previous) => {
        const raw = Number(v)
        if (!Number.isFinite(raw)) return
        const next = inputRange(raw, range.min, range.max, range.step).value
        const prior =
          previous == null || Number(previous) === range.value
            ? range.value
            : inputRange(Number(previous), range.min, range.max, range.step).value
        if (next !== prior) onValueChange(next)
        return String(next)
      }}
    />
  )
}
