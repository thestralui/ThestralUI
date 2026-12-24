'use client'

import { AlertDialog as UiAlertDialog } from '@thestralui/alert-dialog'
import {
  createRefComponent,
  styled,
  type ThestralUIElement,
  withStaticProperties,
} from '@thestralui/core'
import type * as React from 'react'
import { dialogContentStyles, dialogOverlayStyles } from './Dialog'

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

const AlertDialogRoot = createRefComponent<
  ThestralUIElement,
  React.ComponentProps<typeof UiAlertDialog>
>(function AlertDialog(props, _ref) {
  return <UiAlertDialog {...props} />
})

export const AlertDialog = withStaticProperties(AlertDialogRoot, {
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
