import { useState } from 'react'
import { isAndroid } from '@thestralui/constants'
import { SystemPresentation } from '@thestralui/sheet/system-presentation'
import type { ResponsivePopoverProps } from './responsivePopoverTypes'

// UIKit's adaptive sheet and Material's dialog both mask their corners.
// Keep the inset on the content so a full-bleed child can opt out.
export const popoverContentInset = { padding: isAndroid ? 24 : 20 }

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
