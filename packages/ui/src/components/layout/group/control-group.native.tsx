import {
  getNativeCapabilities,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { isThestralUIElement } from '../../../styling/isThestralUIElement'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { isValidElement, useState, type ReactNode } from 'react'
import type { GestureResponderEvent } from '../../../styling/ports/native-host'

type Action = {
  title: string
  disabled: boolean
  onPress?: (event: GestureResponderEvent) => void
}
type HostProps = {
  actions: { title: string; disabled: boolean }[]
  onGroupAction: (
    event: GestureResponderEvent & { nativeEvent: { index: number } }
  ) => void
  onGroupSize: (event: { nativeEvent: { width: number; height: number } }) => void
  style: { width: number; height: number; maxWidth: '100%' }
}

const Host = nativeControlView<HostProps>('ControlGroup')
const supported = new Set(['children', 'disabled', 'onPress', 'native'])

// Opt in only when every item requests a native button. Keep custom
// styling, individual refs, long-press behavior and compound labels intact.
export function controlGroupActions(
  children: ReactNode[],
  itemType: React.ElementType,
  disabled?: boolean
) {
  const capabilities = getNativeCapabilities()
  if (
    capabilities.platform !== 'ios' ||
    !capabilities.modules.ThestralGlass?.controlGroups ||
    children.length < 2
  )
    return
  const actions: Action[] = []
  for (const item of children) {
    if (
      !isValidElement<{ children: ReactNode }>(item) ||
      item.type !== itemType ||
      Object.keys(item.props).some((key) => key !== 'children')
    )
      return
    const button = item.props.children
    if (
      !isThestralUIElement(button) ||
      button.type.staticConfig.displayName !== 'ButtonFrame'
    )
      return
    const props = button.props
    if (
      shouldRenderNativePlatform(props.native) !== 'ios' ||
      typeof props.children !== 'string' ||
      Object.keys(props).some((key) => props[key] != null && !supported.has(key))
    )
      return
    actions.push({
      title: props.children,
      disabled: props.disabled ?? disabled ?? false,
      onPress: props.onPress,
    })
  }
  return <ControlGroup actions={actions} />
}

function ControlGroup({ actions }: { actions: Action[] }) {
  const [size, setSize] = useState({ width: 44, height: 44 })
  return (
    <Host
      style={{ ...size, maxWidth: '100%' }}
      actions={actions.map(({ title, disabled }) => ({ title, disabled }))}
      onGroupSize={({ nativeEvent }) =>
        setSize({ width: nativeEvent.width, height: Math.max(44, nativeEvent.height) })
      }
      onGroupAction={(event) => {
        const item = actions[event.nativeEvent.index]
        if (item && !item.disabled) item.onPress?.(event)
      }}
    />
  )
}
