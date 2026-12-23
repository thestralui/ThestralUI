import { ControlInput } from '@thestralui/core'
import { Children, isValidElement, type ReactNode } from 'react'
import { getSelectLabelText } from './selectionController'
import type { SelectDirection } from './types'

type Choice = { value: string; label: string; disabled?: boolean; testID?: string }
type Content = {
  children?: ReactNode
  value?: string
  disabled?: boolean
  'aria-disabled'?: boolean
  'aria-label'?: string
  accessibilityLabel?: string
  placeholder?: ReactNode
  textValue?: string
  testID?: string
}

export function NativeSelectPicker({
  children,
  selected,
  multiple,
  onChoose,
  id,
  dir,
}: {
  children: ReactNode
  selected: readonly string[]
  multiple: boolean
  onChoose: (choice: string) => void
  id?: string
  dir?: SelectDirection
}) {
  const options: Choice[] = []
  let label: string | undefined
  let testID = id
  let disabled = false
  function read(parts: ReactNode) {
    Children.forEach(parts, (part) => {
      if (!isValidElement<Content>(part)) return
      const { props } = part
      const type = part.type as {
        displayName?: string
        staticConfig?: { componentName?: string; displayName?: string }
      }
      const name =
        type.staticConfig?.componentName ??
        type.staticConfig?.displayName ??
        type.displayName
      if (name === 'SelectTrigger') {
        label = props['aria-label'] ?? props.accessibilityLabel
        testID = props.testID ?? testID
        disabled = !!(props.disabled || props['aria-disabled'])
      }
      if (props.placeholder && !label) label = getSelectLabelText(props.placeholder)
      if (name === 'SelectItem' && typeof props.value === 'string') {
        options.push({
          value: props.value,
          label: props.textValue || getSelectLabelText(props.children) || props.value,
          testID: props.testID,
          disabled: props.disabled ?? props['aria-disabled'],
        })
        return
      }
      read(props.children)
    })
  }
  read(children)
  if (multiple)
    return (
      <>
        {options.map((option) => (
          <ControlInput
            component="Checkbox"
            key={option.value}
            label={option.label}
            testID={option.testID}
            value={selected.includes(option.value)}
            disabled={disabled || option.disabled}
            onChange={() => onChoose(option.value)}
          />
        ))}
      </>
    )
  return (
    <ControlInput
      component="Select"
      value={selected[0] ?? ''}
      options={options}
      direction={dir}
      label={label}
      testID={testID}
      disabled={disabled || !options.length}
      onChange={(value) => onChoose(String(value))}
    />
  )
}
