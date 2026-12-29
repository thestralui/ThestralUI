import { createFrontendViews } from '../../../runtime/ports/frontend'
import {
  contextAnchor,
  contextPointer,
  restoreContextTrigger,
} from '../../../runtime/ports/context-menu'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { htmlTemplates } from '../../../styling/html/htmlHosts'
import { createRefComponent } from '../../../runtime/refs'
import type * as BaseMenuTypes from './create-menu'
import { createBaseMenu } from './create-menu'
import { needsPortalRepropagation } from '../../../behaviors/layering/portal/constants'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { createStyledHOC } from '../../../styling/createStyledHOC'
import { composeEventHandlers } from '../../../styling/composeEventHandlers'
import { composeRefs } from '../../../runtime/refs/compose-refs'
import { createStyledContext } from '../../../styling/createStyledContext'
import { isWeb } from '../../../runtime/environment'
import { Slot } from '../../../styling/Slot'
import { type ThestralUIElement } from '../../../styling/types/types'
import { View, type ViewProps } from '../../../styling/View'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import React, { useId } from 'react'

type Direction = 'ltr' | 'rtl'
type Point = { x: number; y: number; locationX?: number; locationY?: number }

export const CONTEXTMENU_CONTEXT = 'ContextMenuContext'

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

type ScopedProps<P> = P & { scope?: string }

type BaseMenu = ReturnType<typeof createBaseMenu>['Menu']

type ContextMenuOpenChangeEvent = {
  preventDefault(): void
  defaultPrevented: boolean
}

type ContextMenuContextValue = {
  triggerId: string
  setTriggerId: React.Dispatch<React.SetStateAction<string | undefined>>
  triggerRef: React.RefObject<ThestralUIElement | null>
  contentId: string
  open: boolean
  onOpenChange(open: boolean, event?: ContextMenuOpenChangeEvent): void
  modal: boolean
}

interface ContextMenuProps extends BaseMenuTypes.MenuProps {
  children?: React.ReactNode
  defaultOpen?: boolean
  onOpenChange?(open: boolean, event?: ContextMenuOpenChangeEvent): void
  dir?: Direction
  modal?: boolean
}

interface ContextMenuTriggerProps extends ViewProps {
  action?: 'press' | 'longPress'
  disabled?: boolean
}

type ContextMenuPortalProps = React.ComponentPropsWithoutRef<BaseMenu['Portal']>

interface ContextMenuContentProps extends Omit<
  React.ComponentPropsWithoutRef<BaseMenu['Content']>,
  'onEntryFocus' | 'side' | 'sideOffset' | 'align'
> {}

type ContextMenuGroupProps = React.ComponentPropsWithoutRef<BaseMenu['Group']>
type ContextMenuItemProps = React.ComponentPropsWithoutRef<BaseMenu['Item']>
type ContextMenuItemImageProps = React.ComponentPropsWithoutRef<BaseMenu['ItemImage']>
type ContextMenuItemIconProps = React.ComponentPropsWithoutRef<BaseMenu['ItemIcon']>
type ContextMenuCheckboxItemProps = React.ComponentPropsWithoutRef<
  BaseMenu['CheckboxItem']
>
type ContextMenuRadioGroupElement = React.ComponentRef<BaseMenu['RadioGroup']>
type ContextMenuRadioGroupProps = React.ComponentPropsWithoutRef<BaseMenu['RadioGroup']>
type ContextMenuRadioItemProps = React.ComponentPropsWithoutRef<BaseMenu['RadioItem']>
type ContextMenuItemIndicatorProps = React.ComponentPropsWithoutRef<
  BaseMenu['ItemIndicator']
>
type ContextMenuSeparatorProps = React.ComponentPropsWithoutRef<BaseMenu['Separator']>
type ContextMenuArrowProps = React.ComponentPropsWithoutRef<BaseMenu['Arrow']>

interface ContextMenuSubProps extends BaseMenuTypes.MenuSubProps {
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?(open: boolean): void
}

type ContextMenuSubTriggerProps = React.ComponentPropsWithoutRef<BaseMenu['SubTrigger']>
type ContextMenuSubContentProps = React.ComponentPropsWithoutRef<BaseMenu['SubContent']>

/* -----------------------------------------------------------------------------------------------*/

export function createNonNativeContextMenu() {
  const { Menu } = createBaseMenu()

  /* -------------------------------------------------------------------------------------------------
   * ContextMenu
   * -----------------------------------------------------------------------------------------------*/

  const CONTEXT_MENU_NAME = 'ContextMenu'

  const { Provider: ContextMenuProvider, useStyledContext: useContextMenuContext } =
    createStyledContext<ContextMenuContextValue>()

  const ContextMenuComp = (props: ScopedProps<ContextMenuProps>) => {
    const {
      scope,
      children,
      onOpenChange,
      onOpenWillChange,
      open: openProp,
      defaultOpen,
      dir,
      modal = true,
      ...rest
    }: typeof props & { onOpenWillChange?: (open: boolean) => void } = props
    // onOpenChange carries an event a caller can cancel, so it is called from
    // handleOpenChange instead of through useControllableState's onChange
    const [open, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen ?? false,
    })
    const triggerRef = React.useRef<ThestralUIElement>(null)
    const defaultTriggerId = useId()
    const [triggerId, setTriggerId] = React.useState<string>()

    const handleOpenChange = React.useCallback(
      (open: boolean, event?: ContextMenuOpenChangeEvent) => {
        onOpenWillChange?.(open)
        onOpenChange?.(open, event)
        if (event?.defaultPrevented) return
        setOpen(open)
      },
      [onOpenWillChange, onOpenChange, setOpen]
    )

    return (
      <ContextMenuProvider
        scope={scope}
        triggerId={triggerId ?? defaultTriggerId}
        setTriggerId={setTriggerId}
        triggerRef={triggerRef}
        contentId={useId()}
        open={open}
        onOpenChange={handleOpenChange}
        modal={modal}
      >
        <Menu
          scope={scope || CONTEXTMENU_CONTEXT}
          dir={dir}
          open={open}
          onOpenChange={handleOpenChange}
          modal={modal}
          {...rest}
        >
          {children}
        </Menu>
      </ContextMenuProvider>
    )
  }

  ContextMenuComp.displayName = CONTEXT_MENU_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuTrigger - The only real difference from Menu: uses onContextMenu instead of onClick
   * -----------------------------------------------------------------------------------------------*/

  const TRIGGER_NAME = 'ContextMenuTrigger'

  const ContextMenuTrigger = createStyledHOC(
    View,
    (props: ScopedProps<ContextMenuTriggerProps>, forwardedRef) => {
      const {
        scope,
        style,
        className,
        disabled = false,
        asChild,
        children,
        ...triggerProps
      } = props
      delete triggerProps.action
      const context = useContextMenuContext(scope)
      // A slotted child can own the ID that reaches the actual host.
      const childId =
        asChild && React.isValidElement<ViewProps>(children)
          ? children.props.id
          : undefined
      const triggerId = childId ?? props.id
      const { setTriggerId } = context
      React.useLayoutEffect(() => {
        if (triggerId == null) return
        setTriggerId(triggerId)
        return () =>
          setTriggerId((current) => (current === triggerId ? undefined : current))
      }, [triggerId, setTriggerId])
      const messages = useMessages()
      const pointRef = React.useRef<Point | null>(null)
      React.useLayoutEffect(() => {
        if (!context.open) pointRef.current = null
      }, [context.open])
      const measureAnchor = React.useCallback(
        (done: (x: number, y: number, width: number, height: number) => void) => {
          const point = pointRef.current
          const trigger = context.triggerRef.current
          if (point) {
            // A rotation moves the trigger. Keep the original position within it.
            const { locationX, locationY } = point
            if (locationX != null && locationY != null && trigger?.measureInWindow) {
              return trigger.measureInWindow((x, y) =>
                done(x + locationX, y + locationY, 0, 0)
              )
            }
            return done(point.x, point.y, 0, 0)
          }
          // A controlled or default-open menu has no long-press coordinates.
          // Measure on demand so ancestor scrolling cannot stale the anchor.
          if (trigger?.measureInWindow) return trigger.measureInWindow(done)
          done(0, 0, 0, 0)
        },
        [context.triggerRef]
      )
      // A second long press can move an open menu. Invalidate the reference
      // for that point while the host continues to measure live coordinates.
      const anchorX = pointRef.current?.x
      const anchorY = pointRef.current?.y
      const createReference = () => ({
        current: {
          get contextElement() {
            return isWeb
              ? ((context.triggerRef.current as React.ComponentRef<'span'> | null) ??
                  undefined)
              : undefined
          },
          getBoundingClientRect: () => {
            if (isWeb) return contextAnchor(context.triggerRef.current, pointRef.current)
            return { width: 0, height: 0, top: 0, left: 0, ...pointRef.current }
          },
          ...(!isWeb && {
            nativeTrigger: context.triggerRef,
            measure: measureAnchor,
            measureInWindow: measureAnchor,
          }),
        },
      })
      const anchor = React.useRef<{
        x?: number
        y?: number
        measure: typeof measureAnchor
        reference: ReturnType<typeof createReference>
      } | null>(null)
      if (
        !anchor.current ||
        anchor.current.measure !== measureAnchor ||
        anchor.current.x !== anchorX ||
        anchor.current.y !== anchorY
      ) {
        anchor.current = {
          x: anchorX,
          y: anchorY,
          measure: measureAnchor,
          reference: createReference(),
        }
      }
      const virtualRef = anchor.current.reference
      const longPressTimerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(
        undefined
      )
      const pressOrigin = React.useRef<Point | null>(null)
      const consumeClick = React.useRef(false)
      const clearLongPress = React.useCallback(
        () => clearTimeout(longPressTimerRef.current),
        []
      )
      const createOpenChangeEvent = (): ContextMenuOpenChangeEvent => {
        let defaultPrevented = false
        return {
          get defaultPrevented() {
            return defaultPrevented
          },
          preventDefault() {
            defaultPrevented = true
          },
        }
      }

      const handleOpen = (event: React.MouseEvent | React.PointerEvent) => {
        if (isWeb && contextPointer(event)) {
          pointRef.current = { x: event.clientX, y: event.clientY }
        } else {
          const touch = event.nativeEvent as MouseEvent &
            Pick<Point, 'locationX' | 'locationY'>
          const point = {
            x: touch.pageX,
            y: touch.pageY,
            locationX: touch.locationX,
            locationY: touch.locationY,
          }
          // Native locationX/Y are relative to the deepest touched child.
          // Capture the offset in the trigger's coordinate system before it moves.
          if (!isWeb && event.target && event.target !== event.currentTarget) {
            context.triggerRef.current?.measure?.((_x, _y, width, height, left, top) => {
              if (
                width > 0 &&
                height > 0 &&
                Number.isFinite(left) &&
                Number.isFinite(top)
              ) {
                point.locationX = point.x - left
                point.locationY = point.y - top
              }
            })
          }
          pointRef.current = point
        }
        const openChangeEvent = createOpenChangeEvent()
        context.onOpenChange(true, openChangeEvent)
        return openChangeEvent
      }

      React.useEffect(() => clearLongPress, [clearLongPress])
      React.useEffect(
        () => void (disabled && clearLongPress()),
        [disabled, clearLongPress]
      )

      const Comp = asChild ? Slot : View

      return (
        <Menu.Anchor asChild scope={scope || CONTEXTMENU_CONTEXT} virtualRef={virtualRef}>
          <Comp
            {...(!isWeb || !asChild
              ? { render: isWeb ? htmlTemplates.span : htmlTemplates.span.type }
              : {})}
            {...(isWeb && !asChild && { tabIndex: disabled ? -1 : 0 })}
            className={`is_${TRIGGER_NAME} ${className || ''}`.trim()}
            id={context.triggerId}
            data-state={context.open ? 'open' : 'closed'}
            data-disabled={disabled ? '' : undefined}
            {...(!isWeb && React.Children.count(children) > 1 && { accessible: false })}
            {...triggerProps}
            ref={composeRefs(forwardedRef, context.triggerRef)}
            style={
              isWeb
                ? {
                    WebkitTouchCallout: 'none',
                    WebkitUserSelect: 'none',
                    userSelect: 'none',
                    ...(style as object),
                  }
                : style
            }
            {...(isWeb && {
              // A generic span cannot report expanded state. Leave custom hosts in charge of their role.
              ...(!asChild &&
                !props.render &&
                !props.role &&
                !('accessibilityRole' in props) && { role: 'group' as const }),
              'aria-haspopup': 'menu',
              'aria-expanded': context.open,
              'aria-disabled': disabled || props['aria-disabled'],
              onKeyDown: composeEventHandlers(
                props.onKeyDown,
                (event: React.KeyboardEvent) => {
                  if (
                    disabled ||
                    !(
                      event.key === 'ContextMenu' ||
                      (event.shiftKey && event.key === 'F10')
                    )
                  )
                    return
                  const open = createOpenChangeEvent()
                  context.onOpenChange(true, open)
                  if (!open.defaultPrevented) {
                    event.preventDefault()
                    event.stopPropagation()
                  }
                }
              ),
              onClickCapture: (
                event: Parameters<NonNullable<ViewProps['onClickCapture']>>[0]
              ) => {
                props.onClickCapture?.(event)
                if (
                  consumeClick.current &&
                  (event as unknown as React.MouseEvent).detail > 0
                ) {
                  consumeClick.current = false
                  event.preventDefault()
                  event.stopPropagation()
                }
              },
              onContextMenu: disabled
                ? props.onContextMenu
                : composeEventHandlers(props.onContextMenu, (event: any) => {
                    clearLongPress()
                    const openChangeEvent = handleOpen(event)
                    if (!openChangeEvent.defaultPrevented) {
                      event.stopPropagation()
                      event.preventDefault()
                    }
                  }),
              onPointerDown: disabled
                ? props.onPointerDown
                : composeEventHandlers(props.onPointerDown, (event: any) => {
                    consumeClick.current = false
                    if (event.pointerType === 'mouse') return
                    clearLongPress()
                    pressOrigin.current = { x: event.clientX, y: event.clientY }
                    longPressTimerRef.current = setTimeout(() => {
                      consumeClick.current = !handleOpen(event).defaultPrevented
                    }, 700)
                  }),
              onPointerMove: disabled
                ? props.onPointerMove
                : composeEventHandlers(props.onPointerMove, (event: any) => {
                    if (event.pointerType === 'mouse') return
                    const origin = pressOrigin.current
                    if (
                      origin &&
                      Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 10
                    )
                      clearLongPress()
                  }),
              onPointerCancel: disabled
                ? props.onPointerCancel
                : composeEventHandlers(props.onPointerCancel, (event: any) => {
                    if (event.pointerType === 'mouse') return
                    clearLongPress()
                  }),
              onPointerUp: disabled
                ? props.onPointerUp
                : composeEventHandlers(props.onPointerUp, (event: any) => {
                    if (event.pointerType === 'mouse') return
                    clearLongPress()
                  }),
            })}
            {...(!isWeb &&
              !disabled && {
                accessibilityActions: [
                  ...(props.accessibilityActions ?? []),
                  { name: 'longpress', label: messages['menu.label'] },
                ],
                onAccessibilityAction: (event) => {
                  props.onAccessibilityAction?.(event)
                  if (
                    event.nativeEvent.actionName !== 'longpress' ||
                    event.defaultPrevented
                  )
                    return
                  pointRef.current = null
                  context.onOpenChange(true, createOpenChangeEvent())
                },
              })}
            {...(!isWeb && {
              accessibilityState: {
                ...props.accessibilityState,
                disabled: disabled || props.accessibilityState?.disabled,
                expanded: context.open,
              },
              onLongPress: disabled
                ? props.onLongPress
                : composeEventHandlers(props.onLongPress, (event: any) => {
                    clearLongPress()
                    const openChangeEvent = handleOpen(event)
                    if (!openChangeEvent.defaultPrevented) {
                      event.preventDefault()
                    }
                  }),
            })}
          >
            {children}
          </Comp>
        </Menu.Anchor>
      )
    }
  )

  ContextMenuTrigger.displayName = TRIGGER_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuPortal
   * -----------------------------------------------------------------------------------------------*/

  const PORTAL_NAME = 'ContextMenuPortal'

  const ContextMenuPortal = (props: ScopedProps<ContextMenuPortalProps>) => {
    const { scope, children, ...portalProps } = props
    const context = useContextMenuContext(scope)
    const content = needsPortalRepropagation() ? (
      <ContextMenuProvider scope={scope} {...context}>
        {children}
      </ContextMenuProvider>
    ) : (
      children
    )
    return (
      <Menu.Portal scope={scope || CONTEXTMENU_CONTEXT} {...portalProps}>
        {content}
      </Menu.Portal>
    )
  }

  ContextMenuPortal.displayName = PORTAL_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuContent
   * -----------------------------------------------------------------------------------------------*/

  const CONTENT_NAME = 'ContextMenuContent'

  const ContextMenuContent = createStyledHOC(
    Menu.Content,
    (props: ScopedProps<ContextMenuContentProps>, forwardedRef) => {
      const { scope, ...contentProps } = props
      const context = useContextMenuContext(scope)
      const hasInteractedOutsideRef = React.useRef(false)

      return (
        <Menu.Content
          id={context.contentId}
          aria-labelledby={
            contentProps['aria-label'] != null ||
            contentProps.accessibilityLabel != null ||
            contentProps.accessibilityLabelledBy != null
              ? undefined
              : context.triggerId
          }
          scope={scope || CONTEXTMENU_CONTEXT}
          {...contentProps}
          ref={forwardedRef}
          onCloseAutoFocus={composeEventHandlers(props.onCloseAutoFocus, (event) => {
            if (!hasInteractedOutsideRef.current) {
              if (!isWeb) context.triggerRef.current?.focus()
              else {
                const trigger = context.triggerRef.current
                createFrontendViews('host').requestFrame(() =>
                  restoreContextTrigger(trigger)
                )
              }
            }
            hasInteractedOutsideRef.current = false
            event.cancel()
          })}
          onInteractOutside={composeEventHandlers(props.onInteractOutside, (event) => {
            if (event.interaction !== 'pointer' || !event.event) return
            const originalEvent = event.event
            const ctrlLeftClick =
              originalEvent.button === 0 && originalEvent.ctrlKey === true
            const isRightClick = originalEvent.button === 2 || ctrlLeftClick
            if (!context.modal || isRightClick) hasInteractedOutsideRef.current = true
          })}
        />
      )
    }
  )

  ContextMenuContent.displayName = CONTENT_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuItem
   * -----------------------------------------------------------------------------------------------*/

  const ITEM_NAME = 'ContextMenuItem'

  const ContextMenuItem = createRefComponent<
    ThestralUIElement,
    ScopedProps<ContextMenuItemProps>
  >((props, forwardedRef) => {
    const { scope, className, ...itemProps } = props
    return (
      <Menu.Item
        className={`is_${ITEM_NAME} ${className || ''}`.trim()}
        scope={scope || CONTEXTMENU_CONTEXT}
        {...itemProps}
        ref={forwardedRef}
      />
    )
  })

  ContextMenuItem.displayName = ITEM_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuCheckboxItem
   * -----------------------------------------------------------------------------------------------*/

  const CHECKBOX_ITEM_NAME = 'ContextMenuCheckboxItem'

  const ContextMenuCheckboxItem = createRefComponent<
    ThestralUIElement,
    ScopedProps<ContextMenuCheckboxItemProps>
  >((props, forwardedRef) => {
    const { scope, className, ...checkboxItemProps } = props
    return (
      <Menu.CheckboxItem
        className={`is_${CHECKBOX_ITEM_NAME} ${className || ''}`.trim()}
        scope={scope || CONTEXTMENU_CONTEXT}
        {...checkboxItemProps}
        ref={forwardedRef}
      />
    )
  })

  ContextMenuCheckboxItem.displayName = CHECKBOX_ITEM_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuRadioGroup
   * -----------------------------------------------------------------------------------------------*/

  const RADIO_GROUP_NAME = 'ContextMenuRadioGroup'

  const ContextMenuRadioGroup = createRefComponent<
    ContextMenuRadioGroupElement,
    ScopedProps<ContextMenuRadioGroupProps>
  >((props, forwardedRef) => {
    const { scope, ...radioGroupProps } = props
    return (
      <Menu.RadioGroup
        scope={scope || CONTEXTMENU_CONTEXT}
        {...radioGroupProps}
        ref={forwardedRef}
      />
    )
  })

  ContextMenuRadioGroup.displayName = RADIO_GROUP_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuRadioItem
   * -----------------------------------------------------------------------------------------------*/

  const RADIO_ITEM_NAME = 'ContextMenuRadioItem'

  const ContextMenuRadioItem = createRefComponent<
    ThestralUIElement,
    ScopedProps<ContextMenuRadioItemProps>
  >((props, forwardedRef) => {
    const { scope, className, ...radioItemProps } = props
    return (
      <Menu.RadioItem
        className={`is_${RADIO_ITEM_NAME} ${className || ''}`.trim()}
        scope={scope || CONTEXTMENU_CONTEXT}
        {...radioItemProps}
        ref={forwardedRef}
      />
    )
  })

  ContextMenuRadioItem.displayName = RADIO_ITEM_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuItemIndicator
   * -----------------------------------------------------------------------------------------------*/

  const INDICATOR_NAME = 'ContextMenuItemIndicator'

  const ContextMenuItemIndicator = createStyledHOC(
    Menu.ItemIndicator,
    (props: ScopedProps<ContextMenuItemIndicatorProps>, forwardedRef) => {
      const { scope, className, ...itemIndicatorProps } = props
      return (
        <Menu.ItemIndicator
          className={`is_${INDICATOR_NAME} ${className || ''}`.trim()}
          scope={scope || CONTEXTMENU_CONTEXT}
          {...itemIndicatorProps}
          ref={forwardedRef}
        />
      )
    }
  )

  ContextMenuItemIndicator.displayName = INDICATOR_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuSub
   * -----------------------------------------------------------------------------------------------*/

  const SUB_NAME = 'ContextMenuSub'

  const ContextMenuSub = (props: ScopedProps<ContextMenuSubProps>) => {
    const { scope, children, onOpenChange, open: openProp, defaultOpen, ...rest } = props
    const [open, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen!,
      onChange: onOpenChange,
    })

    return (
      <Menu.Sub
        scope={scope || CONTEXTMENU_CONTEXT}
        open={open}
        onOpenChange={setOpen}
        {...rest}
      >
        {children}
      </Menu.Sub>
    )
  }

  ContextMenuSub.displayName = SUB_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuSubTrigger
   * -----------------------------------------------------------------------------------------------*/

  const SUB_TRIGGER_NAME = 'ContextMenuSubTrigger'

  const ContextMenuSubTrigger = createStyledHOC(
    View,
    (props: ScopedProps<ContextMenuSubTriggerProps>, forwardedRef) => {
      const { scope, className, ...subTriggerProps } = props
      return (
        <Menu.SubTrigger
          className={`is_${SUB_TRIGGER_NAME} ${className || ''}`.trim()}
          scope={scope || CONTEXTMENU_CONTEXT}
          {...subTriggerProps}
          ref={forwardedRef}
        />
      )
    }
  )

  ContextMenuSubTrigger.displayName = SUB_TRIGGER_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuSubContent
   * -----------------------------------------------------------------------------------------------*/

  const SUB_CONTENT_NAME = 'ContextMenuSubContent'

  const ContextMenuSubContent = createStyledHOC(
    Menu.SubContent,
    (props: ScopedProps<ContextMenuSubContentProps>, forwardedRef) => {
      const { scope, ...subContentProps } = props
      return (
        <Menu.SubContent
          scope={scope || CONTEXTMENU_CONTEXT}
          {...subContentProps}
          ref={forwardedRef}
          style={
            isWeb
              ? {
                  ...(props.style as object),
                  ...({
                    '--thestralui-context-menu-content-transform-origin':
                      'var(--thestralui-popper-transform-origin)',
                    '--thestralui-context-menu-content-available-width':
                      'var(--thestralui-popper-available-width)',
                    '--thestralui-context-menu-content-available-height':
                      'var(--thestralui-popper-available-height)',
                    '--thestralui-context-menu-trigger-width':
                      'var(--thestralui-popper-anchor-width)',
                    '--thestralui-context-menu-trigger-height':
                      'var(--thestralui-popper-anchor-height)',
                  } as React.CSSProperties),
                }
              : null
          }
        />
      )
    }
  )

  ContextMenuSubContent.displayName = SUB_CONTENT_NAME

  /* -------------------------------------------------------------------------------------------------
   * ContextMenuArrow
   * -----------------------------------------------------------------------------------------------*/

  const ARROW_NAME = 'ContextMenuArrow'

  const ContextMenuArrow = createRefComponent<
    ThestralUIElement,
    ScopedProps<ContextMenuArrowProps>
  >((props, forwardedRef) => {
    const { scope, className, ...arrowProps } = props
    return (
      <Menu.Arrow
        className={`is_${ARROW_NAME} ${className || ''}`.trim()}
        scope={scope || CONTEXTMENU_CONTEXT}
        {...arrowProps}
        ref={forwardedRef}
      />
    )
  })

  ContextMenuArrow.displayName = ARROW_NAME

  /* -------------------------------------------------------------------------------------------------
   * Pass-through components (same as Menu)
   * -----------------------------------------------------------------------------------------------*/

  const ContextMenuGroup = Menu.Group
  const ContextMenuLabel = Menu.Label
  const ContextMenuSeparator = Menu.Separator
  const ContextMenuItemTitle = Menu.ItemTitle
  const ContextMenuItemSubTitle = Menu.ItemSubtitle
  const ContextMenuItemImage = Menu.ItemImage
  const ContextMenuItemIcon = Menu.ItemIcon
  const ContextMenuPreview = () => null // No-op on web

  /* -----------------------------------------------------------------------------------------------*/

  return withStaticProperties(ContextMenuComp, {
    Root: ContextMenuComp,
    Trigger: ContextMenuTrigger,
    Portal: ContextMenuPortal,
    Content: ContextMenuContent,
    Group: ContextMenuGroup,
    Label: ContextMenuLabel,
    Item: ContextMenuItem,
    CheckboxItem: ContextMenuCheckboxItem,
    RadioGroup: ContextMenuRadioGroup,
    RadioItem: ContextMenuRadioItem,
    ItemIndicator: ContextMenuItemIndicator,
    Separator: ContextMenuSeparator,
    Arrow: ContextMenuArrow,
    Sub: ContextMenuSub,
    SubTrigger: ContextMenuSubTrigger,
    SubContent: ContextMenuSubContent,
    ItemTitle: ContextMenuItemTitle,
    ItemSubtitle: ContextMenuItemSubTitle,
    ItemIcon: ContextMenuItemIcon,
    ItemImage: ContextMenuItemImage,
    Preview: ContextMenuPreview,
  })
}

export type {
  ContextMenuArrowProps,
  ContextMenuCheckboxItemProps,
  ContextMenuOpenChangeEvent,
  ContextMenuContentProps,
  ContextMenuGroupProps,
  ContextMenuItemIconProps,
  ContextMenuItemImageProps,
  ContextMenuItemIndicatorProps,
  ContextMenuItemProps,
  ContextMenuPortalProps,
  ContextMenuProps,
  ContextMenuRadioGroupProps,
  ContextMenuRadioItemProps,
  ContextMenuSeparatorProps,
  ContextMenuSubContentProps,
  ContextMenuSubProps,
  ContextMenuSubTriggerProps,
  ContextMenuTriggerProps,
}
