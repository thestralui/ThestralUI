import { useLayoutEffect, useRef } from 'react'
import type { DrawerHostProps } from '@thestralui/contracts/system-ui/drawer'

export function DrawerWindow({
  children,
  panel,
  open,
  left,
  width,
  label,
  onOpenChange,
  dismissOnBackdrop,
  testID,
}: DrawerHostProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current
    if (!open || !node) return
    const trigger = node.ownerDocument.activeElement
    node.showModal()
    return () => {
      node.close()
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [open])

  return (
    <>
      {children}
      <dialog
        ref={dialog}
        aria-label={label}
        data-testid={testID && testID + '-backdrop'}
        onCancel={(event) => {
          event.preventDefault()
          onOpenChange(false)
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && dismissOnBackdrop)
            onOpenChange(false)
        }}
        style={{
          // The theme reset clears the browser's default display for closed dialogs.
          display: open ? 'block' : 'none',
          inset: 0,
          position: 'fixed',
          padding: 0,
          border: 0,
          margin: 0,
          width: '100%',
          height: '100dvh',
          maxHeight: 'none',
          maxWidth: 'none',
          color: 'inherit',
          background: 'rgba(0,0,0,.24)',
        }}
      >
        {open && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              [left ? 'left' : 'right']: 0,
              width,
              maxWidth: '100%',
            }}
          >
            {panel}
          </div>
        )}
      </dialog>
    </>
  )
}
