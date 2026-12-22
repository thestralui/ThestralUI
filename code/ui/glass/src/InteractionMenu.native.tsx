import { View, useMessages } from '@thestralui/core'
import { getNativeCapabilities } from '@thestralui/constants'
import { nativeControlView } from '@thestralui/native'
import type { ContextMenuProps, EditMenuProps } from './interactionTypes'
import { useNativeMenu } from './useNativeMenu'

const ContextHost = nativeControlView('ContextMenu')
const EditHost = nativeControlView('EditMenu')
const isAndroid = getNativeCapabilities().platform === 'android'

function SystemInteraction({
  children,
  items,
  style,
  testID,
  mode,
  accessibilityLabel,
  preview,
  onCommit,
  commitLabel,
  selectedText,
}: ContextMenuProps &
  Pick<EditMenuProps, 'selectedText'> & { mode: 'context' | 'edit' }) {
  const messages = useMessages()
  const Host = mode === 'context' ? ContextHost : EditHost
  const actions =
    isAndroid &&
    onCommit &&
    !items.some((item) => 'onPress' in item && item.onPress === onCommit)
      ? [
          {
            id: 'preview-commit',
            title: commitLabel ?? messages['menu.open'],
            onPress: onCommit,
          },
          ...items,
        ]
      : items
  const menu = useNativeMenu(actions, onCommit)
  const label = isAndroid ? accessibilityLabel || selectedText : undefined
  return (
    <Host
      style={style}
      testID={testID}
      mode={mode}
      {...menu}
      selectedText={selectedText}
      hasPreview={preview != null}
      canCommit={!!onCommit}
      accessible={!!label}
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : undefined}
    >
      {children}
      {!isAndroid && preview != null && (
        <View
          collapsable={false}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 }}
        >
          <View collapsable={false}>{preview}</View>
        </View>
      )}
    </Host>
  )
}

// A pending hold and its open menu belong to the original Android trigger.
// Retire the presentation when a list rebinds that trigger to another item.
export function ContextMenu(props: ContextMenuProps) {
  return <SystemInteraction key={props.testID} {...props} mode="context" />
}

export function EditMenu(props: EditMenuProps) {
  return <SystemInteraction key={props.testID} {...props} mode="edit" />
}
