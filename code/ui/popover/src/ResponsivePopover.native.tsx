import { useState } from 'react'
import { getNativeCapabilities, isAndroid } from '@thestralui/constants'
import { SystemPresentation } from '@thestralui/sheet/system-presentation'
import type { ResponsivePopoverProps } from './responsivePopoverTypes'

// PopupWindow supplies its own background inset. Older Android hosts use a
// rounded dialog, which needs the same child inset as a Material dialog.
const anchored =
  getNativeCapabilities().modules.ThestralMaterialControls?.anchoredPopovers
export const popoverContentInset = { padding: isAndroid ? (anchored ? 0 : 24) : 20 }

export function ResponsivePopover({
  open,
  onOpenChange,
  anchorID,
  anchorRef,
  anchorRect,
  label,
  dismissible,
  keepMounted,
  children,
}: ResponsivePopoverProps) {
  const [removed, setRemoved] = useState(!open)
  if (removed && open) setRemoved(false)
  if (removed && !keepMounted && !open) return null
  return (
    <SystemPresentation
      kind="popover"
      open={open}
      onOpenChange={onOpenChange}
      anchorID={anchorID}
      anchorRef={anchorRef}
      anchorRect={anchorRect ?? undefined}
      label={label}
      dismissible={dismissible}
      onDismiss={() => setRemoved(true)}
    >
      {children}
    </SystemPresentation>
  )
}
