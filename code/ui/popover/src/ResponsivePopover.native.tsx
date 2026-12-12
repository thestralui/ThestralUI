import { useTheme } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { ScrollView } from '@thestralui/scroll-view'
import { Sheet, getNativeSheet } from '@thestralui/sheet'
import { Platform } from 'react-native'
import type { ResponsivePopoverProps } from './responsivePopoverTypes'

// The standalone Material dialog and the fallback sheet use the same shape.
const materialSurface = { corner: 28 } as const

export function ResponsivePopover({
  open,
  onOpenChange,
  label,
  dismissible,
  keepMounted,
  children,
}: ResponsivePopoverProps) {
  const theme = useTheme()
  const surface = theme.surface ? 'surface' : 'background'
  if (Platform.OS === 'android' && (!dismissible || !getNativeSheet('android'))) {
    return (
      <Dialog
        modal
        open={open}
        onOpenChange={(next) => {
          if (next || dismissible) onOpenChange(next)
        }}
        keepChildrenMounted={keepMounted}
      >
        <Dialog.Portal>
          <Dialog.Overlay backgroundColor="black/32" />
          <Dialog.Content
            aria-label={label}
            accessibilityViewIsModal
            backgroundColor={surface}
            minWidth={200}
            maxWidth="90%"
            maxHeight="85%"
            borderRadius={materialSurface.corner}
          >
            <ScrollView flexGrow={0} flexShrink={1} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    )
  }
  return (
    <Sheet
      native
      modal
      open={open}
      onOpenChange={onOpenChange}
      aria-label={label}
      snapPointsMode="fit"
      snapPoints={['fit']}
      dismissOnOverlayPress={dismissible}
      dismissOnSnapToBottom={dismissible}
      disableDrag={!dismissible}
      unmountChildrenWhenHidden={!keepMounted}
    >
      <Sheet.Overlay backgroundColor="black/40" />
      <Sheet.Container
        backgroundColor={surface}
        borderTopLeftRadius={materialSurface.corner}
        borderTopRightRadius={materialSurface.corner}
      >
        <Sheet.ScrollView keyboardShouldPersistTaps="handled" flexGrow={0}>
          {children}
        </Sheet.ScrollView>
      </Sheet.Container>
    </Sheet>
  )
}
