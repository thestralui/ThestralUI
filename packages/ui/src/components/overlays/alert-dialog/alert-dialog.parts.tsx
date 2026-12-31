import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { wrapChildrenInText } from '../../typography/text'
import {
  guardDrawnControl,
  shouldRenderNativePlatform,
} from '../../../runtime/ports/control-mode'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getPressLabelProps } from '../../../behaviors/accessibility/getPressLabelProps'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { alertDialogMessages } from '../../../behaviors/messages/en'
import { useControllableState } from '../../../hooks/use-controllable-state'
// forked from radix-ui
// https://github.com/radix-ui/primitives/blob/main/packages/react/alert-dialog/src/AlertDialog.tsx

import { useComposedRefs } from '../../../runtime/refs'
import { isWeb as runtimeIsWeb } from '../../../runtime/environment'
import type { StaticConfigPublic, ThestralUIElement } from '../../../styling/types/types'
import { Slottable } from '../../../styling/Slot'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { createStyledContext } from '../../../styling/createStyledContext'
import { styled } from '../../../styling/styled'
import type {
  DialogCloseProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogOverlayExtraProps,
  DialogOverlayProps,
  DialogPortalProps,
  DialogProps,
  DialogTitleProps,
  DialogTriggerProps,
} from '../dialog'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogContentFrame,
  DialogDescription,
  DialogOverlay,
  DialogOverlayFrame,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  DialogWarningProvider,
} from '../dialog'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import * as React from 'react'

import { ALERT_DIALOG_PART, type AlertDialogPartStaticConfig } from './alert-dialog-part'
import { descriptionPresent } from '../../../runtime/ports/dialog-labels'
import { useNativeAlertDialog } from './use-native-alert-dialog'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

const getAlertDialogScope = (scope?: string) => scope

/* -------------------------------------------------------------------------------------------------
 * AlertDialog
 * -----------------------------------------------------------------------------------------------*/

const ROOT_NAME = 'AlertDialog'
export type AlertDialogScopes = string

type ScopedProps<P> = Omit<P, 'scope'> & { scope?: AlertDialogScopes }

type AlertDialogProps = ScopedProps<Omit<DialogProps, 'modal'>>

/* -------------------------------------------------------------------------------------------------
 * AlertDialogTrigger
 * -----------------------------------------------------------------------------------------------*/

const TRIGGER_NAME = 'AlertDialogTrigger'

function controlChildren({
  asChild,
  children,
}: Pick<DialogTriggerProps, 'asChild' | 'children'>) {
  return isWeb || asChild ? children : wrapChildrenInText(Text, { children })
}

type AlertDialogTriggerProps = ScopedProps<DialogTriggerProps>

// The native presenter injects these when cloning a trigger.
type NativeTriggerProps = AlertDialogTriggerProps & {
  __native?: boolean
  __onPress?: () => void
}

const NativeAlertDialogTriggerFrame = styled(
  View,
  {
    displayName: TRIGGER_NAME,
  },
  {
    [ALERT_DIALOG_PART]: 'trigger',
  } satisfies AlertDialogPartStaticConfig as StaticConfigPublic
)

const AlertDialogTrigger = createStyledHOC(
  NativeAlertDialogTriggerFrame,
  function AlertDialogTrigger(props: AlertDialogTriggerProps, forwardedRef) {
    if ((props as NativeTriggerProps).__native) {
      const { onPress, __onPress, ...rest } = props as NativeTriggerProps
      delete rest.__native
      return (
        <NativeAlertDialogTriggerFrame
          role="button"
          aria-haspopup="dialog"
          {...rest}
          ref={forwardedRef}
          onPress={composeEventHandlers(onPress, __onPress)}
        >
          {controlChildren(rest)}
        </NativeAlertDialogTriggerFrame>
      )
    }

    const { scope, ...triggerProps } = props
    return (
      <DialogTrigger
        scope={getAlertDialogScope(scope)}
        {...triggerProps}
        ref={forwardedRef}
      >
        {controlChildren(triggerProps)}
      </DialogTrigger>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogPortal
 * -----------------------------------------------------------------------------------------------*/

type AlertDialogPortalProps = ScopedProps<DialogPortalProps>

const AlertDialogPortal: React.FC<AlertDialogPortalProps> = function AlertDialogPortal(
  props: ScopedProps<AlertDialogPortalProps>
) {
  const { scope, ...portalProps } = props
  return <DialogPortal scope={getAlertDialogScope(scope)} {...portalProps} />
}

/* -------------------------------------------------------------------------------------------------
 * AlertDialogOverlay
 * -----------------------------------------------------------------------------------------------*/

const OVERLAY_NAME = 'AlertDialogOverlay'

const AlertDialogOverlayFrame = styled(DialogOverlayFrame, {
  displayName: OVERLAY_NAME,
})

type AlertDialogOverlayExtraProps = ScopedProps<{}> & DialogOverlayExtraProps
type AlertDialogOverlayProps = AlertDialogOverlayExtraProps & DialogOverlayProps

const AlertDialogOverlay = createStyledHOC(
  AlertDialogOverlayFrame,
  function AlertDialogOverlay(props: AlertDialogOverlayProps, forwardedRef) {
    const { scope, ...overlayProps } = props
    return (
      <DialogOverlay
        scope={getAlertDialogScope(scope)}
        {...overlayProps}
        ref={forwardedRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogContent
 * -----------------------------------------------------------------------------------------------*/

const CONTENT_NAME = 'AlertDialogContent'

type AlertDialogContentContextValue = {
  cancelRef?: React.RefObject<ThestralUIElement | null>
  destructiveRef?: React.RefObject<ThestralUIElement | null>
}

const {
  Provider: AlertDialogContextProvider,
  useStyledContext: useAlertDialogContentContext,
} = createStyledContext<AlertDialogContentContextValue>({}, 'AlertDialogContext')

type AlertDialogContentProps = ScopedProps<
  Omit<DialogContentProps, 'onPointerDownOutside' | 'onInteractOutside'>
>

// a styled HOC, not a plain component wrapping DialogContent: `styled()` on a
// plain component would land the animation props on this outer frame, which
// renders above the presence boundary DialogContent creates, and an exiting
// frame that never joins presence finishes its exit instantly
const AlertDialogContentFrame = styled(DialogContentFrame, {
  displayName: CONTENT_NAME,
})

const AlertDialogContent = createStyledHOC(
  AlertDialogContentFrame,
  function AlertDialogContent(props: AlertDialogContentProps, forwardedRef) {
    const { scope, children, ...contentProps } = props
    const dialogScope = getAlertDialogScope(scope)
    const contentRef = React.useRef<ThestralUIElement>(null)
    const composedRefs = useComposedRefs(forwardedRef, contentRef)
    const cancelRef = React.useRef<ThestralUIElement | null>(null)
    const destructiveRef = React.useRef<ThestralUIElement | null>(null)

    return (
      <DialogWarningProvider
        contentName={CONTENT_NAME}
        titleName={TITLE_NAME}
        docsSlug="alert-dialog"
      >
        <AlertDialogContextProvider
          scope={scope}
          cancelRef={cancelRef}
          destructiveRef={destructiveRef}
        >
          <DialogContent
            role="alertdialog"
            aria-modal={true}
            scope={dialogScope}
            {...contentProps}
            ref={composedRefs}
            onOpenAutoFocus={composeEventHandlers(
              contentProps.onOpenAutoFocus,
              (event) => {
                if (isWeb && cancelRef.current) {
                  event.cancel()
                  cancelRef.current.focus({ preventScroll: true })
                }
              }
            )}
            onPointerDownOutside={(event) => event.cancel()}
            onInteractOutside={(event) => event.cancel()}
          >
            {/**
             * We have to use `Slottable` here as we cannot wrap the `AlertDialogContentProvider`
             * around everything, otherwise the `DescriptionWarning` would be rendered straight away.
             * This is because we want the accessibility checks to run only once the content is actually
             * open and that behaviour is already encapsulated in `DialogContent`.
             */}
            <Slottable>{children}</Slottable>
            {process.env.NODE_ENV === 'development' && (
              <RegisteredDescriptionWarning contentRef={contentRef} />
            )}
          </DialogContent>
        </AlertDialogContextProvider>
      </DialogWarningProvider>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogTitle
 * -----------------------------------------------------------------------------------------------*/

const TITLE_NAME = 'AlertDialogTitle'

type AlertDialogTitleProps = ScopedProps<DialogTitleProps>

const AlertDialogTitleFrame = styled(
  Text,
  {
    displayName: TITLE_NAME,
  },
  {
    [ALERT_DIALOG_PART]: 'title',
  } satisfies AlertDialogPartStaticConfig as StaticConfigPublic
)

const AlertDialogTitle = createStyledHOC(
  AlertDialogTitleFrame,
  function AlertDialogTitle(props: AlertDialogTitleProps, forwardedRef) {
    const { scope, ...titleProps } = props
    if (isWeb) {
      // selectionColor is an input style on web, and both properties are
      // native-only on static text. Keep them off the underlying heading.
      if ('selectionColor' in titleProps) delete titleProps.selectionColor
      if ('textAlignVertical' in titleProps) delete titleProps.textAlignVertical
    }
    return (
      <DialogTitle
        scope={getAlertDialogScope(scope)}
        {...titleProps}
        ref={forwardedRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogDescription
 * -----------------------------------------------------------------------------------------------*/

const DESCRIPTION_NAME = 'AlertDialogDescription'

type AlertDialogDescriptionProps = ScopedProps<DialogDescriptionProps>

const AlertDialogDescriptionFrame = styled(
  Text,
  {
    displayName: DESCRIPTION_NAME,
  },
  {
    [ALERT_DIALOG_PART]: 'description',
  } satisfies AlertDialogPartStaticConfig as StaticConfigPublic
)

const AlertDialogDescription = createStyledHOC(
  AlertDialogDescriptionFrame,
  function AlertDialogDescription(props: AlertDialogDescriptionProps, forwardedRef) {
    const { scope, ...descriptionProps } = props
    if (isWeb) {
      if ('selectionColor' in descriptionProps) delete descriptionProps.selectionColor
      if ('textAlignVertical' in descriptionProps)
        delete descriptionProps.textAlignVertical
    }
    return (
      <DialogDescription
        scope={getAlertDialogScope(scope)}
        {...descriptionProps}
        ref={forwardedRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogAction
 * -----------------------------------------------------------------------------------------------*/

const ACTION_NAME = 'AlertDialogAction'

type AlertDialogActionProps = ScopedProps<DialogCloseProps>

const AlertDialogActionFrame = styled(
  View,
  {
    displayName: ACTION_NAME,
  },
  {
    [ALERT_DIALOG_PART]: 'action',
  } satisfies AlertDialogPartStaticConfig as StaticConfigPublic
)

const AlertDialogAction = createStyledHOC(
  AlertDialogActionFrame,
  function AlertDialogAction(props: AlertDialogActionProps, forwardedRef) {
    const { scope, ...actionProps } = props
    const messages = useComponentMessages(alertDialogMessages)
    const label = getPressLabelProps(props.children, messages['alertDialog.action'])
    return (
      <DialogClose
        scope={getAlertDialogScope(scope)}
        {...label}
        {...actionProps}
        ref={forwardedRef}
      >
        {controlChildren(actionProps)}
      </DialogClose>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogCancel
 * -----------------------------------------------------------------------------------------------*/

const CANCEL_NAME = 'AlertDialogCancel'

type AlertDialogCancelProps = ScopedProps<DialogCloseProps>

const AlertDialogCancelFrame = styled(
  View,
  {
    displayName: CANCEL_NAME,
  },
  {
    [ALERT_DIALOG_PART]: 'cancel',
  } satisfies AlertDialogPartStaticConfig as StaticConfigPublic
)

const AlertDialogCancel = createStyledHOC(
  AlertDialogCancelFrame,
  function AlertDialogCancel(props: AlertDialogCancelProps, forwardedRef) {
    const { scope, ...cancelProps } = props
    const messages = useComponentMessages(alertDialogMessages)
    const label = getPressLabelProps(props.children, messages['alertDialog.cancel'])
    const { cancelRef } = useAlertDialogContentContext(scope)
    const ref = useComposedRefs(forwardedRef, cancelRef)
    return (
      <DialogClose
        scope={getAlertDialogScope(scope)}
        {...label}
        {...cancelProps}
        ref={ref}
      >
        {controlChildren(cancelProps)}
      </DialogClose>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * AlertDialogDestructive
 * -----------------------------------------------------------------------------------------------*/

const DESTRUCTIVE_NAME = 'AlertDialogDestructive'

type AlertDialogDestructiveProps = ScopedProps<DialogCloseProps>

const AlertDialogDestructiveFrame = styled(
  View,
  {
    displayName: DESTRUCTIVE_NAME,
  },
  {
    [ALERT_DIALOG_PART]: 'destructive',
  } satisfies AlertDialogPartStaticConfig as StaticConfigPublic
)

const AlertDialogDestructive = createStyledHOC(
  AlertDialogDestructiveFrame,
  function AlertDialogDestructive(props: AlertDialogDestructiveProps, forwardedRef) {
    const { scope, ...destructiveProps } = props
    const messages = useComponentMessages(alertDialogMessages)
    const label = getPressLabelProps(props.children, messages['alertDialog.destructive'])
    const { destructiveRef } = useAlertDialogContentContext(scope)
    const ref = useComposedRefs(forwardedRef, destructiveRef)
    return (
      <DialogClose
        scope={getAlertDialogScope(scope)}
        {...label}
        {...destructiveProps}
        ref={ref}
      >
        {controlChildren(destructiveProps)}
      </DialogClose>
    )
  }
)

/* ---------------------------------------------------------------------------------------------- */

type DescriptionWarningProps = {
  contentRef: React.RefObject<ThestralUIElement | null>
}

// Dialog labels register in layout effects. Wait until the resulting ID
// association has committed before mounting the development validator.
function RegisteredDescriptionWarning({ contentRef }: DescriptionWarningProps) {
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    if (!isWeb) return
    const frame = renderer.requestFrame(() => setReady(true))
    return () => renderer.cancelFrame(frame)
  }, [])
  return ready ? <DescriptionWarning contentRef={contentRef} /> : null
}

const DescriptionWarning: React.FC<DescriptionWarningProps> = ({ contentRef }) => {
  React.useEffect(() => {
    if (!isWeb || process.env.NODE_ENV !== 'development') return
    if (!descriptionPresent(contentRef.current)) {
      console.warn(`\`${CONTENT_NAME}\` requires a description for the component to be accessible for screen reader users.
  
        You can add a description to the \`${CONTENT_NAME}\` by passing a \`${DESCRIPTION_NAME}\` component as a child, which also benefits sighted users by adding visible context to the dialog.
        
        Alternatively, you can use your own component as a description by assigning it an \`id\` and passing the same value to the \`aria-describedby\` prop in \`${CONTENT_NAME}\`. If the description is confusing or duplicative for sighted users, you can use the \`@radix-ui/react-visually-hidden\` primitive as a wrapper around your description component.
        
        For more information, see https://github.com/roopism/thestralUI`)
    }
  }, [contentRef])

  return null
}

const AlertDialogInner: React.FC<AlertDialogProps> = (props) => {
  const { scope, native: requested, ...alertDialogProps } = props
  const native = !isWeb && !!shouldRenderNativePlatform(requested)
  const dialogScope = getAlertDialogScope(scope)

  // Both presentations share one owner. A prop change must never restore a
  // separate copy of defaultOpen when the previous presentation has closed.
  const [open, onOpenChange] = useControllableState({
    prop: props.open,
    defaultProp: props.defaultOpen ?? false,
    onChange: props.onOpenChange,
  })
  const nativeAlert = useNativeAlertDialog(
    { ...props, native, open, onOpenChange },
    AlertDialogPortal
  )
  if (nativeAlert) return nativeAlert
  // Opaque translated parts need React to render them. Preserve the resolved
  // choice, including an explicit opt-out, when handing off to Dialog.
  if (
    !isWeb &&
    !native &&
    !guardDrawnControl('AlertDialog', 'same-style AlertDialog', 'same-style')
  )
    return null
  return (
    <Dialog
      scope={dialogScope}
      {...alertDialogProps}
      native={native}
      open={open}
      onOpenChange={onOpenChange}
      modal
    />
  )
}

const AlertDialog = createAlertDialog()
function createAlertDialog() {
  const AlertDialog = withStaticProperties(AlertDialogInner, {
    Trigger: AlertDialogTrigger,
    Portal: AlertDialogPortal,
    Overlay: AlertDialogOverlay,
    Content: AlertDialogContent,
    Action: AlertDialogAction,
    Cancel: AlertDialogCancel,
    Destructive: AlertDialogDestructive,
    Title: AlertDialogTitle,
    Description: AlertDialogDescription,
  })
  AlertDialog.displayName = ROOT_NAME
  return AlertDialog
}

export {
  //
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogDestructive,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}

export type {
  AlertDialogActionProps,
  AlertDialogCancelProps,
  AlertDialogDestructiveProps,
  AlertDialogContentProps,
  AlertDialogDescriptionProps,
  AlertDialogOverlayProps,
  AlertDialogPortalProps,
  AlertDialogProps,
  AlertDialogTitleProps,
  AlertDialogTriggerProps,
}
