import { isIos } from '../../../runtime/environment'
import { useTypography } from '../../../styling/typography/typographyContext'
import { useDirection } from '../../../hooks/use-direction'
import { ControlInput } from '../../../styling/controlInput'
import { guardDrawnControl } from '../../../runtime/ports/control-mode'
import { Text } from '../../../styling/Text'
import { type ThestralUIElement } from '../../../styling/types/types'
import { useConfiguration } from '../../../styling/ComponentContext'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { View } from '../../../styling/View'
import * as React from 'react'
import { Toggle } from './toggle'
import type { ToggleGroupItemProps, ToggleGroupSingleProps } from './toggle-group.parts'

type Group = Omit<
  ToggleGroupSingleProps,
  'type' | 'value' | 'defaultValue' | 'onValueChange'
>
type Multiple = {
  type: 'multiple'
  value: string[]
  onChange: (value: string[]) => void
  onToggle: (item: string) => void
}
type Single = {
  type: 'single'
  value: string
  disableDeactivation?: boolean
  onChange: (value: string) => void
}
type Props = { group: Group; ref?: React.Ref<ThestralUIElement> } & (Multiple | Single)
type Option = {
  label: string
  value: string
  disabled: boolean
  testID?: string
  accessibilityLabel?: string
  accessibilityHint?: string
  accessibilityState?: ToggleGroupItemProps['accessibilityState']
}

function textOf(node: React.ReactNode): string {
  return React.Children.toArray(node)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child)
      return React.isValidElement<{ children?: React.ReactNode }>(child)
        ? textOf(child.props.children)
        : ''
    })
    .join('')
}

function collectOptions(children: React.ReactNode, iosMultiple: boolean) {
  const options: Option[] = []
  let customContent = false
  function visit(nodes: React.ReactNode) {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement<ToggleGroupItemProps>(child)) return
      const item = child.props
      if (typeof item.value !== 'string') {
        visit(item.children)
        return
      }
      const text = textOf(item.children).trim()
      if (!text || item.activeStyle || item.activeTheme || item.onPress)
        customContent = true
      const label = text || item['aria-label'] || item.accessibilityLabel || item.value
      options.push({
        label,
        value: item.value,
        disabled: !!(
          item.disabled ||
          (iosMultiple &&
            (item['aria-disabled'] === true || item.accessibilityState?.disabled))
        ),
        testID: item.testID,
        ...(iosMultiple && {
          accessibilityLabel: item['aria-label'] ?? item.accessibilityLabel,
          accessibilityHint: item.accessibilityHint,
          accessibilityState: {
            ...item.accessibilityState,
            selected: item['aria-selected'] ?? item.accessibilityState?.selected,
          },
        }),
      })
    })
  }
  visit(children)
  return { options, customContent }
}

// Match the UIKit segment shape on the multi-select fallback.
const segment = { inset: 2, corner: 7, minHeight: 28 }
const segmentPalette = {
  dark: { track: '#7878803D', selected: '#636366', label: '#FFFFFF' },
  light: { track: '#7878801F', selected: '#FFFFFF', label: '#000000' },
}

export function NativeToggleGroup(props: Props) {
  const { group, ref, value } = props
  const { children, width, height, style, testID, orientation = 'horizontal' } = group
  const direction = useDirection(group.dir, null)
  const dark = useThemeScheme() === 'dark'
  const { largeText } = useConfiguration()
  const footnote = useTypography('footnote')
  const iosMultiple = isIos && props.type === 'multiple'
  const { options, customContent } = collectOptions(children, iosMultiple)
  const label = group['aria-label'] ?? group.accessibilityLabel
  const vertical = orientation === 'vertical'
  const iosSingle = isIos && props.type === 'single'
  const requiresSelection = props.type === 'single' && props.disableDeactivation
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    if (customContent) {
      console.warn(
        '[ThestralUI] Native ToggleGroup uses system styling and onValueChange. For icon items, the accessible label or item value supplies the title.'
      )
    }
    if (iosSingle && vertical) {
      console.warn(
        '[ThestralUI] UISegmentedControl only supports horizontal segments. Using horizontal orientation.'
      )
    }
    if (iosSingle && requiresSelection === false) {
      console.warn(
        '[ThestralUI] UISegmentedControl keeps the current selection when tapped again.'
      )
    }
  }, [customContent, iosSingle, vertical, requiresSelection])
  if (iosMultiple) {
    const palette = dark ? segmentPalette.dark : segmentPalette.light
    // Give enlarged labels the full row unless the caller fixed the layout.
    const stacked = vertical || (largeText && group.orientation == null && height == null)
    if (
      !guardDrawnControl(
        'ToggleGroupMultiple',
        'UIKit has no multi-select segmented control.'
      )
    )
      return null
    return (
      <View
        ref={ref}
        role="group"
        aria-label={label}
        testID={testID}
        {...{ onLayout: group.onLayout }}
        style={style}
        width={width}
        height={height}
        alignSelf="stretch"
        maxWidth="100%"
        direction={direction}
        flexDirection={stacked ? 'column' : 'row'}
        padding={segment.inset}
        gap={segment.inset}
        borderRadius={segment.corner + segment.inset}
        backgroundColor={palette.track}
      >
        {options.map((option) => {
          const active = props.value.includes(option.value)
          const disabled = !!group.disabled || option.disabled
          return (
            <Toggle
              key={option.value}
              testID={option.testID}
              aria-label={option.accessibilityLabel?.trim() || option.label}
              accessibilityHint={option.accessibilityHint}
              accessibilityState={{
                ...option.accessibilityState,
                selected: option.accessibilityState?.selected ?? active,
              }}
              disabled={disabled}
              active={active}
              opacity={disabled ? 0.4 : 1}
              minWidth={0}
              flex={stacked ? undefined : 1}
              minHeight={segment.minHeight}
              borderRadius={segment.corner}
              backgroundColor={active ? palette.selected : 'transparent'}
              onActiveChange={() => {
                if (!disabled) props.onToggle(option.value)
              }}
            >
              <Text
                textAlign="center"
                maxWidth="100%"
                fontSize={footnote.size}
                fontWeight={active ? '600' : footnote.weight}
                color={palette.label}
              >
                {option.label}
              </Text>
            </Toggle>
          )
        })}
      </View>
    )
  }

  return (
    <ControlInput
      ref={ref}
      component={props.type === 'single' ? 'ToggleGroup' : 'ToggleGroupMultiple'}
      value={typeof value === 'string' ? value : JSON.stringify(value)}
      options={options}
      fullWidth
      orientation={isIos ? 'horizontal' : orientation}
      allowDeselect={!isIos && props.type === 'single' && !requiresSelection}
      disabled={!!group.disabled || !options.some((option) => !option.disabled)}
      direction={direction}
      testID={testID}
      onLayout={group.onLayout}
      label={label}
      style={[
        width != null && { width },
        height != null && { height },
        style,
        { maxWidth: '100%' },
      ]}
      onChange={(next, propose) => {
        if (props.type === 'single') {
          if (next !== value) props.onChange(String(next))
          return
        }
        let checked: unknown
        try {
          checked = JSON.parse(String(next))
        } catch {
          return
        }
        if (
          !Array.isArray(checked) ||
          checked.some((id) => !options.some((o) => o.value === id))
        )
          return
        const selected = new Set(checked)
        if (
          options.some(
            (o) => o.disabled && selected.has(o.value) !== props.value.includes(o.value)
          )
        )
          return
        // Preserve selection order, including owner values whose item is temporarily absent.
        const kept = props.value.filter(
          (id) => selected.has(id) || !options.some((o) => o.value === id)
        )
        const added = options.filter(
          (o) => selected.has(o.value) && !props.value.includes(o.value)
        )
        if (kept.length !== props.value.length || added.length) {
          const proposed = [...kept, ...added.map((o) => o.value)]
          propose?.(JSON.stringify(proposed))
          props.onChange(proposed)
        }
      }}
    />
  )
}
