import { useState } from 'react'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { isAndroid } from '../../../runtime/environment'
import { SystemPresentation } from '../presentation/system-presentation'
import type { ResponsivePopoverProps } from './responsive-popover-types'

// Keep padding inside the measured body so the anchored window can fit and
// clamp the whole surface. An authored padding can still make it full bleed.
export const popoverContentInset = {
  // The host registry is only available when the first control renders.
  get padding() {
    if (!isAndroid) return 20
    return getNativeCapabilities().modules.ThestralMaterialControls?.anchoredPopovers
      ? 16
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
