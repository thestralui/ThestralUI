import { createStyledHOC, isThestralUIElement } from '@thestralui/core'
import type * as BaseMenuTypes from '@thestralui/create-menu'
import {
  type MenuArrowProps as BaseMenuArrowProps,
  type MenuCheckboxItemProps as BaseMenuCheckboxItemProps,
  type MenuContentProps as BaseMenuContentProps,
  type MenuGroupProps as BaseMenuGroupProps,
  type MenuItemIndicatorProps as BaseMenuItemIndicatorProps,
  type MenuItemProps as BaseMenuItemProps,
  type MenuLabelProps as BaseMenuLabelProps,
  type MenuPortalProps as BaseMenuPortalProps,
  type MenuRadioGroupProps as BaseMenuRadioGroupProps,
  type MenuRadioItemProps as BaseMenuRadioItemProps,
  type MenuSeparatorProps as BaseMenuSeparatorProps,
  type MenuSubContentProps as BaseMenuSubContentProps,
  type MenuSubTriggerProps as BaseMenuSubTriggerProps,
  createBaseMenu,
} from '@thestralui/create-menu'
import { usePopperContextSlow } from '@thestralui/popper'
import { needsPortalRepropagation } from '@thestralui/portal'
import { ScrollView, type ScrollViewProps } from '@thestralui/scroll-view'
import { useControllableState } from '@thestralui/use-controllable-state'
import {
  composeEventHandlers,
  composeRefs,
  createStyledContext,
  isWeb,
  styled,
  type ThestralUIElement,
  useComposedRefs,
  useEvent,
  useIsTouchDevice,
  View,
  type ViewProps,
  withStaticProperties,
} from '@thestralui/web'
import * as React from 'react'
import { useId } from 'react'
import { useMenuBarDirection } from './useMenuBarDirection'

type Direction = 'ltr' | 'rtl'

export const DROPDOWN_MENU_CONTEXT = 'MenuContext'

/* -------------------------------------------------------------------------------------------------
 * Menu
 * -----------------------------------------------------------------------------------------------*/

type ScopedProps<P> = P & { scope?: string }

type MenuTriggerStateSetter = React.Dispatch<React.SetStateAction<boolean>>

type TriggerGroupEntry = {
  id: string
  ref: React.RefObject<ThestralUIElement | null>
  openRef: React.RefObject<boolean>
  disabled: boolean
  activate(): void
  focusContent(): void
  onOpenChange(open: boolean): void
}

type TriggerGroupContextValue = {
  dir: Direction
  tabStopId: string | null
  register(entry: TriggerGroupEntry): () => void
  activate(entry: TriggerGroupEntry): boolean
  isOpen(): boolean
  isActive(openRef: React.RefObject<boolean>): boolean
  contains(target: EventTarget | null): boolean
  move(id: string, key: string, open: boolean): void
  onFocus(id: string): void
}

type MenuTriggerGroupProps = ViewProps & { dir?: Direction }

const TriggerGroupContext = React.createContext<TriggerGroupContextValue | null>(null)

const MenuBarFrame = View.resolve((_, { largeText }) => ({
  flexWrap: largeText ? 'wrap' : 'nowrap',
  ...(!isWeb && { minWidth: 0, maxWidth: '100%', flexShrink: 1 }),
}))

const MenuTriggerGroup = createStyledHOC(
  View,
  ({ children, dir: dirProp, ...props }: MenuTriggerGroupProps, forwardedRef) => {
    const { dir, frameProps } = useMenuBarDirection(dirProp, forwardedRef)
    const entries = React.useRef(new Map<string, TriggerGroupEntry>())
    const active = React.useRef<TriggerGroupEntry | null>(null)
    const [handoff, setHandoff] = React.useState<TriggerGroupEntry | null>(null)
    const [tabStopId, setTabStopId] = React.useState<string | null>(null)
    const register = useEvent((entry: TriggerGroupEntry) => {
      entries.current.set(entry.id, entry)
      if (!entry.disabled) setTabStopId((id) => id ?? entry.id)
      return () => {
        entries.current.delete(entry.id)
        if (active.current === entry) active.current = null
        setTabStopId((id) =>
          id === entry.id
            ? ([...entries.current.values()].find((item) => !item.disabled)?.id ?? null)
            : id
        )
      }
    })
    const activate = useEvent((entry: TriggerGroupEntry) => {
      const previous = active.current
      const owner = previous?.openRef.current
        ? previous
        : [...entries.current.values()].find((item) => item.openRef.current)
      if (owner && owner.openRef !== entry.openRef) {
        // Wait for the requested close to commit. A controlled owner can
        // reject it, in which case its panel keeps exclusive ownership.
        setHandoff(entry)
        owner.onOpenChange(false)
        return false
      }
      active.current = entry
      setTabStopId(entry.id)
      entry.activate()
      return true
    })
    React.useLayoutEffect(() => {
      if (!handoff) return
      setHandoff(null)
      if (handoff.disabled || !entries.current.has(handoff.id)) return
      for (const item of entries.current.values()) {
        if (item.openRef.current) return
      }
      if (activate(handoff)) handoff.onOpenChange(true)
    }, [activate, handoff])
    const isOpen = useEvent(() => Boolean(active.current?.openRef.current))
    const isActive = useEvent(
      (openRef: React.RefObject<boolean>) => active.current?.openRef === openRef
    )
    const contains = useEvent((target: EventTarget | null) =>
      [...entries.current.values()].some((entry) =>
        (entry.ref.current as HTMLElement | null)?.contains(target as Node)
      )
    )
    const move = useEvent((id: string, key: string, open: boolean) => {
      const ordered = [...entries.current.values()]
        .filter((entry) => !entry.disabled)
        .sort((a, b) => {
          const first = a.ref.current as HTMLElement | null
          const second = b.ref.current as HTMLElement | null
          return first && second && first.compareDocumentPosition(second) & 2 ? 1 : -1
        })
      const index = ordered.findIndex((entry) => entry.id === id)
      if (index === -1) return
      const step = (key === 'ArrowRight') === (dir === 'ltr') ? 1 : -1
      const next = ordered[(index + step + ordered.length) % ordered.length]
      next.ref.current?.focus?.()
      if (open) {
        if (activate(next)) next.onOpenChange(true)
        requestAnimationFrame(() => {
          if (active.current === next && next.openRef.current) next.focusContent()
        })
      }
    })
    const value = React.useMemo(
      () => ({
        dir,
        tabStopId,
        register,
        activate,
        isOpen,
        isActive,
        contains,
        move,
        onFocus: setTabStopId,
      }),
      [dir, tabStopId, register, activate, isOpen, isActive, contains, move]
    )
    return (
      <TriggerGroupContext.Provider value={value}>
        <MenuBarFrame flexDirection="row" role="menubar" {...props} {...frameProps}>
          {isWeb
            ? children
            : React.Children.map(children, (child) => {
                if (
                  !React.isValidElement<ViewProps>(child) ||
                  !isThestralUIElement(child)
                )
                  return child
                return React.cloneElement(child, {
                  flexShrink: child.props.flexShrink ?? 1,
                  minWidth: child.props.minWidth ?? 0,
                  maxWidth: child.props.maxWidth ?? '100%',
                })
              })}
        </MenuBarFrame>
      </TriggerGroupContext.Provider>
    )
  }
)
MenuTriggerGroup.displayName = 'MenuTriggerGroup'

type MenuFocusTarget = {
  trigger: React.RefObject<ThestralUIElement | null>
  group: TriggerGroupContextValue | null
}

type MenuContextValue = {
  triggerId?: string
  setTriggerId(id: string | undefined): void
  setContentId(id: string | undefined): void
  triggerRef: React.RefObject<ThestralUIElement | null>
  restoreFocusRef: React.RefObject<MenuFocusTarget | null>
  contentRef: React.RefObject<ThestralUIElement | null>
  contentId: string
  openRef: React.RefObject<boolean>
  onOpenChange(open: boolean): void
  onOpenToggle(): void
  modal: boolean
  setActiveTrigger(id: string | null): void
  registerTrigger(
    id: string,
    setOpen: MenuTriggerStateSetter,
    group: TriggerGroupContextValue | null
  ): () => void
  activeTriggerIdRef: React.RefObject<string | null>
  activeGroupRef: React.RefObject<TriggerGroupContextValue | null>
}

function useMenuTriggerSetup(open: boolean, onOpenChange: (open: boolean) => void) {
  const triggers = React.useRef(
    new Map<
      string,
      { setOpen: MenuTriggerStateSetter; group: TriggerGroupContextValue | null }
    >()
  )
  const activeTriggerIdRef = React.useRef<string | null>(null)
  const activeGroupRef = React.useRef<TriggerGroupContextValue | null>(null)
  const [activeGroup, setActiveGroup] = React.useState<TriggerGroupContextValue | null>(
    null
  )

  const setActiveTrigger = useEvent((id: string | null) => {
    const prevId = activeTriggerIdRef.current
    if (prevId === id) return
    if (prevId) {
      triggers.current.get(prevId)?.setOpen(false)
    }
    activeTriggerIdRef.current = id
    const next = id ? triggers.current.get(id) : undefined
    activeGroupRef.current = next?.group ?? null
    setActiveGroup(activeGroupRef.current)
    if (open) next?.setOpen(true)
  })

  // A StrictMode replay or a group change can immediately re-register the
  // trigger. Only close if it is still missing and owns this open menu.
  const releaseTrigger = useEvent((id: string) => {
    if (activeTriggerIdRef.current !== id || triggers.current.has(id)) return
    setActiveTrigger(null)
    if (open) onOpenChange(false)
  })
  React.useEffect(
    () => () => {
      activeTriggerIdRef.current = null
    },
    []
  )

  const registerTrigger = useEvent(
    (
      id: string,
      setOpenState: MenuTriggerStateSetter,
      group: TriggerGroupContextValue | null
    ) => {
      triggers.current.set(id, { setOpen: setOpenState, group })
      if (open && activeTriggerIdRef.current === null) setActiveTrigger(id)
      setOpenState(activeTriggerIdRef.current === id && open)
      return () => {
        triggers.current.delete(id)
        if (activeTriggerIdRef.current === id) queueMicrotask(() => releaseTrigger(id))
      }
    }
  )

  React.useEffect(() => {
    if (!open) {
      setActiveTrigger(null)
      return
    }
    const activeId = activeTriggerIdRef.current
    if (activeId) {
      triggers.current.get(activeId)?.setOpen(true)
    } else {
      setActiveTrigger(triggers.current.keys().next().value ?? null)
    }
  }, [open, setActiveTrigger])

  return {
    setActiveTrigger,
    registerTrigger,
    activeTriggerIdRef,
    activeGroupRef,
    activeGroup,
  }
}

interface MenuProps extends BaseMenuTypes.MenuProps {
  children?: React.ReactNode
  dir?: Direction
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?(open: boolean): void
  modal?: boolean
}

/* -------------------------------------------------------------------------------------------------
 * MenuTrigger
 * -----------------------------------------------------------------------------------------------*/

interface MenuTriggerProps extends ViewProps {
  action?: 'press' | 'longPress'
  /** @deprecated misspelled, use `onKeyDown` (this alias is honored when `onKeyDown` is absent) */
  onKeydown?(event: React.KeyboardEvent): void
}

/* -------------------------------------------------------------------------------------------------
 * MenuPortal
 * -----------------------------------------------------------------------------------------------*/

type MenuPortalProps = BaseMenuPortalProps

/* -------------------------------------------------------------------------------------------------
 * MenuContent
 * -----------------------------------------------------------------------------------------------*/

interface MenuContentProps extends Omit<BaseMenuContentProps, 'onEntryFocus'> {}

/* -------------------------------------------------------------------------------------------------
 * MenuGroup
 * -----------------------------------------------------------------------------------------------*/

type MenuGroupProps = BaseMenuGroupProps

/* -------------------------------------------------------------------------------------------------
 * MenuLabel
 * -----------------------------------------------------------------------------------------------*/

type MenuLabelProps = BaseMenuLabelProps

/* -------------------------------------------------------------------------------------------------
 * MenuItem
 * -----------------------------------------------------------------------------------------------*/

type MenuItemProps = BaseMenuItemProps

type MenuCheckboxItemProps = BaseMenuCheckboxItemProps

type MenuRadioGroupElement = ThestralUIElement
type MenuRadioGroupProps = BaseMenuRadioGroupProps
type MenuRadioItemProps = BaseMenuRadioItemProps
type MenuItemIndicatorProps = BaseMenuItemIndicatorProps

/* -------------------------------------------------------------------------------------------------
 * MenuSeparator
 * -----------------------------------------------------------------------------------------------*/

type MenuSeparatorProps = BaseMenuSeparatorProps

/* -------------------------------------------------------------------------------------------------
 * MenuArrow
 * -----------------------------------------------------------------------------------------------*/

type MenuArrowProps = BaseMenuArrowProps

/* -------------------------------------------------------------------------------------------------
 * MenuSub
 * -----------------------------------------------------------------------------------------------*/

type MenuSubProps = BaseMenuTypes.MenuSubProps & {
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?(open: boolean): void
}

/* -------------------------------------------------------------------------------------------------
 * MenuSubTrigger
 * -----------------------------------------------------------------------------------------------*/

type MenuSubTriggerProps = BaseMenuSubTriggerProps

/* -------------------------------------------------------------------------------------------------
 * MenuSubContent
 * -----------------------------------------------------------------------------------------------*/

type MenuSubContentProps = BaseMenuSubContentProps

/* -------------------------------------------------------------------------------------------------
 * MenuScrollView
 * -----------------------------------------------------------------------------------------------*/

type MenuScrollViewProps = ScrollViewProps

/* -----------------------------------------------------------------------------------------------*/

const menuContentVariables = {
  '--thestralui-menu-content-transform-origin':
    'var(--thestralui-popper-transform-origin)',
  '--thestralui-menu-content-available-width': 'var(--thestralui-popper-available-width)',
  '--thestralui-menu-content-available-height':
    'var(--thestralui-popper-available-height)',
  '--thestralui-menu-trigger-width': 'var(--thestralui-popper-anchor-width)',
  '--thestralui-menu-trigger-height': 'var(--thestralui-popper-anchor-height)',
} as React.CSSProperties

export function createNonNativeMenu() {
  const { Menu } = createBaseMenu()

  /* -------------------------------------------------------------------------------------------------
   * Menu
   * -----------------------------------------------------------------------------------------------*/

  const DROPDOWN_MENU_NAME = 'Menu'

  const { Provider: MenuProvider, useStyledContext: useMenuContext } =
    createStyledContext<MenuContextValue>()

  // A controlled menu may be launched by a regular button. Keep that
  // opener as the positioning reference while this presentation is open.
  const MenuOpener = ({ scope }: { scope: string }) => {
    const { refs } = usePopperContextSlow(scope)
    React.useLayoutEffect(() => {
      const opener = document.activeElement
      if (!opener || opener === document.body || refs.reference.current) return
      const isCurrentOpener = () => refs.reference.current === opener
      refs.setReference(opener)
      return () => {
        if (isCurrentOpener()) refs.setReference(null)
      }
    }, [refs])
    return null
  }

  const MenuComp = (props: ScopedProps<MenuProps>) => {
    const {
      scope,
      children,
      dir,
      open: openProp,
      defaultOpen,
      onOpenWillChange,
      onOpenChange,
      modal = true,
      ...rest
    }: typeof props & { onOpenWillChange?: (open: boolean) => void } = props
    const outerGroup = React.useContext(TriggerGroupContext)
    const triggerRef = React.useRef<ThestralUIElement>(null)
    const restoreFocusRef = React.useRef<MenuFocusTarget | null>(null)
    const [open = false, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen!,
      onChange: (next) => {
        onOpenWillChange?.(next)
        onOpenChange?.(next)
      },
    })
    const openRef = React.useRef(open)
    openRef.current = open
    const { activeGroup, ...triggers } = useMenuTriggerSetup(open, setOpen)
    const contentRef = React.useRef<ThestralUIElement>(null)

    const defaultTriggerId = useId()
    const defaultContentId = useId()
    const [triggerId, setTriggerId] = React.useState<string>()
    const [contentId, setContentId] = React.useState<string>()

    // Cover the gap while asynchronous content has no dismissable layer.
    React.useEffect(() => {
      if (!isWeb || !open) return
      const trigger = () =>
        (restoreFocusRef.current?.trigger.current ?? triggerRef.current) as Element | null
      const doc = trigger()?.ownerDocument ?? document
      function dismiss(event: KeyboardEvent | PointerEvent) {
        if (contentRef.current || event.defaultPrevented) return
        if ('key' in event) {
          if (event.key !== 'Escape') return
        } else if (
          trigger()?.contains(event.target as Node) ||
          triggers.activeGroupRef.current?.contains(event.target)
        ) {
          return
        }
        setOpen(false)
      }
      doc.addEventListener('keydown', dismiss)
      doc.addEventListener('pointerdown', dismiss)
      return () => {
        doc.removeEventListener('keydown', dismiss)
        doc.removeEventListener('pointerdown', dismiss)
      }
    }, [open, setOpen, triggers.activeGroupRef])
    const effectiveModal = outerGroup || activeGroup ? props.modal === true : modal

    return (
      <MenuProvider
        scope={scope}
        triggerId={isWeb ? triggerId : defaultTriggerId}
        setTriggerId={setTriggerId}
        setContentId={setContentId}
        triggerRef={triggerRef}
        restoreFocusRef={restoreFocusRef}
        contentRef={contentRef}
        contentId={contentId ?? defaultContentId}
        openRef={openRef}
        onOpenChange={setOpen}
        onOpenToggle={React.useCallback(
          () => setOpen((prevOpen) => !prevOpen),
          [setOpen]
        )}
        modal={effectiveModal}
        {...triggers}
      >
        <Menu
          scope={scope || DROPDOWN_MENU_CONTEXT}
          open={open}
          onOpenChange={setOpen}
          dir={dir ?? outerGroup?.dir}
          modal={effectiveModal}
          {...rest}
        >
          {isWeb && open && <MenuOpener scope={scope || DROPDOWN_MENU_CONTEXT} />}
          {children}
        </Menu>
      </MenuProvider>
    )
  }

  MenuComp.displayName = DROPDOWN_MENU_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuTrigger
   * -----------------------------------------------------------------------------------------------*/

  const TRIGGER_NAME = 'MenuTrigger'

  const MenuTriggerFrame = Menu.Anchor

  const MenuTrigger = createStyledHOC(
    View,
    (props: ScopedProps<MenuTriggerProps>, forwardedRef) => {
      const {
        scope,
        asChild,
        children,
        disabled = false,
        onKeydown,
        onKeyDown = onKeydown,
        ...triggerProps
      } = props
      delete triggerProps.action
      const context = useMenuContext(scope)
      const group = React.useContext(TriggerGroupContext)
      const popperCtx = usePopperContextSlow(scope || DROPDOWN_MENU_CONTEXT)
      const isTouchDevice = useIsTouchDevice()
      const triggerElRef = React.useRef<ThestralUIElement>(null)

      // multi-trigger: per-trigger open state
      const triggerId = React.useId()
      // The slotted id names this control, so it must also be the slot
      // owner's id when the menu did not declare a different one.
      const hostId =
        props.id ??
        (asChild && React.isValidElement<{ id?: string }>(children)
          ? children.props.id
          : undefined) ??
        triggerId
      const [triggerOpen, setTriggerOpen] = React.useState(false)

      const { setTriggerId } = context
      React.useLayoutEffect(() => {
        if (!isWeb || !triggerOpen) return
        // Read the resolved host, including an id supplied by a slotted child.
        setTriggerId((triggerElRef.current as HTMLElement | null)?.id)
        return () => setTriggerId(undefined)
      }, [triggerOpen, setTriggerId, props.id, children])

      // extract stable refs so re-registration doesn't happen when context object changes
      const { registerTrigger } = context
      const registerWithMenu = useEvent(() =>
        registerTrigger(triggerId, setTriggerOpen, group)
      )
      React.useEffect(
        () => registerWithMenu(),
        [registerWithMenu, registerTrigger, triggerId, group?.register]
      )

      // Keep the return target available until the closing focus scope unmounts.
      const activateSelf = useEvent(() => {
        context.setActiveTrigger(triggerId)
        const el = triggerElRef.current
        if (el) {
          context.restoreFocusRef.current = { trigger: triggerElRef, group }
          if (isWeb && el instanceof Element) {
            popperCtx.refs?.setReference(el)
            requestAnimationFrame(() => popperCtx.update?.())
          }
        }
      })
      const focusContent = useEvent(() => {
        const panel = context.contentRef.current as HTMLElement | null
        panel
          ?.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')
          ?.focus()
      })
      const entry = React.useRef<TriggerGroupEntry>(null!)
      if (!entry.current) {
        entry.current = {
          id: triggerId,
          ref: triggerElRef,
          openRef: context.openRef,
          disabled,
          activate: activateSelf,
          focusContent,
          onOpenChange: context.onOpenChange,
        }
      }
      entry.current.disabled = disabled
      entry.current.onOpenChange = context.onOpenChange
      const registerGroup = group?.register
      const disabledOnWeb = isWeb && disabled
      React.useEffect(
        () => registerGroup?.(entry.current),
        [registerGroup, disabledOnWeb]
      )
      const openSelf = () => {
        if (group) return group.activate(entry.current)
        activateSelf()
        return true
      }

      const toggleSelf = () => {
        if (!context.openRef.current && !openSelf()) return
        context.onOpenToggle()
      }

      const shouldRejectHover = () =>
        disabled ||
        (context.openRef.current &&
          context.activeTriggerIdRef.current !== triggerId &&
          !group?.isActive(context.openRef))

      // Use onClick for touch devices to avoid race condition with Dismissable
      // Use onPointerDown for mouse for faster feedback
      const pressEvent = isWeb ? (isTouchDevice ? 'onClick' : 'onPointerDown') : 'onPress'

      return (
        <MenuTriggerFrame
          asChild
          className={`is_${TRIGGER_NAME}`}
          scope={scope || DROPDOWN_MENU_CONTEXT}
        >
          <View
            asChild={asChild}
            {...(group && { minWidth: 0, maxWidth: '100%', flexShrink: 1 })}
            role={group ? 'menuitem' : 'button'}
            tabIndex={
              group
                ? (!isWeb || !disabled) && group.tabStopId === triggerId
                  ? 0
                  : -1
                : isWeb
                  ? disabled
                    ? -1
                    : 0
                  : undefined
            }
            id={isWeb ? hostId : context.triggerId}
            aria-haspopup="menu"
            aria-expanded={triggerOpen}
            aria-controls={triggerOpen ? context.contentId : undefined}
            data-state={triggerOpen ? 'open' : 'closed'}
            data-disabled={disabled ? '' : undefined}
            aria-disabled={disabled || undefined}
            ref={composeRefs(
              forwardedRef,
              group ? undefined : context.triggerRef,
              triggerElRef
            )}
            // caller props come first: the composed handlers below already call
            // the caller's own handler, so spreading them after would let a
            // caller's onPointerDown/onClick/onPress or onKeyDown replace the
            // one that opens the menu. the press prop stays read off `props`
            // because which of the three opens the menu is decided at runtime.
            {...triggerProps}
            onFocus={composeEventHandlers(props.onFocus, () => {
              if (!disabled) group?.onFocus(triggerId)
            })}
            onPointerEnter={(event) => {
              // popper checks this child handler before changing its reference.
              if (shouldRejectHover()) {
                event.preventDefault()
                return
              }
              props.onPointerEnter?.(event)
            }}
            onMouseEnter={(event) => {
              // reject before caller handlers can change the shared descriptor.
              if (shouldRejectHover()) {
                event.preventDefault()
                return
              }
              composeEventHandlers(props.onMouseEnter, () => {
                if (group?.isOpen() && !triggerOpen) {
                  triggerElRef.current?.focus?.()
                  if (openSelf()) context.onOpenChange(true)
                }
              })?.(event)
            }}
            {...{
              [pressEvent]: composeEventHandlers(
                //@ts-ignore
                props[pressEvent],
                (event) => {
                  // Leave context clicks and modified presses to the host.
                  if (!disabled) {
                    if (
                      isWeb &&
                      ((event.button != null && event.button !== 0) ||
                        event.ctrlKey ||
                        (process.env.THESTRALUI_TARGET === 'web' &&
                          (event.altKey || event.metaKey || event.shiftKey)))
                    )
                      return
                    toggleSelf()
                    // prevent trigger focusing when opening
                    // this allows the content to be given focus without competition
                    if (!context.openRef.current) event.preventDefault()
                  }
                }
              ),
            }}
            {...(isWeb &&
              !isTouchDevice && {
                // Screen readers and element.click() activate without pointerdown.
                onClick: composeEventHandlers(props.onClick, (event) => {
                  if (
                    !disabled &&
                    event.detail === 0 &&
                    event.button === 0 &&
                    !event.ctrlKey &&
                    (process.env.THESTRALUI_TARGET !== 'web' ||
                      !(event.altKey || event.metaKey || event.shiftKey))
                  )
                    toggleSelf()
                }),
              })}
            {...(isWeb && {
              onKeyDown: composeEventHandlers(onKeyDown, (event) => {
                if (disabled || event.nativeEvent.isComposing) return
                if (group && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
                  group.move(triggerId, event.key, group.isOpen())
                  event.preventDefault()
                  return
                }
                if (['Enter', ' '].includes(event.key)) {
                  toggleSelf()
                }
                if (event.key === 'ArrowDown') {
                  if (openSelf()) context.onOpenChange(true)
                }
                // prevent keydown from scrolling window / first focused item to execute
                // that keydown (inadvertently closing the menu)
                if (['Enter', ' ', 'ArrowDown'].includes(event.key))
                  event.preventDefault()
              }),
            })}
          >
            {children}
          </View>
        </MenuTriggerFrame>
      )
    }
  )

  MenuTrigger.displayName = TRIGGER_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuPortal
   * -----------------------------------------------------------------------------------------------*/

  const PORTAL_NAME = 'MenuPortal'

  const MenuPortal = (props: ScopedProps<MenuPortalProps>) => {
    const { scope, children, ...portalProps } = props

    const context = useMenuContext(scope)

    const content = needsPortalRepropagation() ? (
      <MenuProvider scope={scope} {...context}>
        {children}
      </MenuProvider>
    ) : (
      children
    )
    return (
      <Menu.Portal scope={scope || DROPDOWN_MENU_CONTEXT} {...portalProps}>
        {content}
      </Menu.Portal>
    )
  }

  MenuPortal.displayName = PORTAL_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuContent
   * -----------------------------------------------------------------------------------------------*/

  const CONTENT_NAME = 'MenuContent'

  const MenuContent = createStyledHOC(
    Menu.Content,
    (props: ScopedProps<MenuContentProps>, forwardedRef) => {
      const { scope, ...contentProps } = props
      const context = useMenuContext(scope)
      const hasInteractedOutsideRef = React.useRef(false)
      const { setContentId } = context
      React.useLayoutEffect(() => {
        if (!isWeb || !props.id) return
        setContentId(props.id)
        return () => setContentId(undefined)
      }, [setContentId, props.id])

      return (
        <Menu.Content
          id={context.contentId}
          aria-labelledby={
            isWeb && (props['aria-label'] || props.accessibilityLabel)
              ? undefined
              : context.triggerId
          }
          scope={scope || DROPDOWN_MENU_CONTEXT}
          {...contentProps}
          ref={useComposedRefs(forwardedRef, context.contentRef)}
          onKeyDown={composeEventHandlers(props.onKeyDown, (event) => {
            const group = context.activeGroupRef.current
            if (!group || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
            // submenu handlers own their open/close keys, including portal bubbling
            const target = event.target as HTMLElement
            if (target.closest('[data-thestralui-menu-content]') !== event.currentTarget)
              return
            if (
              target.closest('[aria-haspopup="menu"]') &&
              event.key === (group.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
            )
              return
            const id = context.activeTriggerIdRef.current
            if (id) {
              group.move(id, event.key, true)
              event.preventDefault()
            }
          })}
          {...(isWeb && {
            onEscapeKeyDown: composeEventHandlers(props.onEscapeKeyDown, () => {
              hasInteractedOutsideRef.current = false
            }),
          })}
          onCloseAutoFocus={composeEventHandlers(props.onCloseAutoFocus, (event) => {
            if (!hasInteractedOutsideRef.current) {
              const target = context.restoreFocusRef.current
              // Triggerless menus use the focus scope's saved return target.
              if (isWeb && !target?.trigger.current && !context.triggerRef.current) return
              // A sibling may take ownership before this frame, even after it has closed.
              const restore = () => {
                if (
                  (context.openRef.current && context.contentRef.current) ||
                  target !== context.restoreFocusRef.current ||
                  (target?.group && !target.group.isActive(context.openRef))
                )
                  return
                const trigger = (target?.trigger ?? context.triggerRef)
                  .current as HTMLElement | null
                if (!trigger?.isConnected) return
                const doc = trigger.ownerDocument
                // A dialog opened by the command may isolate the trigger before
                // this frame. Give it the full focus lifetime, then return only
                // if nothing else has claimed focus when isolation is released.
                const isolated = trigger.closest('[inert]')
                if (isolated && !isolated.contains(doc.activeElement)) {
                  const Observer = doc.defaultView?.MutationObserver
                  if (!Observer) return
                  const observer = new Observer(() => {
                    if (isolated.hasAttribute('inert')) return
                    observer.disconnect()
                    requestAnimationFrame(restore)
                  })
                  observer.observe(isolated, {
                    attributes: true,
                    attributeFilter: ['inert'],
                  })
                  return
                }
                if (!doc.activeElement || doc.activeElement === doc.body) trigger.focus()
              }
              requestAnimationFrame(restore)
            }
            hasInteractedOutsideRef.current = false
            // Always prevent auto focus because we either focus manually or want user agent focus
            event.cancel()
          })}
          onInteractOutside={composeEventHandlers(props.onInteractOutside, (event) => {
            if (context.activeGroupRef.current?.contains(event.event?.target ?? null)) {
              event.cancel()
              return
            }
            if (event.interaction !== 'pointer' || !event.event) return
            const originalEvent = event.event
            const ctrlLeftClick =
              originalEvent.button === 0 && originalEvent.ctrlKey === true
            const isRightClick = originalEvent.button === 2 || ctrlLeftClick
            if (!context.modal || isRightClick) {
              hasInteractedOutsideRef.current = true
              if (isWeb) {
                // A controlled menu can reject this close. Do not carry the
                // rejection into an unrelated keyboard dismissal.
                requestAnimationFrame(() => {
                  if (context.openRef.current) hasInteractedOutsideRef.current = false
                })
              }
            }
          })}
          style={isWeb ? [props.style, menuContentVariables] : props.style}
        >
          <TriggerGroupContext.Provider value={null}>
            {contentProps.children}
          </TriggerGroupContext.Provider>
        </Menu.Content>
      )
    }
  )

  MenuContent.displayName = CONTENT_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuSub
   * -----------------------------------------------------------------------------------------------*/

  const DROPDOWN_MENU_SUB_NAME = 'MenuSub'

  const MenuSub = (props: ScopedProps<MenuSubProps>) => {
    const { scope, children, open: openProp, onOpenChange, defaultOpen, ...rest } = props
    const [open = false, setOpen] = useControllableState({
      prop: openProp,
      defaultProp: defaultOpen!,
      onChange: onOpenChange,
    })

    return (
      <Menu.Sub
        scope={scope || DROPDOWN_MENU_CONTEXT}
        open={open}
        onOpenChange={setOpen}
        {...rest}
      >
        {children}
      </Menu.Sub>
    )
  }

  MenuSub.displayName = DROPDOWN_MENU_SUB_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuSubContent
   * -----------------------------------------------------------------------------------------------*/

  const SUB_CONTENT_NAME = 'MenuSubContent'

  const MenuSubContent = createStyledHOC(
    Menu.SubContent,
    (props: ScopedProps<MenuSubContentProps>, forwardedRef) => {
      const { scope, ...subContentProps } = props

      return (
        <Menu.SubContent
          scope={scope || DROPDOWN_MENU_CONTEXT}
          {...subContentProps}
          ref={forwardedRef}
          style={isWeb ? [props.style, menuContentVariables] : props.style}
        />
      )
    }
  )

  MenuSubContent.displayName = SUB_CONTENT_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuScrollView
   * -----------------------------------------------------------------------------------------------*/

  const MenuScrollView = styled(ScrollView, {
    ...(isWeb && { 'data-thestralui-menu-scroll': '' }),
    flexShrink: 1,
    alignSelf: 'stretch',
    maxHeight: 'web:var(--thestralui-menu-content-available-height)',
    showsHorizontalScrollIndicator: false,
    showsVerticalScrollIndicator: false,
  })

  /* -----------------------------------------------------------------------------------------------*/

  return withStaticProperties(MenuComp, {
    Root: MenuComp,
    Trigger: MenuTrigger,
    TriggerGroup: MenuTriggerGroup,
    Portal: MenuPortal,
    Content: MenuContent,
    Group: Menu.Group,
    Label: Menu.Label,
    Item: Menu.Item,
    CheckboxItem: Menu.CheckboxItem,
    RadioGroup: Menu.RadioGroup,
    RadioItem: Menu.RadioItem,
    ItemIndicator: Menu.ItemIndicator,
    Separator: Menu.Separator,
    Arrow: Menu.Arrow,
    Sub: MenuSub,
    SubTrigger: Menu.SubTrigger,
    SubContent: MenuSubContent,
    ItemTitle: Menu.ItemTitle,
    ItemSubtitle: Menu.ItemSubtitle,
    ItemImage: Menu.ItemImage,
    ItemIcon: Menu.ItemIcon,
    ScrollView: MenuScrollView,
  })
}

export type {
  MenuArrowProps,
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuGroupProps,
  MenuItemIndicatorProps,
  MenuItemProps,
  MenuLabelProps,
  MenuPortalProps,
  MenuProps,
  MenuRadioGroupProps,
  MenuRadioItemProps,
  MenuScrollViewProps,
  MenuSubContentProps,
  MenuSubProps,
  MenuSubTriggerProps,
  MenuTriggerProps,
  MenuTriggerGroupProps,
}
