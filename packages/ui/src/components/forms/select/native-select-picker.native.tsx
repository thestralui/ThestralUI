import { Adapt } from '../../../behaviors/layering/adapt/Adapt'
import { useRegisterFocusable } from '../../../runtime/overlay/registry'
import { useNativeControlLabel } from '../../../behaviors/accessibility/nativeControlLabels'
import { isIos } from '../../../runtime/environment'
import { splitStyleProps } from '../../../styling/splitStyleProps'
import { resolveSizing } from '../../../styling/resolveSizing'
import { type ComponentSize } from '../../../styling/types/types'
import { ControlInput } from '../../../styling/controlInput'
import { Text } from '../../../styling/types/native-view'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { View } from '../../../styling/types/native-view'
import { controlHost, nativeControlView } from '../../../styling/ports/native-controls'
import { PartSource } from './native-select-parts'
import {
  Children,
  createContext,
  useContext,
  useLayoutEffect,
  isValidElement,
  useState,
  useEffect,
  useRef,
  useSyncExternalStore,
  useCallback,
  type ReactElement,
  type ReactNode,
} from 'react'
import { getSelectLabelText } from './selection-controller'
import type {
  NativeSelectPickerProps,
  VoiceOverTriggerProps,
} from './native-select-picker'

type Choice = {
  value: string
  label: string
  disabled?: boolean
  testID?: string
  group?: number
  groupLabel?: string
}
type Group = { id: number; label?: string; disabled: boolean }
type Content = {
  children?: ReactNode
  value?: string
  disabled?: boolean
  'aria-disabled'?: boolean | 'true' | 'false'
  'aria-label'?: string
  accessibilityLabel?: string
  'aria-labelledby'?: string
  accessibilityLabelledBy?: string
  placeholder?: ReactNode
  size?: string | boolean
  style?: unknown
  onLayout?: (event: unknown) => void
  textValue?: string
  testID?: string
}

function partName(part: React.ReactElement) {
  type Part = {
    displayName?: string
    staticConfig?: { componentName?: string; displayName?: string; Component?: Part }
  }
  let type = part.type as Part
  while (type) {
    const name =
      type.staticConfig?.componentName ??
      type.staticConfig?.displayName ??
      type.displayName
    if (name?.startsWith('Select')) return name
    const base = type.staticConfig?.Component
    if (!base || base === type) return name
    type = base
  }
}

// A translated label may be a component with no inspectable text until
// React renders it. Strip the compound item's context-dependent wrappers.
function labelContent(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<Content>(child)) return child
    const name = partName(child)
    if (name === 'SelectItemIndicator') return null
    if (name === 'SelectItemText') return labelContent(child.props.children)
    return child
  })
}
function itemLabel(children: ReactNode): string {
  let label = ''
  Children.forEach(children, (part) => {
    if (!isValidElement<Content>(part)) {
      label += getSelectLabelText(part)
      return
    }
    const kind = partName(part)
    if (kind === 'SelectItemIndicator') return
    const text = itemLabel(part.props.children)
    if (
      kind === 'SelectItemText' &&
      label &&
      text &&
      !/\s$/.test(label) &&
      !/^\s/.test(text)
    )
      label += ' '
    label += text
  })
  return label
}

// Select and SystemPicker use the same glass input host. Read the compound
// parts without mounting a second trigger, popup, or adapted sheet.
export function NativeSelectPicker({
  children,
  selected,
  multiple,
  onChoose,
  id,
  dir,
  size,
}: NativeSelectPickerProps) {
  const messages = useMessages()
  const caption = useNativeControlLabel(id)
  const [published, setPublished] = useState(
    () => new Map<ReactElement, Map<string, ReactElement>>()
  )
  const register = useCallback(
    (source: ReactElement, key: string, part: ReactElement | null) => {
      setPublished((previous) => {
        const next = new Map(previous)
        const parts = new Map(previous.get(source))
        if (part) parts.set(key, part)
        else parts.delete(key)
        if (parts.size) next.set(source, parts)
        else next.delete(source)
        return next
      })
    },
    []
  )
  const [measured, setMeasured] = useState(
    () => new Map<string, { source: ReactElement; title: string }>()
  )
  const sources: ReactNode[] = []
  const options: Choice[] = []
  let selectedTitle: string | undefined
  let label: string | undefined
  let labelledBy: string | undefined
  let placeholder: string | undefined
  let testID = id
  let triggerStyle: unknown
  let onLayout: Content['onLayout']
  let disabled = !!useConfiguration().fieldsetDisabled
  let groupID = 0
  function read(parts: ReactNode, group?: Group) {
    Children.forEach(parts, (part) => {
      if (!isValidElement<Content>(part) || part.type === Adapt) return
      const { props } = part
      const name = partName(part)
      const ariaDisabled = props['aria-disabled']
      const unavailable =
        props.disabled ??
        (typeof ariaDisabled === 'string' ? ariaDisabled === 'true' : ariaDisabled)
      const accessibleName = props['aria-label'] ?? props.accessibilityLabel
      if (name === 'SelectGroup') {
        label ??= accessibleName
        testID ??= props.testID
        read(props.children, {
          id: ++groupID,
          label: accessibleName,
          disabled: !!(group?.disabled || unavailable),
        })
        return
      }
      if (name === 'SelectLabel' && group) {
        group.label = accessibleName || getSelectLabelText(props.children)
        return
      }
      if (name === 'SelectTrigger') {
        size = props.size ?? size
        label = accessibleName
        labelledBy = props['aria-labelledby'] ?? props.accessibilityLabelledBy
        onLayout = props.onLayout
        const [layout] = splitStyleProps(props, {
          expandShorthands: true,
          filter: (key: string) =>
            /^(width|height|minWidth|maxWidth|minHeight|maxHeight|alignSelf|flex|margin)/.test(
              key
            ),
        })
        triggerStyle = [layout, props.style]
        testID = props.testID ?? testID
        disabled ||= !!unavailable
      }
      if (name === 'SelectValue' && props.placeholder)
        placeholder = getSelectLabelText(props.placeholder)
      if (name === 'SelectItem' && typeof props.value === 'string') {
        const value = props.value
        let title = props.textValue || itemLabel(props.children) || accessibleName
        if (!title && props.children != null) {
          const prior = measured.get(value)
          if (prior?.source === part) title = prior.title
          sources.push(
            <Text
              key={'label-' + value}
              position="absolute"
              opacity={0}
              aria-hidden
              pointerEvents="none"
              onTextLayout={(event) => {
                const text = event.nativeEvent.lines
                  .map((line) => line.text)
                  .join('')
                  .trim()
                setMeasured((previous) => {
                  const current = previous.get(value)
                  if (current?.source === part && current.title === text) return previous
                  return new Map(previous).set(value, { source: part, title: text })
                })
              }}
            >
              {labelContent(props.children)}
            </Text>
          )
        }
        if (process.env.NODE_ENV !== 'production' && !title && !props.children)
          console.warn(
            'A native Select.Item without a text label uses its value. Set textValue for custom content.'
          )
        if (props.value === (selected[0] ?? '')) selectedTitle ??= title || props.value
        options.push({
          value: props.value,
          label: title || props.value,
          testID: props.testID,
          disabled: group?.disabled || unavailable,
          ...(group &&
            (!isIos || group.label?.trim()) && {
              group: group.id,
              groupLabel: group.label,
            }),
        })
        return
      }
      if (
        !name?.startsWith('Select') &&
        typeof part.type === 'function' &&
        !('staticConfig' in part.type) &&
        !props.children
      ) {
        sources.push(
          <PartSource key={sources.length} source={part} register={register} />
        )
        read(Array.from(published.get(part)?.values() ?? []), group)
        return
      }
      read(props.children, group)
    })
  }
  read(children)
  const firstEnabled = options.find((option) => !option.disabled)
  const pickerDisabled = disabled || !firstEnabled
  const target = useRef<{ focus?(): void }>(null)
  const registerFocusable = useRegisterFocusable()
  useEffect(() => {
    if (!id) return
    // The picker owns focus. A caption must never open the unused drawn popup.
    const control = { disabled: pickerDisabled, focus: () => target.current?.focus?.() }
    return registerFocusable(id, control)
  }, [registerFocusable, id, pickerDisabled])
  // Keep the native tap target at the default rung. Add the extra space
  // requested by larger presets without clipping a multiline system title.
  const rung = typeof size === 'string' && resolveSizing(size as ComponentSize)
  const base = rung && resolveSizing(true)
  const extra = rung && base ? Math.max(0, rung.height - base.height) : 0
  if (extra) triggerStyle = [{ minHeight: (isIos ? 44 : 48) + extra }, triggerStyle]
  const referenced = useNativeControlLabel(
    labelledBy ? 'aria-labelledby:' + labelledBy : undefined
  )
  label ??= referenced ?? caption
  if (process.env.NODE_ENV !== 'production') {
    if (!options.length && !sources.length)
      console.warn(
        'A native Select needs Select.Item children. An empty menu is disabled.'
      )
    if (multiple)
      console.warn(
        'Native Select menus allow one choice. Multiple selection uses native checkboxes.'
      )
  }
  if (multiple) {
    // An unlinked checkbox must not leave its sibling label active on its own.
    if (!options.length || !controlHost('Checkbox')) return <>{sources}</>
    return (
      <>
        {sources}
        {options.map((option) => {
          const unavailable = disabled || option.disabled
          const choose = unavailable ? undefined : () => onChoose(option.value)
          return (
            <View
              key={option.value}
              direction={dir}
              flexDirection="row"
              alignItems="center"
              maxWidth="100%"
              minHeight={48 + extra}
            >
              <ControlInput
                component="Checkbox"
                ref={option === firstEnabled ? target : undefined}
                direction={dir}
                label={
                  label
                    ? label + messages['select.valueSeparator'] + option.label
                    : option.label
                }
                accessibilityValue={
                  selected.includes(option.value)
                    ? messages['checkbox.checked']
                    : messages['checkbox.unchecked']
                }
                testID={option.testID}
                value={selected.includes(option.value)}
                disabled={unavailable}
                onChange={choose}
              />
              {/* Sibling touch regions keep a checkbox tap from bubbling into
                  a second toggle. Only the native checkbox receives focus. */}
              <View
                aria-hidden
                accessible={false}
                tabIndex={-1}
                alignSelf="stretch"
                justifyContent="center"
                flexGrow={1}
                flexShrink={1}
                minWidth={0}
                onPress={choose}
              >
                <Text color="$color" opacity={unavailable ? 0.5 : 1}>
                  {option.label}
                </Text>
              </View>
            </View>
          )
        })}
      </>
    )
  }
  // The placeholder can stand in for the visible title, but isn't an
  // authored field name. Never announce it alongside a selected option.
  if (!selectedTitle?.trim() && !placeholder?.trim() && !label?.trim()) {
    placeholder = messages['select.placeholder']
    label = undefined
  }
  const title = selectedTitle ?? placeholder
  const spoken =
    label?.trim() && title?.trim()
      ? label + messages['select.valueSeparator'] + title
      : title?.trim()
        ? title
        : label
  return (
    <>
      {sources}
      <ControlInput
        component="Select"
        ref={target}
        onLayout={onLayout}
        style={triggerStyle}
        {...(!isIos && { accessibilityLabel: spoken })}
        value={selected[0] ?? ''}
        options={options}
        direction={dir}
        labelledBy={labelledBy}
        label={label ?? placeholder}
        placeholder={placeholder}
        testID={testID}
        disabled={pickerDisabled}
        onChange={(value) => onChoose(String(value))}
      />
    </>
  )
}

const SelectHost = isIos ? nativeControlView('Select') : null

// Lazy options may have no registry entry. Publish the text already produced
// by Select.Value so an application formatter runs only once per render.
const RenderedValue = createContext<((text: string) => void) | null>(null)

export function useRenderedSelectValue(value: ReactNode) {
  const publish = useContext(RenderedValue)
  const text = publish && getSelectLabelText(value)
  useLayoutEffect(() => {
    if (!publish || !text) return
    publish(text)
    return () => publish('')
  }, [publish, text])
}

// A named trigger needs a separate value. Watch the same item registry
// as Select.Value so a label that mounts later replaces its raw value.
function Trigger({ registry, selection, ...props }: VoiceOverTriggerProps) {
  const messages = useMessages()
  const [rendered, publish] = useState('')
  const registered = useSyncExternalStore(registry.subscribe, () =>
    selection
      .map((value) => {
        const item = registry.getItem(value)
        return item?.textValue || getSelectLabelText(item?.label) || value
      })
      .join(messages['select.valueSeparator'])
  )
  const text = rendered || registered
  return (
    SelectHost && (
      <RenderedValue.Provider value={publish}>
        <SelectHost
          selectTrigger
          {...(text && { accessibilityValue: { text } })}
          {...props}
        />
      </RenderedValue.Provider>
    )
  )
}

export const VoiceOverTrigger = SelectHost ? Trigger : null
