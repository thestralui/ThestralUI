import { isValidElement } from 'react'
import { View } from '../../../styling/types/native-view'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { isAndroid } from '../../../runtime/environment'
import { nativeControlView } from '../../../styling/ports/native-controls'
import type { ContextMenuProps, EditMenuProps } from './interaction-types'
import { useNativeMenu } from './use-native-menu'

const ContextHost = nativeControlView('ContextMenu')
const EditHost = nativeControlView('EditMenu')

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
  // A floating Copy command belongs to the passage that opened it. Retire
  // the Android selection when the keyed editor or its text changes.
  const key = isAndroid
    ? JSON.stringify([
        props.testID,
        props.selectedText,
        isValidElement(props.children) ? props.children.key : null,
      ])
    : props.testID
  return <SystemInteraction key={key} {...props} mode="edit" />
}
