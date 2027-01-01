import { descriptionPresent, hasDialogTitle } from '../../../runtime/ports/dialog-labels'
import {
  focusLeftDialog,
  containsDialogTrigger,
  returnDialogFocus,
} from '../../../runtime/ports/dialog-focus'
import { guardDrawnControl } from '../../../runtime/control-mode'
import {
  Adapt,
  AdaptParent,
  AdaptPortalContents,
  ProvideAdaptContext,
  useAdaptContext,
  useAdaptIsActive,
} from '../../../behaviors/layering/adapt/Adapt'
import { Animate } from '../../../behaviors/presence/Animate'
import { useComposedRefs } from '../../../runtime/refs'
import {
  isWeb as runtimeIsWeb,
  useIsomorphicLayoutEffect,
} from '../../../runtime/environment'
import type { FrameFocusCaptureProps } from '../../../styling/types/native-view'
import type {
  GetProps,
  OnTransition,
  ThestralUIElement,
} from '../../../styling/types/types'
import type { NativeValue } from '@thestralui/core/controls/platform'
import type { ViewProps } from '../../../styling/types/native-view'
import { htmlTemplates } from '../../../styling/html/htmlHosts'
import { createChangeEventDetails } from '../../../styling/eventDetails'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { createStyledContext } from '../../../styling/createStyledContext'
import { createRefComponent } from '../../../runtime/refs/compose-refs'
import { getExpandedShorthand } from '../../../styling/getExpandedShorthands'
import { LayoutMeasurementController } from '../../../runtime/hook-ports'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { styled } from '../../../styling/styled'
import { Theme } from '../../../styling/theme/Theme'
import { getPressLabelProps } from '../../../behaviors/accessibility/getPressLabelProps'
import { hooks } from '../../../styling/hosts'
import { useEvent } from '../../../runtime/event'
import { useComponentMessages } from '../../../behaviors/messages/MessageProvider'
import { dialogMessages } from '../../../behaviors/messages/en'
import { useThemeName } from '../../../styling/theme/useThemeName'
import { View } from '../../../styling/types/native-view'
import { createContext } from '../../../hooks/create-context'
import type { DismissableProps } from '../../../behaviors/layering/DismissableProps'
import { Dismissable } from '../../../behaviors/layering/Dismissable'
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types'
import { FocusScope } from '../../../behaviors/focus/scope/FocusScope'
import { FocusScopeController } from '../../../behaviors/focus/scope/FocusScopeController'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import { needsPortalRepropagation } from '../../../behaviors/layering/portal/constants'
import { Portal } from '../../../behaviors/layering/Portal'
import { PortalItem } from '../../../behaviors/layering/portal/PortalItem'
import { resolveViewZIndex } from '../../../behaviors/layering/portal/helpers'
import { SystemPresentation } from '../presentation/system-presentation'
import { RemoveScroll } from '../../../behaviors/layering/RemoveScroll'
import type { YStackProps } from '../../layout/stack'
import { ButtonNestingContext } from '../../../behaviors/accessibility/NestingContext'
import { YStack } from '../../layout/stack'
import { H2, Paragraph } from '../../typography/text'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { StackZIndexContext } from '../../../behaviors/layering/z-index/StackZIndex'
import * as React from 'react'
import {
  NativePortalHost,
  useDialogInsets,
  dialogContentInset,
  dialogDetent,
  dialogSystemTitle,
  dialogTitleText,
  dialogTitleStyle,
  dialogViewport,
} from './dialog-presentation'
import { useDialogBack } from './use-dialog-back'
import {
  useNativeCloseAutoFocus,
  useNativeFocusEnter,
  useNativeFocusReturn,
} from './use-native-focus-return'

// Dist folds the target at build time. Source consumers can resolve prebuilt constants.
const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

export type DialogScopes = string

type ScopedProps<P> = P & { scope?: DialogScopes }

type DialogProps = ScopedProps<{
  /** Host the content in the platform's own presentation window. */
  native?: NativeValue<'mobile' | 'ios' | 'android'>
  /** Allow dismissal from system Back and outside taps. */
  cancelable?: boolean
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean

  /**
   * When true, children never un-mount, otherwise they mount on open.
   *
   * @default false
   */
  keepChildrenMounted?: boolean
  onOpenChange?(open: boolean): void
  modal?: boolean

  /**
   * Used to disable the remove scroll functionality when open
   */
  disableRemoveScroll?: boolean

  /**
   * Called when the dialog open/close animation completes.
   */
  onAnimationComplete?: (info: { open: boolean }) => void
}>

type DialogContextValue = {
  native?: boolean
  cancelable?: boolean
  forceMount?: boolean
  keepChildrenMounted?: boolean
  disableRemoveScroll?: boolean
  hasPresentParts: boolean
  setPartPresence(id: string, present: boolean): void
  triggerRef: React.RefObject<ThestralUIElement | null>
  contentRef: React.RefObject<ThestralUIElement | null>
  contentId: string
  titleId: string
  descriptionId: string
  titlePresent: boolean
  descriptionPresent: boolean
  setTitlePresent(present: boolean): void
  setDescriptionPresent(present: boolean): void
  onOpenToggle(): void
  open: Exclude<DialogProps['open'], void | null>
  onOpenChange: Exclude<DialogProps['onOpenChange'], void | null>
  modal: Exclude<DialogProps['modal'], void | null>
  dialogScope: DialogScopes
  adaptScope: string
  onAnimationComplete?: DialogProps['onAnimationComplete']
}

export const DialogContext = createStyledContext<DialogContextValue>(
  // since we always provide this we can avoid setting here
  {},
  'Dialog__'
)

export const { useStyledContext: useDialogContext, Provider: DialogProvider } =
  DialogContext

/* -------------------------------------------------------------------------------------------------
 * DialogTrigger
 * -----------------------------------------------------------------------------------------------*/

const DialogTriggerFrame = styled(View, {
  displayName: 'DialogTrigger',
})

type DialogTriggerProps = ScopedProps<ViewProps>

const DialogTrigger = createStyledHOC(
  DialogTriggerFrame,
  function DialogTrigger(propsIn: ScopedProps<{}>, forwardedRef) {
    const props: DialogTriggerProps = propsIn
    const { scope, ...triggerProps } = props
    const isInsideButton = React.useContext(ButtonNestingContext)
    const context = useDialogContext(scope)
    const { triggerRef } = context
    const localTrigger = React.useRef<ThestralUIElement>(null)
    const trackTrigger = React.useCallback(
      (node: ThestralUIElement | null) => {
        if (!triggerRef.current || triggerRef.current === localTrigger.current) {
          triggerRef.current = node
        }
        localTrigger.current = node
      },
      [triggerRef]
    )
    const composedTriggerRef = useComposedRefs(forwardedRef, trackTrigger)
    // only mark descendants as button-nested when this trigger renders its OWN
    // <button>. with asChild the child element BECOMES the trigger (it receives
    // our composed onPress directly), so it is the control, not a decorative
    // button nested inside one - forcing nesting here would strip its
    // interactivity (Button's nested branch neutralizes role/tabIndex/press).
    // preserve whatever nesting the trigger itself sits in. matches Popover.Trigger.
    return (
      <ButtonNestingContext.Provider value={props.asChild ? isInsideButton : true}>
        <DialogTriggerFrame
          render={isInsideButton ? 'span' : 'button'}
          {...(isWeb && !isInsideButton && !props.asChild && { type: 'button' })}
          aria-haspopup="dialog"
          aria-expanded={context.open}
          aria-controls={context.contentId}
          data-state={getState(context.open)}
          {...triggerProps}
          ref={composedTriggerRef}
          onPress={composeEventHandlers(props.onPress as any, () => {
            triggerRef.current = localTrigger.current
            context.onOpenToggle()
          })}
        />
      </ButtonNestingContext.Provider>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * DialogPortal
 * -----------------------------------------------------------------------------------------------*/

type DialogPortalProps = ScopedProps<
  YStackProps & {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean
  }
>

export const DialogPortalFrame = styled(YStack, {
  pointerEvents: 'none',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'absolute web:fixed',
  inset: 0,
  borderWidth: 'web:0px',
  backgroundColor: 'web:transparent',
  style: isWeb ? { color: 'inherit' } : undefined,
  maxInlineSize: 'web:none',
  margin: 'web:0px',
  width: 'web:auto',
  height: 'web:auto',
  maxHeight: 'web:100vh',
  zIndex: 'web:1',
})

// Android Modal routes Back through its window. A portaled dialog must
// deliver that request to the same cancelable callback as Dismissable.
const escapeHandlers = new WeakMap<
  DialogContextValue['contentRef'],
  NonNullable<DismissableProps['onEscapeKeyDown']>
>()
function requestEscape(content: DialogContextValue['contentRef'], dismiss: () => void) {
  const event = createChangeEventDetails<'escape-key', React.KeyboardEvent>('escape-key')
  escapeHandlers.get(content)?.(event)
  if (!event.isCanceled) dismiss()
}

const usePortalBack = isWeb ? () => {} : useNativePortalBack

function useNativePortalBack(
  active: boolean,
  contentRef: DialogContextValue['contentRef'],
  setOpen: (open: boolean) => void,
  cancelable: boolean
) {
  const requestBack = useEvent(() => requestEscape(contentRef, () => setOpen(false)))
  useDialogBack(active, requestBack, cancelable)
}

// Teleport moves native views only. Keep the React body under its original
// providers, but reserve its measured height at the sheet's available width.
// Otherwise a fitted sheet sizes itself around an empty, zero-height host.
function AdaptedDialogPortal({
  target,
  children,
}: {
  target: ReturnType<typeof useAdaptContext>
  children: React.ReactNode
}) {
  const name = React.useId()
  const [width, setWidth] = React.useState<number>()
  const [height, setHeight] = React.useState<number>()
  return (
    <>
      <ProvideAdaptContext {...target} portalName={undefined}>
        <AdaptPortalContents scope={target.scopeName}>
          <View
            pointerEvents="box-none"
            alignSelf="stretch"
            height={height}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          >
            <NativePortalHost name={name} fill />
          </View>
        </AdaptPortalContents>
      </ProvideAdaptContext>
      <PortalItem hostName={name}>
        <View
          pointerEvents="box-none"
          width={width}
          flexShrink={0}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        >
          {children}
        </View>
      </PortalItem>
    </>
  )
}

const DialogPortalItem = ({
  context,
  children,
}: {
  context: DialogContextValue
  children: React.ReactNode
}) => {
  const themeName = useThemeName()
  const adaptContext = useAdaptContext(context.adaptScope)
  const isAdapted = adaptContext.active

  let content = <Theme name={themeName}>{children}</Theme>

  // not just adapted - both sheet and portal for modal need it
  if (needsPortalRepropagation()) {
    content = (
      <ProvideAdaptContext {...adaptContext}>
        <DialogProvider {...context}>{content}</DialogProvider>
      </ProvideAdaptContext>
    )
  }

  if (!isWeb && isAdapted && PortalItem.getPlacement?.() === 'linked') {
    return <AdaptedDialogPortal target={adaptContext}>{content}</AdaptedDialogPortal>
  }

  // On web DialogPortal owns the root portal. Only adapted content uses this slot.
  return isWeb || isAdapted ? (
    <AdaptPortalContents scope={context.adaptScope}>{content}</AdaptPortalContents>
  ) : (
    <Portal
      stackZIndex
      open={!!context.open}
      accessibilityViewIsModal={!!context.open && context.modal}
      accessibilityElementsHidden={!context.open}
      onRequestClose={() => {
        if (context.cancelable !== false)
          requestEscape(context.contentRef, () => context.onOpenChange(false))
      }}
    >
      {content}
    </Portal>
  )
}

const DialogPortal = createRefComponent<ThestralUIElement, DialogPortalProps>(
  (props, forwardedRef) => {
    const { scope, forceMount, children, ...frameProps } = props

    const context = useDialogContext(scope)
    const insets = useDialogInsets()
    const portalContext = forceMount ? { ...context, forceMount: true } : context
    const keepMounted = forceMount || context.keepChildrenMounted
    const isAdapted = useAdaptIsActive(context.adaptScope)
    const isVisible = context.open || context.hasPresentParts

    // The configured alias is a second spelling of the same YStack prop.
    const zIndex = getExpandedShorthand<'zIndex', Pick<DialogPortalProps, 'zIndex'>>(
      'zIndex',
      props
    )

    const contents = (
      <StackZIndexContext zIndex={resolveViewZIndex(zIndex)}>
        <DialogProvider scope={context.dialogScope} {...portalContext}>
          {children}
        </DialogProvider>
      </StackZIndexContext>
    )

    if (!isWeb && context.native) return contents
    const framedContents =
      !isVisible && !keepMounted && !isAdapted ? null : (
        <LayoutMeasurementController disable={!context.open}>
          <DialogPortalFrame
            ref={forwardedRef}
            // plain positioning wrapper: show() never used the top layer, so
            // a div paints and hit-tests identically without exposing a
            // second dialog. the inner Content carries role and aria-modal.
            pointerEvents={
              context.open
                ? context.modal
                  ? 'auto'
                  : isWeb
                    ? 'none'
                    : 'box-none'
                : 'none'
            }
            {...(!isAdapted && insets)}
            {...frameProps}
            className={`_no_backdrop ` + (frameProps.className || '')}
          >
            {contents}
          </DialogPortalFrame>
        </LayoutMeasurementController>
      )

    if (isWeb) {
      return (
        <Portal
          zIndex={zIndex}
          // set to 100000 which ensures dialogs are above most fixed UI (headers, navs)
          // this makes sure its above typical stacking contexts
          stackZIndex={100000}
          passThrough={isAdapted}
          accessibilityViewIsModal={context.modal && context.open}
          // hide the host while closed (covers keepChildrenMounted content, see
          // Portal.tsx); isVisible stays true through the exit animation
          hidden={!isVisible}
        >
          <PassthroughTheme passThrough={isAdapted}>{framedContents}</PassthroughTheme>
        </Portal>
      )
    }

    return isAdapted ? (
      framedContents
    ) : (
      <DialogPortalItem context={portalContext}>{framedContents}</DialogPortalItem>
    )
  }
)

const PassthroughTheme = ({
  children,
  passThrough,
}: {
  passThrough?: boolean
  children?: React.ReactNode
}) => {
  const themeName = useThemeName()

  return (
    <Theme passThrough={passThrough} name={themeName} forceClassName>
      {children}
    </Theme>
  )
}

function useDialogAnimationReporter(
  context: Pick<DialogContextValue, 'open' | 'onAnimationComplete'>
) {
  const onAnimationComplete = useEvent(context.onAnimationComplete)

  const openRef = React.useRef(context.open)
  const pendingTransitionRef = React.useRef<boolean | null>(context.open ? true : null)

  // Commit the new transition before child layout effects can report completion.
  React.useInsertionEffect(() => {
    if (openRef.current !== context.open) {
      openRef.current = context.open
      pendingTransitionRef.current = context.open
    }
  }, [context.open])

  return React.useMemo(() => {
    function reportComplete(open: boolean) {
      // A transition is pending only for the most recently committed open state.
      if (pendingTransitionRef.current !== open) return
      pendingTransitionRef.current = null
      onAnimationComplete({ open })
    }

    return {
      onEnterComplete: () => reportComplete(true),
      onExitComplete: () => reportComplete(false),
    }
  }, [onAnimationComplete])
}

function useDialogPartPresence(
  context: DialogContextValue,
  disabled: boolean,
  forceMount?: boolean
) {
  const [isFullyHidden, setIsFullyHidden] = React.useState(!context.open)
  const partPresenceId = React.useId()
  const keepMounted = forceMount || context.keepChildrenMounted
  const isPresent = context.open || !isFullyHidden

  useIsomorphicLayoutEffect(() => {
    if (context.open && isFullyHidden) {
      setIsFullyHidden(false)
    }
  }, [context.open, isFullyHidden])

  useIsomorphicLayoutEffect(() => {
    if (disabled) return

    context.setPartPresence(partPresenceId, isPresent)
    return () => {
      context.setPartPresence(partPresenceId, false)
    }
  }, [context.setPartPresence, isPresent, disabled, partPresenceId])

  const onExitComplete = React.useCallback(() => {
    setIsFullyHidden(true)
  }, [])

  return {
    keepMounted,
    onExitComplete,
    shouldRender: keepMounted || isPresent,
  }
}

/* -------------------------------------------------------------------------------------------------
 * DialogOverlay
 * -----------------------------------------------------------------------------------------------*/

const OVERLAY_NAME = 'DialogOverlay'

// Unstyled overlay frame: positioning + pointer-event bookkeeping only. The
// dim/scrim background lives in the thestralui skin
// (dialog.skin.tsx).
export const DialogOverlayFrame = styled(YStack, {
  displayName: OVERLAY_NAME,
  zIndex: 1,
  inset: 0,
  position: 'absolute',
  pointerEvents: 'auto',

  variants: {
    open: {
      true: {
        pointerEvents: 'auto',
      },
      false: {
        pointerEvents: 'none',
      },
    },
  } as const,
})

export type DialogOverlayExtraProps = ScopedProps<{
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
}>

type DialogOverlayProps = YStackProps & DialogOverlayExtraProps

const DialogOverlay = createStyledHOC(
  DialogOverlayFrame,
  function DialogOverlay(propsIn: DialogOverlayExtraProps, forwardedRef) {
    const { scope, ...props }: DialogOverlayProps = propsIn
    const context = useDialogContext(scope)
    const { forceMount = context.forceMount, ...overlayProps } = props
    const isAdapted = useAdaptIsActive(context.adaptScope)
    const presence = useDialogPartPresence(
      context,
      isAdapted || (!isWeb && !!context.native),
      forceMount
    )

    if (
      (!isWeb && context.native) ||
      (!forceMount && isAdapted) ||
      !presence.shouldRender
    ) {
      return null
    }

    // Make sure `Content` is scrollable even when it doesn't live inside `RemoveScroll`
    // ie. when `Overlay` and `Content` are siblings
    return (
      <Animate
        type="presence"
        present={Boolean(context.open)}
        keepChildrenMounted={Boolean(presence.keepMounted)}
        onExitComplete={presence.onExitComplete}
        passThrough={isAdapted}
      >
        <DialogOverlayFrame
          key={`${context.contentId}-overlay`}
          data-state={getState(context.open)}
          // Presence freezes the exiting clone with its open props. The exit
          // clause releases the full-screen overlay during that frozen frame.
          pointerEvents={context.open && context.modal ? 'auto exit:none' : 'none'}
          {...overlayProps}
          {...(!isWeb &&
            context.open &&
            context.modal &&
            context.cancelable !== false && {
              accessible: false,
              onPress: composeEventHandlers(overlayProps.onPress, () =>
                context.onOpenChange(false)
              ),
            })}
          ref={forwardedRef}
        />
      </Animate>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * DialogContent
 * -----------------------------------------------------------------------------------------------*/

const CONTENT_NAME = 'DialogContent'

// Unstyled content frame: stacking + pointer events + the opt-in elevate/bordered
// v2-compat variants (formerly inherited from ThemeableStack, off by default).
// Background, padding, and radius live in the thestralui skin. The variants stay on
// this frame (not a skin wrapper) because the frame is the animated node — a
// variant block on a wrapper around it breaks the native animation driver's
// interpolation.
export const DialogContentFrame = styled(YStack, {
  displayName: CONTENT_NAME,
  // A centered card can extend past both edges of the fixed overlay.
  // Keep its actions reachable when the document itself cannot scroll.
  maxHeight: 'web:100dvh',
  overflowY: 'web:auto',
  zIndex: 2,
  position: 'relative',
  // Ensure content receives pointer events (fixes React 19 + display:contents inheritance)
  pointerEvents: 'auto',

  variants: {
    elevate: {
      true: {
        shadowColor: 'shadow-color',
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 },
      },
    },
    bordered: {
      true: {
        borderWidth: 1,
        borderColor: 'border-color',
      },
    },
  } as const,
})

type DialogContentFrameProps = Omit<
  GetProps<typeof DialogContentFrame>,
  keyof FrameFocusCaptureProps
>

// The root owns modal isolation. Only the inner dismissal layer receives
// these flags, and Dialog does not forward a caller's branch registry.
type DialogContentExtraProps = ScopedProps<
  Omit<
    DialogContentImplExtraProps,
    'context' | 'trapFocus' | 'disableOutsidePointerEvents' | 'branches'
  >
>

type DialogContentProps = DialogContentFrameProps & DialogContentExtraProps

// Keep unsupported legacy inputs out of the native window even when an
// untyped caller passes them.
type DialogContentInput = DialogContentProps &
  Pick<DialogContentImplExtraProps, 'trapFocus' | 'disableOutsidePointerEvents'> & {
    enterStyle?: unknown
    exitStyle?: unknown
  }

// The operating system owns the outer frame and focus. Animate the content inside it.
const systemOwnedContentProps = [
  'onOpenAutoFocus',
  'trapFocus',
  'disableOutsidePointerEvents',
  'onEscapeKeyDown',
  'onPointerDownOutside',
  'onFocusOutside',
  'onInteractOutside',
  'bordered',
  'elevate',
  'enterStyle',
  'exitStyle',
] as const satisfies readonly (keyof DialogContentInput)[]

function nativeDialogName(children: React.ReactNode): string | undefined {
  for (const child of React.Children.toArray(children)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) continue
    if (child.type === DialogTitle)
      return dialogTitleText(child.props.children) || undefined
    if (child.type === Dialog) continue
    const nested = nativeDialogName(child.props.children)
    if (nested) return nested
  }
}

// Web delegates focus and Escape to FocusScope and Dismissable. Only the
// platform window has an interactive dismissal that can be reversed.
const useWindowPresentation = isWeb ? () => undefined : useNativeWindowPresentation

function useNativeWindowPresentation(
  context: DialogContextValue,
  props: DialogContentInput,
  isAdapted: boolean
) {
  useNativeCloseAutoFocus(
    context.open,
    context.triggerRef,
    isAdapted ? undefined : props.onCloseAutoFocus
  )
  useIsomorphicLayoutEffect(() => {
    if (!context.open || !props.onEscapeKeyDown) return
    escapeHandlers.set(context.contentRef, props.onEscapeKeyDown)
    return () => {
      escapeHandlers.delete(context.contentRef)
    }
  }, [context.contentRef, context.open, props.onEscapeKeyDown])
  const onTransitionProp = props.onTransition
  const [interactiveExit, setInteractiveExit] = React.useState(false)
  const onWindowTransition = React.useCallback<OnTransition>(
    (event) => {
      // A swipe can begin and reverse while the controlled dialog stays open.
      if (event.phase === 'start')
        setInteractiveExit(event.cause === 'exit' && context.open)
      else if (event.finished === false) setInteractiveExit(false)
      onTransitionProp?.(event)
    },
    [context.open, onTransitionProp]
  )
  const ignored =
    process.env.NODE_ENV !== 'production' && context.native && !isAdapted
      ? systemOwnedContentProps.filter((key) => props[key] != null).join(', ')
      : ''
  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && ignored)
      console.warn(
        `[ThestralUI] Dialog.Content ignores ${ignored} in a native presentation. Use cancelable and onOpenChange for dismissal, or set native={false} for custom focus and window shape.`
      )
  }, [ignored])

  return { interactiveExit, onWindowTransition }
}

const DialogContent = createStyledHOC(
  DialogContentFrame,
  function DialogContent(propsIn: DialogContentExtraProps, forwardedRef) {
    const { scope, ...props }: DialogContentInput = propsIn
    const context = useDialogContext(scope)
    const isAdapted = useAdaptIsActive(context.adaptScope)
    const reporter = useDialogAnimationReporter(context)
    const windowState = useWindowPresentation(context, props, isAdapted)
    useIsomorphicLayoutEffect(() => {
      if (context.open && (isAdapted || (!context.native && !props.transition)))
        reporter.onEnterComplete()
    }, [context.open, context.native, isAdapted, props.transition, reporter])
    const onTransitionProp = props.onTransition
    const onTransition = React.useCallback<OnTransition>(
      (event) => {
        if (event.phase === 'end' && event.cause === 'enter') {
          reporter.onEnterComplete()
        }
        onTransitionProp?.(event)
      },
      [reporter, onTransitionProp]
    )
    const presence = useDialogPartPresence(context, isAdapted, context.forceMount)
    if (!isWeb && windowState && context.native && !isAdapted) {
      const { interactiveExit, onWindowTransition } = windowState
      if (!presence.shouldRender) return null
      const { theme, ...frame } = props
      delete frame.onTransition
      delete frame.onCloseAutoFocus
      delete frame.forceUnmount
      for (const key of systemOwnedContentProps) delete frame[key]
      const modal = context.modal && !context.disableRemoveScroll
      const snapPoints = dialogDetent(frame.height)
      if (snapPoints) delete frame.height
      return (
        <Theme name={theme}>
          <SystemPresentation
            kind="dialog"
            {...{
              modal: context.modal,
              disableRemoveScroll: context.disableRemoveScroll,
              managesCloseFocus: !!props.onCloseAutoFocus,
              onTransition: onWindowTransition,
            }}
            snapPoints={snapPoints}
            open={!!context.open}
            onOpenChange={context.onOpenChange}
            dismissible={context.cancelable}
            dismissOnOverlayPress={context.cancelable}
            onDismiss={presence.onExitComplete}
            onAppear={reporter.onEnterComplete}
            label={
              props['aria-label'] ??
              props.accessibilityLabel ??
              nativeDialogName(frame.children)
            }
          >
            <Animate
              type="presence"
              present={context.open && !interactiveExit}
              keepChildrenMounted
            >
              <YStack
                maxWidth="100%"
                {...dialogContentInset}
                {...frame}
                ref={forwardedRef}
                id={context.contentId}
                role="dialog"
                aria-modal={modal}
                aria-labelledby={context.titlePresent ? context.titleId : undefined}
                aria-describedby={
                  context.descriptionPresent ? context.descriptionId : undefined
                }
                accessibilityViewIsModal={modal}
              />
            </Animate>
          </SystemPresentation>
        </Theme>
      )
    }
    // Adapt only publishes the body. The selected target owns its renderer.
    if (
      !isWeb &&
      !isAdapted &&
      !guardDrawnControl(
        'Dialog',
        'same-style Dialog',
        context.native ? 'native' : 'same-style'
      )
    )
      return null
    const Content = context.modal ? DialogContentModal : DialogContentNonModal
    const contents = (
      <Content
        context={context}
        {...props}
        onTransition={onTransition}
        ref={forwardedRef}
      />
    )

    if (!isAdapted && !presence.shouldRender) return null
    const body = isAdapted ? (
      contents
    ) : (
      <Animate
        type="presence"
        present={Boolean(context.open)}
        keepChildrenMounted={Boolean(presence.keepMounted)}
        onExitComplete={presence.onExitComplete}
      >
        <React.Fragment key={context.contentId}>{contents}</React.Fragment>
      </Animate>
    )
    if (!isWeb || context.disableRemoveScroll) return body

    // RemoveScroll must stay OUTSIDE the presence boundary: the exiting clone
    // freezes props, so an enabled={open} baked inside it would keep the body
    // pointer-events lock for the whole exit animation
    return (
      <RemoveScroll enabled={context.open && context.modal}>
        {React.cloneElement(
          htmlTemplates.div,
          {
            'data-remove-scroll-container': true,
            className: '_dsp_contents',
          },
          body
        )}
      </RemoveScroll>
    )
  }
)

/* -----------------------------------------------------------------------------------------------*/

type DialogContentTypeProps = DialogContentImplProps & {
  context: DialogContextValue
}

const DialogContentModal = createRefComponent<ThestralUIElement, DialogContentTypeProps>(
  ({ context: contextProp, ...props }, forwardedRef) => {
    // re-read context via hook: this component renders inside the presence
    // boundary, whose exiting clone freezes props at open=true — a hook
    // subscription still receives fresh context so open-derived behavior
    // (body pointer-events lock, focus trap) releases as soon as close starts
    const context = useDialogContext(contextProp.dialogScope)
    const composedRefs = useComposedRefs(forwardedRef, context.contentRef)

    return (
      <DialogContentImpl
        {...props}
        context={context}
        ref={composedRefs}
        // we make sure focus isn't trapped once `DialogContent` has been closed
        // (closed !== unmounted when animating out)
        trapFocus={context.open}
        disableOutsidePointerEvents
        onCloseAutoFocus={composeEventHandlers(props.onCloseAutoFocus, (event) => {
          const trigger = context.triggerRef.current
          if (!trigger) return
          event.cancel()
          if (isWeb) returnDialogFocus(trigger)
          else trigger.focus()
        })}
        onPointerDownOutside={composeEventHandlers(
          props.onPointerDownOutside,
          (event) => {
            const originalEvent = event.event
            if (!originalEvent) return
            const ctrlLeftClick =
              originalEvent.button === 0 && originalEvent.ctrlKey === true
            const isRightClick = originalEvent.button === 2 || ctrlLeftClick
            // If the event is a right-click, we shouldn't close because
            // it is effectively as if we right-clicked the `Overlay`.
            if (isRightClick) event.cancel()
          }
        )}
        // When focus is trapped, a `focusout` event may still happen.
        // We make sure we don't trigger our `onDismiss` in such case.
        onFocusOutside={composeEventHandlers(props.onFocusOutside, (event) =>
          event.cancel()
        )}
        outlineStyle="none"
      />
    )
  }
)

/* -----------------------------------------------------------------------------------------------*/

const DialogContentNonModal = createRefComponent<
  ThestralUIElement,
  DialogContentTypeProps
>((props, forwardedRef) => {
  // fresh context read for the same presence-freeze reason as DialogContentModal
  const context = useDialogContext(props.context.dialogScope)
  const hasInteractedOutsideRef = React.useRef(false)
  const focusMovedOutside = React.useRef(false)

  return (
    <DialogContentImpl
      {...props}
      context={context}
      ref={forwardedRef}
      trapFocus={false}
      disableOutsidePointerEvents={false}
      onFocus={(event) => {
        focusMovedOutside.current = false
        props.onFocus?.(event)
      }}
      onBlur={(event) => {
        const { currentTarget, relatedTarget } = event
        // A sibling now owns focus. Removing the focused node has no related target.
        if (isWeb && focusLeftDialog(currentTarget, relatedTarget))
          focusMovedOutside.current = true
        props.onBlur?.(event)
      }}
      onCloseAutoFocus={(event) => {
        props.onCloseAutoFocus?.(event)

        if (!event.isCanceled) {
          if (hasInteractedOutsideRef.current || focusMovedOutside.current) {
            event.cancel()
          } else if (context.triggerRef.current) {
            context.triggerRef.current.focus()
            event.cancel()
          }
        }

        hasInteractedOutsideRef.current = false
        focusMovedOutside.current = false
      }}
      onInteractOutside={(event) => {
        props.onInteractOutside?.(event)

        if (!event.isCanceled) hasInteractedOutsideRef.current = true

        // Prevent dismissing when clicking the trigger.
        // As the trigger is already setup to close, without doing so would
        // cause it to close and immediately open.
        //
        // We use `onInteractOutside` as some browsers also
        // focus on pointer down, creating the same issue.
        if (
          isWeb &&
          containsDialogTrigger(props.context.triggerRef.current, event.event?.target)
        )
          event.cancel()
      }}
    />
  )
})

/* -----------------------------------------------------------------------------------------------*/

type DialogContentImplExtraProps = Omit<
  DismissableProps,
  'onDismiss' | 'onPointerDownCapture' | keyof FrameFocusCaptureProps
> &
  FrameFocusCaptureProps & {
    /**
     * When `true`, focus cannot escape the `Content` via keyboard,
     * pointer, or a programmatic focus.
     * @defaultValue false
     */
    trapFocus?: FocusScopeProps['trapped']

    /**
     * Event handler called when auto-focusing on open.
     * Can be canceled.
     */
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']

    /**
     * Event handler called when auto-focusing on close.
     * Can be canceled.
     */
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus']

    context: DialogContextValue
    onTransition?: OnTransition
  }

type DialogContentImplProps = DialogContentFrameProps & DialogContentImplExtraProps

// FocusScope owns web entry. Only the native content and title need to
// share a ref for the initial accessibility focus target.
const NativeDialogTitleRef =
  /* @__PURE__ */ React.createContext<React.RefObject<ThestralUIElement | null> | null>(
    null
  )
const useContentTitle = isWeb ? () => null : useNativeContentTitle
const useTitleRef = isWeb ? () => null : useNativeTitleRef

function useNativeContentTitle(
  context: DialogContextValue,
  isAdapted: boolean,
  contentRef: React.RefObject<ThestralUIElement | null>,
  onOpenAutoFocus: DialogContentImplProps['onOpenAutoFocus']
) {
  const titleRef = React.useRef<ThestralUIElement>(null)
  useNativeFocusEnter(
    !!context.open && !context.native && !isAdapted,
    titleRef,
    contentRef,
    onOpenAutoFocus
  )
  return titleRef
}

function useNativeTitleRef(forwardedRef: React.Ref<ThestralUIElement>) {
  const titleRef = React.useContext(NativeDialogTitleRef)
  const composed = useComposedRefs(forwardedRef, titleRef)
  return titleRef ? composed : forwardedRef
}

const DialogContentImpl = createRefComponent<ThestralUIElement, DialogContentImplProps>(
  (props, forwardedRef) => {
    const {
      trapFocus,
      onOpenAutoFocus,
      onCloseAutoFocus,
      disableOutsidePointerEvents,
      onEscapeKeyDown,
      onPointerDownOutside,
      onFocusOutside,
      onInteractOutside,
      context,
      forceUnmount,
      onTransition,
      ...contentProps
    } = props

    const contentRef = React.useRef<ThestralUIElement>(null)
    const composedRefs = useComposedRefs(forwardedRef, contentRef)
    const adaptContext = useAdaptContext(context.adaptScope)
    const isAdapted = adaptContext.active
    const titleRef = useContentTitle(context, isAdapted, contentRef, onOpenAutoFocus)

    if (isAdapted) {
      if (
        !context.open &&
        !context.keepChildrenMounted &&
        adaptContext.targetFullyHidden
      ) {
        return null
      }

      return (
        <DialogPortalItem context={context}>{contentProps.children}</DialogPortalItem>
      )
    }

    const contents = (
      <DialogContentFrame
        ref={composedRefs}
        id={context.contentId}
        role="dialog"
        aria-modal={context.modal}
        {...(!isWeb && {
          accessibilityViewIsModal: contentProps['aria-modal'] ?? context.modal,
        })}
        aria-describedby={context.descriptionPresent ? context.descriptionId : undefined}
        aria-labelledby={context.titlePresent ? context.titleId : undefined}
        data-state={getState(context.open)}
        // allow clicking through content during exit animation
        pointerEvents={context.open ? 'auto' : 'none'}
        onTransition={onTransition}
        {...contentProps}
      />
    )

    if (!isWeb) {
      return (
        <NativeDialogTitleRef.Provider value={titleRef}>
          <Dismissable
            forceUnmount={!context.open || forceUnmount}
            onEscapeKeyDown={onEscapeKeyDown}
            onDismiss={() => {
              if (context.cancelable !== false) context.onOpenChange(false)
            }}
          >
            {dialogViewport(contents, !!context.open)}
          </Dismissable>
        </NativeDialogTitleRef.Provider>
      )
    }

    return (
      <>
        <Dismissable
          disableOutsidePointerEvents={context.open && disableOutsidePointerEvents}
          forceUnmount={forceUnmount || !context.open}
          onEscapeKeyDown={onEscapeKeyDown}
          onPointerDownOutside={onPointerDownOutside}
          onFocusOutside={onFocusOutside}
          onInteractOutside={onInteractOutside}
          onDismiss={() => {
            if (context.cancelable !== false) context.onOpenChange(false)
          }}
        >
          <FocusScope
            loop
            enabled={context.open}
            trapped={trapFocus}
            onMountAutoFocus={onOpenAutoFocus}
            forceUnmount={forceUnmount || !context.open}
            onUnmountAutoFocus={onCloseAutoFocus}
          >
            {contents}
          </FocusScope>
        </Dismissable>

        {process.env.NODE_ENV === 'development' && (
          <>
            <TitleWarning titleId={context.titleId} contentRef={contentRef as any} />
            <DescriptionWarning
              contentRef={contentRef as any}
              descriptionId={context.descriptionId}
            />
          </>
        )}
      </>
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * DialogTitle
 * -----------------------------------------------------------------------------------------------*/

const DialogTitleFrame = styled(H2, {
  displayName: 'DialogTitle',
})

type DialogTitleExtraProps = ScopedProps<{}>
type DialogTitleProps = DialogTitleExtraProps & GetProps<typeof DialogTitleFrame>

function useDialogLabel(setPresent: (present: boolean) => void) {
  // Register before paint so Content can reference the mounted label.
  useIsomorphicLayoutEffect(() => {
    setPresent(true)
    return () => setPresent(false)
  }, [setPresent])
}

const DialogTitle = createStyledHOC(
  DialogTitleFrame,
  function DialogTitle(props: DialogTitleExtraProps, forwardedRef) {
    const { scope, ...titleProps } = props
    const context = useDialogContext(scope)
    useDialogLabel(context.setTitlePresent)
    const titleRef = useTitleRef(forwardedRef)
    if (!isWeb && context.native && !forwardedRef) {
      const label = dialogSystemTitle(titleProps, context.titleId)
      if (label) return label
    }
    return (
      <DialogTitleFrame
        id={context.titleId}
        {...(!isWeb && context.native && dialogTitleStyle())}
        {...titleProps}
        ref={isWeb ? forwardedRef : titleRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * DialogDescription
 * -----------------------------------------------------------------------------------------------*/

const DialogDescriptionFrame = styled(Paragraph, {
  displayName: 'DialogDescription',
})

type DialogDescriptionExtraProps = ScopedProps<{}>
type DialogDescriptionProps = DialogDescriptionExtraProps &
  GetProps<typeof DialogDescriptionFrame>

const DialogDescription = createStyledHOC(
  DialogDescriptionFrame,
  function DialogDescription(props: DialogDescriptionExtraProps, forwardedRef) {
    const { scope, ...descriptionProps } = props
    const context = useDialogContext(scope)
    useDialogLabel(context.setDescriptionPresent)
    return (
      <DialogDescriptionFrame
        id={context.descriptionId}
        {...descriptionProps}
        ref={forwardedRef}
      />
    )
  }
)

/* -------------------------------------------------------------------------------------------------
 * DialogClose
 * -----------------------------------------------------------------------------------------------*/

const CLOSE_NAME = 'DialogClose'

const DialogCloseFrame = styled(View, {
  displayName: CLOSE_NAME,
  render: 'button',
})

export type DialogCloseExtraProps = ScopedProps<{
  displayWhenAdapted?: boolean
}>

type DialogCloseProps = GetProps<typeof DialogCloseFrame> & DialogCloseExtraProps

const DialogClose = createStyledHOC(
  DialogCloseFrame,
  (propsIn: DialogCloseExtraProps, forwardedRef) => {
    const props: DialogCloseProps = propsIn
    const { scope, displayWhenAdapted, ...closeProps } = props
    const context = useDialogContext(scope)
    const isAdapted = useAdaptIsActive(context.adaptScope)
    const isInsideButton = React.useContext(ButtonNestingContext)
    const messages = useComponentMessages(dialogMessages)

    if (isAdapted && !displayWhenAdapted) {
      return null
    }

    const fallback =
      !closeProps.accessibilityLabel &&
      !closeProps['aria-label'] &&
      !closeProps.accessibilityLabelledBy &&
      !closeProps['aria-labelledby']
        ? getPressLabelProps(closeProps.children, messages['dialog.close'])
        : undefined
    const close = (
      <DialogCloseFrame
        {...fallback}
        render={isInsideButton ? 'span' : 'button'}
        {...(isWeb && !isInsideButton && !props.asChild && { type: 'button' })}
        {...closeProps}
        ref={forwardedRef}
        onPress={composeEventHandlers(props.onPress as any, () => {
          context.onOpenChange(false)
        })}
      />
    )
    const PressLabel = hooks.textStyle?.PressLabel
    return PressLabel && fallback?.['aria-label'] ? (
      <PressLabel>{close}</PressLabel>
    ) : (
      close
    )
  }
)

/* -----------------------------------------------------------------------------------------------*/

function getState(open: boolean) {
  return open ? 'open' : 'closed'
}

const TITLE_WARNING_NAME = 'DialogTitleWarning'

const [DialogWarningProvider, useWarningContext] = /* @__PURE__ */ createContext(
  TITLE_WARNING_NAME,
  {
    contentName: CONTENT_NAME,
    titleName: 'DialogTitle',
    docsSlug: 'dialog',
  }
)

type TitleWarningProps = {
  titleId?: string
  contentRef: React.RefObject<ThestralUIElement>
}

const TitleWarning: React.FC<TitleWarningProps> = ({ titleId, contentRef }) => {
  const titleWarningContext = useWarningContext(TITLE_WARNING_NAME)

  const MESSAGE = `\`${titleWarningContext.contentName}\` wants a \`${titleWarningContext.titleName}\` to be accessible. If you want to hide the \`${titleWarningContext.titleName}\`, wrap it with <VisuallyHidden />.`

  React.useEffect(() => {
    if (!isWeb) return
    if (titleId && !hasDialogTitle(contentRef.current, titleId)) console.warn(MESSAGE)
  }, [MESSAGE, contentRef, titleId])

  return null
}

const DESCRIPTION_WARNING_NAME = 'DialogDescriptionWarning'

type DescriptionWarningProps = {
  contentRef: React.RefObject<ThestralUIElement>
  descriptionId?: string
}

const DescriptionWarning: React.FC<DescriptionWarningProps> = ({
  contentRef,
  descriptionId,
}) => {
  const descriptionWarningContext = useWarningContext(DESCRIPTION_WARNING_NAME)
  const MESSAGE = `Warning: Missing \`Description\` or \`aria-describedby={undefined}\` for {${descriptionWarningContext.contentName}}.`

  React.useEffect(() => {
    if (!isWeb) return
    if (descriptionId && !descriptionPresent(contentRef.current, descriptionId))
      console.warn(MESSAGE)
  }, [MESSAGE, contentRef, descriptionId])

  return null
}

/* -------------------------------------------------------------------------------------------------
 * Dialog
 * -----------------------------------------------------------------------------------------------*/

function countDialogLabels(count: number, present: boolean) {
  return Math.max(0, count + (present ? 1 : -1))
}

const Dialog = withStaticProperties(
  function Dialog(props: DialogProps) {
    const {
      scope = '',
      children,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      modal = true,
      native,
      cancelable = true,
      keepChildrenMounted,
      disableRemoveScroll = false,
      onAnimationComplete,
    } = props

    const baseId = React.useId()
    const dialogId = `Dialog-${scope}-${baseId}`
    const contentId = `${dialogId}-content`
    const titleId = `${dialogId}-title`
    const descriptionId = `${dialogId}-description`

    const triggerRef = React.useRef<ThestralUIElement>(null)
    const contentRef = React.useRef<ThestralUIElement>(null)
    const presentPartIdsRef = React.useRef(new Set<string>())
    const [presentPartCount, setPresentPartCount] = React.useState(0)
    // mounted Title/Description counts so Content only references parts that exist
    const [titleCount, setTitlePresent] = React.useReducer(countDialogLabels, 0)
    const [descriptionCount, setDescriptionPresent] = React.useReducer(
      countDialogLabels,
      0
    )

    const [open, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen,
      onChange: onOpenChange,
    })

    // The enclosing portal stays live until every registered part has exited.
    // Content and Overlay may have different durations or finish out of order.
    const animations = useDialogAnimationReporter({ open, onAnimationComplete })
    useIsomorphicLayoutEffect(() => {
      if (!open && !presentPartCount) animations.onExitComplete()
    }, [open, presentPartCount, animations])

    const systemModal = !isWeb && !!shouldRenderNativePlatform(native)
    usePortalBack(!!open && modal && !systemModal, contentRef, setOpen, cancelable)
    const requestTriggerFocus = useNativeFocusReturn(
      !!open || presentPartCount > 0,
      triggerRef
    )

    const onOpenToggle = React.useCallback(() => {
      if (!open) requestTriggerFocus()
      setOpen((prevOpen) => !prevOpen)
    }, [open, requestTriggerFocus, setOpen])

    const adaptScope = `DialogAdapt${scope}`

    const setPartPresence = React.useCallback((id: string, present: boolean) => {
      const presentPartIds = presentPartIdsRef.current
      if (present) presentPartIds.add(id)
      else presentPartIds.delete(id)
      setPresentPartCount(presentPartIds.size)
    }, [])

    const context = {
      dialogScope: scope,
      native: systemModal,
      cancelable,
      adaptScope,
      triggerRef,
      contentRef,
      contentId,
      titleId,
      descriptionId,
      titlePresent: titleCount > 0,
      descriptionPresent: descriptionCount > 0,
      setTitlePresent,
      setDescriptionPresent,
      open,
      onOpenChange: setOpen,
      onOpenToggle,
      modal,
      keepChildrenMounted,
      disableRemoveScroll,
      hasPresentParts: presentPartCount > 0,
      setPartPresence,
      onAnimationComplete,
    } satisfies DialogContextValue

    return (
      <AdaptParent
        scope={adaptScope}
        adaptChildren={children}
        open={open}
        onOpenChange={(next) => {
          if (next || cancelable) setOpen(next)
        }}
        state={{
          ...context,
          overlay: {
            panel: DialogContent,
            children,
            labelledBy: context.titlePresent ? titleId : undefined,
            describedBy: context.descriptionPresent ? descriptionId : undefined,
          },
        }}
      >
        <DialogProvider scope={scope} {...context}>
          {children}
        </DialogProvider>
      </AdaptParent>
    )
  },
  {
    Trigger: DialogTrigger,
    Portal: DialogPortal,
    Overlay: DialogOverlay,
    Content: DialogContent,
    Title: DialogTitle,
    Description: DialogDescription,
    Close: DialogClose,
    FocusScope: FocusScopeController,
    Adapt,
  }
)

export {
  //
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  //
  DialogWarningProvider,
}
export type {
  DialogCloseProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogOverlayProps,
  DialogPortalProps,
  DialogProps,
  DialogTitleProps,
  DialogTriggerProps,
}
