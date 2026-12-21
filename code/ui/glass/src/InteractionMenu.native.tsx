import { isAndroid, View } from '@thestralui/core'
import { optionalNativeView } from './optionalNativeView'
import * as Drawn from './DrawnInteractionMenu'
import type { ContextMenuProps, EditMenuProps } from './interactionTypes'
import { isSystemGlassPlatform } from './nativeAppearance'
import { useNativeMenu } from './useNativeMenu'

const Host = optionalNativeView(
  isSystemGlassPlatform() && (globalThis as any).expo?.modules?.ThestralInteraction,
  'ThestralInteraction',
  'InteractionMenuView'
)

function SystemInteraction({
  children,
  items,
  style,
  testID,
  mode,
  preview,
  onCommit,
  selectedText,
}: ContextMenuProps &
  Pick<EditMenuProps, 'selectedText'> & { mode: 'context' | 'edit' }) {
  const menu = useNativeMenu(items)
  if (!Host) return null
  return (
    <Host
      style={style}
      testID={testID}
      mode={mode}
      {...menu}
      selectedText={selectedText}
      hasPreview={preview != null}
      canCommit={!!onCommit}
      onCommit={onCommit}
      accessible={false}
    >
      {children}
      {preview != null && (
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
  return Host ? (
    <SystemInteraction key={props.testID} {...props} mode="context" />
  ) : (
    <Drawn.ContextMenu key={isAndroid ? props.testID : undefined} {...props} />
  )
}

export function EditMenu(props: EditMenuProps) {
  return Host ? (
    <SystemInteraction key={props.testID} {...props} mode="edit" />
  ) : (
    <Drawn.EditMenu key={isAndroid ? props.testID : undefined} {...props} />
  )
}
