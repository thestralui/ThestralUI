'use client'

import { AlertDialog as UiAlertDialog } from './index'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { styled } from '../../../styling/styled'
import { type ThestralUIElement } from '../../../styling/types/types'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import type * as React from 'react'
import { dialogContentStyles, dialogOverlayStyles } from '../dialog/dialog.skin'

export const AlertDialogOverlay = styled(UiAlertDialog.Overlay, {
  displayName: 'AlertDialogOverlay',
  ...dialogOverlayStyles,
})

export const AlertDialogContent = styled(UiAlertDialog.Content, {
  displayName: 'AlertDialogContent',
  ...dialogContentStyles,
  maxWidth: '90%',
  gap: '2',
})

// Keep stripping legacy refs at runtime. The root has no host to attach one to.
type AlertDialogRootProps = React.ComponentProps<typeof UiAlertDialog>
const AlertDialogRoot: React.FC<AlertDialogRootProps> = createRefComponent<
  ThestralUIElement,
  AlertDialogRootProps
>(function AlertDialog(props, _ref) {
  return <UiAlertDialog {...props} />
})

type AlertDialogParts = Pick<
  typeof UiAlertDialog,
  'Trigger' | 'Portal' | 'Title' | 'Description' | 'Action' | 'Cancel' | 'Destructive'
> & {
  Overlay: typeof AlertDialogOverlay
  Content: typeof AlertDialogContent
}

export const AlertDialog: typeof AlertDialogRoot & AlertDialogParts =
  withStaticProperties(AlertDialogRoot, {
    Trigger: UiAlertDialog.Trigger,
    Portal: UiAlertDialog.Portal,
    Title: UiAlertDialog.Title,
    Description: UiAlertDialog.Description,
    Action: UiAlertDialog.Action,
    Cancel: UiAlertDialog.Cancel,
    Destructive: UiAlertDialog.Destructive,
    Overlay: AlertDialogOverlay,
    Content: AlertDialogContent,
  })
