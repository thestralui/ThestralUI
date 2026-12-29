import { useState } from 'react'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { SystemPresentation } from '../presentation/system-presentation'
import type { ResponsivePopoverProps } from './responsive-popover-types'

// PopupWindow supplies its own background inset. Older Android hosts use a
// rounded dialog, which needs the same child inset as a Material dialog.
export const popoverContentInset = {
  // The host registry is only available when the first control renders.
  get padding() {
    if (!isAndroid) return 20
    return getNativeCapabilities().modules.ThestralMaterialControls?.anchoredPopovers
      ? 0
      : 24
  },
}

export function ResponsivePopover({
  open,
  onOpenChange,
  placement,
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
      {...{ placement }}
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
