import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { SystemEmpty } from '../../../styling/systemComponents'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import { SystemSymbol } from '../../media/icon/control-symbol'
import { Children, isValidElement, useState, type ReactNode, type Ref } from 'react'
import type { GestureResponderEvent } from '../../../styling/ports/native-host'
import type { EmptyProps } from './empty.parts'

type Action = {
  title: string
  disabled?: boolean
  testID?: string
  onPress?: (event: GestureResponderEvent) => void
}
type Contents = {
  title: string
  symbol?: string
  symbolSize?: number
  description?: string
  actions: Action[]
}

const supported = new Set(['children', 'size', 'testID'])
const symbolProps = new Set(['name', 'size'])
const actionProps = new Set([
  'children',
  'native',
  'variant',
  'size',
  'disabled',
  'onPress',
  'testID',
])

// Preserve custom layouts, styles, interactive illustrations and non-text
// headings. SwiftUI can own a standard heading, symbol, detail and action row.
export function systemEmpty(
  props: EmptyProps,
  slots: { Icon: unknown; Title: unknown; Description: unknown; Actions: unknown },
  ref: Ref<any>
) {
  const { platform, modules } = getNativeCapabilities()
  if (
    platform !== 'ios' ||
    !modules.ThestralComponents?.contentUnavailable ||
    (props.size != null && props.size !== true && props.size !== 'lg') ||
    Object.keys(props).some((key) => !supported.has(key))
  )
    return
  const contents: Contents = { title: '', actions: [] }
  const order = [slots.Icon, slots.Title, slots.Description, slots.Actions]
  let previous = -1
  for (const part of Children.toArray(props.children)) {
    if (
      !isValidElement<{ children: ReactNode }>(part) ||
      Object.keys(part.props).some((key) => key !== 'children')
    )
      return
    // ContentUnavailableView fixes slot order and can only show each once.
    const position = order.indexOf(part.type)
    if (position <= previous) return
    previous = position
    const child = part.props.children
    if (part.type === slots.Icon) {
      if (
        !isValidElement<{ name: string; size: number }>(child) ||
        child.type !== SystemSymbol ||
        Object.keys(child.props).some((key) => !symbolProps.has(key))
      )
        return
      contents.symbol = child.props.name
      contents.symbolSize = child.props.size
    } else if (part.type === slots.Title && typeof child === 'string') {
      contents.title = child
    } else if (part.type === slots.Description && typeof child === 'string') {
      contents.description = child
    } else if (part.type === slots.Actions) {
      for (const button of Children.toArray(child)) {
        if (
          !isThestralUIElement(button) ||
          button.type.staticConfig.displayName !== 'ButtonFrame'
        )
          return
        const action = button.props
        if (
          shouldRenderNativePlatform(action.native) !== 'ios' ||
          typeof action.children !== 'string' ||
          (action.variant != null &&
            !['plain', 'quiet', 'text'].includes(action.variant)) ||
          (action.size != null && action.size !== 'sm') ||
          Object.keys(action).some((key) => !actionProps.has(key))
        )
          return
        contents.actions.push({
          title: action.children,
          disabled: action.disabled,
          onPress: action.onPress,
          testID: action.testID,
        })
      }
    } else return
  }
  if (contents.title) return <EmptyState ref={ref} testID={props.testID} {...contents} />
}

function EmptyState({
  ref,
  testID,
  actions,
  ...contents
}: Contents & { ref: Ref<any>; testID?: string }) {
  const dark = useThemeScheme() === 'dark'
  const [height, setHeight] = useState(44)
  return (
    <SystemEmpty
      ref={ref}
      accessible={false}
      testID={testID}
      style={{ alignSelf: 'stretch', height }}
      configuration={{
        ...contents,
        dark,
        actions: actions.map(({ title, disabled, testID }) => ({
          title,
          disabled,
          testID,
        })),
      }}
      onInputSize={({ nativeEvent }: { nativeEvent: { height: number } }) => {
        if (nativeEvent.height > 0) setHeight(nativeEvent.height)
      }}
      onActivate={(event: GestureResponderEvent & { nativeEvent: { index: number } }) => {
        const action = actions[event.nativeEvent.index]
        if (action && !action.disabled) action.onPress?.(event)
      }}
    />
  )
}
