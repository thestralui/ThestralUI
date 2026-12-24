'use client'

// styled Dialog = the unstyled @thestralui/ui Dialog behavior + the default v2-look
// skin on its Overlay (scrim background) and Content (background, border,
// padding, radius, shadow). The behavior frames keep only positioning +
// pointer-event bookkeeping. Single skin definition; the shadcn registry item is
// generated from this file.
//
// the opt-in `elevate` + `bordered` v2-compat variants (formerly from
// ThemeableStack) live on the unstyled DialogContent frame, so
// `<Dialog.Content elevate bordered>` keeps working; this skin only adds the
// static background/border/padding/radius.
import {
  createRefComponent,
  createStyledHOC,
  styled,
  type ThestralUIElement,
  withStaticProperties,
} from '@thestralui/core'
import { Dialog as UiDialog, useDialogContext } from '@thestralui/dialog'
import type * as React from 'react'

export const dialogOverlayStyles = {
  backgroundColor: 'background',
} as const

export const dialogContentStyles = {
  backgroundColor: 'background',
  borderWidth: 1,
  borderColor: 'border-color',
  padding: '4',
  borderRadius: '4',
  elevate: true,
} as const

export const DialogOverlay = styled(UiDialog.Overlay, {
  displayName: 'DialogOverlay',
  ...dialogOverlayStyles,
})

const DrawnDialogContent = styled(UiDialog.Content, {
  displayName: 'DialogContent',
  ...dialogContentStyles,
  maxWidth: '90%',
  gap: '2',
})

// The OS supplies the outer surface. Only apply the skin's defaults to
// drawn dialogs, so native content can still use the caller's own styles.
export const DialogContent =
  process.env.THESTRALUI_TARGET === 'web'
    ? DrawnDialogContent
    : createStyledHOC(
        UiDialog.Content,
        function DialogContent(props, ref) {
          const { native } = useDialogContext(props.scope)
          const Content = native ? UiDialog.Content : DrawnDialogContent
          return <Content {...props} ref={ref} />
        },
        { displayName: 'DialogContent', staticConfig: { memo: true } }
      )

// `withStaticProperties` assigns onto the component it is given, so composing the
// styled parts straight onto UiDialog would rewrite @thestralui/ui's own
// Dialog.Overlay/.Content for every consumer of the unstyled package — the styled
// layer would leak into the unstyled one. Compose onto a fresh root and carry the
// behavior parts this skin does not restyle.
const DialogRoot = createRefComponent<
  ThestralUIElement,
  React.ComponentProps<typeof UiDialog>
>(function Dialog(props, ref) {
  return <UiDialog {...props} ref={ref} />
})

export const Dialog = withStaticProperties(DialogRoot, {
  Trigger: UiDialog.Trigger,
  Portal: UiDialog.Portal,
  Title: UiDialog.Title,
  Description: UiDialog.Description,
  Close: UiDialog.Close,
  FocusScope: UiDialog.FocusScope,
  Adapt: UiDialog.Adapt,
  Overlay: DialogOverlay,
  Content: DialogContent,
})
