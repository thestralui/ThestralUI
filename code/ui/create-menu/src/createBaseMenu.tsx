'use client'

import { createStyledHOC, createRefComponent } from '@thestralui/core'
import { htmlTemplates } from '@thestralui/web/internal-runtime'
import { Animate } from '@thestralui/animate'
import {
  AnimatePresence as Presence,
  PresenceContext,
} from '@thestralui/animate-presence'
import { createCollection } from '@thestralui/collection'
import {
  Dismissable as DismissableLayer,
  dispatchDiscreteCustomEvent,
} from '@thestralui/dismissable'
import { FocusGuards } from '@thestralui/focus-guard'
import { FocusScope } from '@thestralui/focus-scope'
import { Image as ThestralUIImage, type ImageProps } from '@thestralui/image'
import type { PopperContentProps } from '@thestralui/popper'
import * as PopperPrimitive from '@thestralui/popper'
import { needsPortalRepropagation, Portal as PortalPrimitive } from '@thestralui/portal'
import { RemoveScroll } from '@thestralui/remove-scroll'
import type { RovingFocusGroupProps } from '@thestralui/roving-focus'
import { RovingFocusGroup } from '@thestralui/roving-focus'
import { wrapChildrenInText } from '@thestralui/text'
import { useCallbackRef } from '@thestralui/use-callback-ref'
import { DirectionProvider, useDirection } from '@thestralui/use-direction'
import type { ThestralUIElement, TextProps } from '@thestralui/web'
import {
  type GetRef,
  type ViewProps,
  composeEventHandlers,
  createChangeEventDetails,
  composeRefs,
  createStyledContext,
  isAndroid,
  isWeb as runtimeIsWeb,
  styled,
  Text,
  Theme,
  useComposedRefs,
  useIsTouchDevice,
  useThemeName,
  View,
  withStaticProperties,
} from '@thestralui/web'
import * as React from 'react'
import { useId } from 'react'
import { MenuDismissLayer } from './MenuDismissLayer'
import { useMenuFocus } from './useMenuFocus'

const isWeb =
  process.env.THESTRALUI_TARGET === 'web' ||
  (process.env.THESTRALUI_TARGET !== 'native' && runtimeIsWeb)

type Direction = 'ltr' | 'rtl'

function whenMouse<E>(
  handler: React.PointerEventHandler<E>
): React.PointerEventHandler<E> {
  return (event) => (event.pointerType === 'mouse' ? handler(event) : undefined)
}

const SELECTION_KEYS = ['Enter', ' ']
const FIRST_KEYS = ['ArrowDown', 'PageUp', 'Home']
const LAST_KEYS = ['ArrowUp', 'PageDown', 'End']
const FIRST_LAST_KEYS = [...FIRST_KEYS, ...LAST_KEYS]
const SUB_OPEN_KEYS: Record<Direction, string[]> = {
  ltr: [...SELECTION_KEYS, 'ArrowRight'],
  rtl: [...SELECTION_KEYS, 'ArrowLeft'],
}
const SUB_CLOSE_KEYS: Record<Direction, string[]> = {
  ltr: ['ArrowLeft'],
  rtl: ['ArrowRight'],
}

/* -------------------------------------------------------------------------------------------------
 * Menu
 * -----------------------------------------------------------------------------------------------*/

const MENU_NAME = 'Menu'

type ItemData = { disabled: boolean; textValue?: string }

type ScopedProps<P> = P & { scope?: string }

type MenuContextValue = {
  open: boolean
  onOpenChange(open: boolean): void
  content: MenuContentElement | null
  onContentChange(content: MenuContentElement | null): void
}

type MenuRootContextValue = {
  open: boolean
  selecting?: boolean
  setSelecting?: (selecting: boolean) => void
  onClose(): void
  isUsingKeyboardRef: React.RefObject<boolean>
  dir: Direction
  modal: boolean
}

interface MenuBaseProps extends PopperPrimitive.PopperProps {
  children?: React.ReactNode
  open?: boolean
  onOpenChange?(open: boolean): void
  dir?: Direction
  modal?: boolean
  native?: boolean
}

/* -------------------------------------------------------------------------------------------------
 * MenuAnchor
 * -----------------------------------------------------------------------------------------------*/

// type MenuAnchorElement = React.ElementRef<typeof PopperPrimitive.PopperAnchor>
type PopperAnchorProps = React.ComponentPropsWithoutRef<
  typeof PopperPrimitive.PopperAnchor
>
interface MenuAnchorProps extends PopperAnchorProps {}

/* -------------------------------------------------------------------------------------------------
 * MenuPortal
 * -----------------------------------------------------------------------------------------------*/

type PortalContextValue = {
  forceMount?: boolean
  portaled?: boolean
  outside?: React.RefObject<(() => void) | null>
}

interface MenuPortalProps {
  children?: React.ReactNode
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
  zIndex?: number
}

/* -------------------------------------------------------------------------------------------------
 * MenuContent
 * -----------------------------------------------------------------------------------------------*/

type MenuContentContextValue = {
  onClose(): void
  onItemEnter(event: React.PointerEvent): void
  onItemLeave(event: React.PointerEvent): void
  onTriggerLeave(event: React.PointerEvent): void
  searchRef: React.RefObject<string>
  drag: React.RefObject<{ pointerId: number; origin: EventTarget | null } | null>
  pointerGraceTimerRef: React.MutableRefObject<number>
  onPointerGraceIntentChange(intent: GraceIntent | null): void
}

type MenuContentElement = MenuRootContentTypeElement
/**
 * We purposefully don't union MenuRootContent and MenuSubContent props here because
 * they have conflicting prop types. We agreed that we would allow MenuSubContent to
 * accept props that it would just ignore.
 */
interface MenuContentProps extends MenuRootContentTypeProps {
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
}

/* ---------------------------------------------------------------------------------------------- */

type MenuRootContentTypeElement = MenuContentImplElement
interface MenuRootContentTypeProps extends Omit<
  MenuContentImplProps,
  keyof MenuContentImplPrivateProps
> {}

/* ---------------------------------------------------------------------------------------------- */

type MenuContentImplElement = GetRef<typeof PopperPrimitive.PopperContent>
type FocusScopeProps = React.ComponentPropsWithoutRef<typeof FocusScope>
type DismissableLayerProps = React.ComponentPropsWithoutRef<typeof DismissableLayer>
type MenuContentImplPrivateProps = {
  onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus']
  onDismiss?: DismissableLayerProps['onDismiss']
  disableOutsidePointerEvents?: DismissableLayerProps['disableOutsidePointerEvents']

  /**
   * Whether scrolling outside the `MenuContent` should be prevented
   * (default: `false`)
   */
  disableOutsideScroll?: boolean

  /**
   * Whether focus should be trapped within the `MenuContent`
   * (default: false)
   */
  trapFocus?: FocusScopeProps['trapped']
}
interface MenuContentImplProps
  extends MenuContentImplPrivateProps, Omit<PopperContentProps, 'dir' | 'onPlaced'> {
  /**
   * Whether to disable dismissing the menu when the user scrolls outside of it
   * (default: false, meaning scroll will dismiss on web)
   */
  disableDismissOnScroll?: boolean

  /**
   * Event handler called when auto-focusing on close.
   * Can be canceled.
   */
  onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus']

  /**
   * Whether keyboard navigation should loop around
   * @defaultValue false
   */
  loop?: RovingFocusGroupProps['loop']

  onEntryFocus?: RovingFocusGroupProps['onEntryFocus']
  onEscapeKeyDown?: DismissableLayerProps['onEscapeKeyDown']
  onPointerDownOutside?: DismissableLayerProps['onPointerDownOutside']
  onFocusOutside?: DismissableLayerProps['onFocusOutside']
  onInteractOutside?: DismissableLayerProps['onInteractOutside']
}

type StyledHOCMenuContentProps = MenuContentImplProps & ViewProps

interface MenuGroupProps extends ViewProps {}

/* -------------------------------------------------------------------------------------------------
 * MenuLabel
 * -----------------------------------------------------------------------------------------------*/

interface MenuLabelProps extends TextProps {
  textValue?: string
}

type MenuItemElement = MenuItemImplElement
interface MenuItemProps extends Omit<MenuItemImplProps, 'onSelect'> {
  onSelect?: (event: Event) => void
  /**
   * Prevents the menu from closing when this item is selected.
   * Useful for toggle items or multi-select scenarios.
   */
  preventCloseOnSelect?: boolean
}

type MenuItemImplElement = ThestralUIElement

interface MenuItemImplProps extends ViewProps {
  hidden?: boolean
  destructive?: boolean
  disabled?: boolean
  textValue?: string
}

/* -------------------------------------------------------------------------------------------------
 * MenuItemTitle
 * -----------------------------------------------------------------------------------------------*/
interface MenuItemTitleProps extends TextProps {}
/* ---------------------------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------------------------------
 * MenuItemSubTitle
 * -----------------------------------------------------------------------------------------------*/
interface MenuItemSubTitleProps extends TextProps {}

/* -------------------------------------------------------------------------------------------------
 * MenuItemIcon
 * -----------------------------------------------------------------------------------------------*/
type MenuItemIconProps = ViewProps

/* -------------------------------------------------------------------------------------------------
 * MenuCheckboxItem
 * -----------------------------------------------------------------------------------------------*/

type CheckedState = boolean | 'indeterminate'

interface MenuCheckboxItemProps extends MenuItemProps {
  checked?: CheckedState
  // `onCheckedChange` can never be called with `"indeterminate"` from the inside
  onCheckedChange?: (checked: boolean) => void
}

/* -------------------------------------------------------------------------------------------------
 * MenuRadioGroup
 * -----------------------------------------------------------------------------------------------*/

// type MenuRadioGroupElement = React.ElementRef<typeof MenuGroup>
interface MenuRadioGroupProps extends MenuGroupProps {
  value?: string
  onValueChange?: (value: string) => void
}

/* -------------------------------------------------------------------------------------------------
 * MenuRadioItem
 * -----------------------------------------------------------------------------------------------*/

// type MenuRadioItemElement = React.ElementRef<typeof MenuItem>
interface MenuRadioItemProps extends MenuItemProps {
  hidden?: boolean
  value: string
}

/* -------------------------------------------------------------------------------------------------
 * MenuItemIndicator
 * -----------------------------------------------------------------------------------------------*/

type CheckboxContextValue = { checked: CheckedState }

// type MenuItemIndicatorElement = React.ElementRef<typeof View>
type PrimitiveSpanProps = React.ComponentPropsWithoutRef<typeof View>
interface MenuItemIndicatorProps extends PrimitiveSpanProps {
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
}

/* -------------------------------------------------------------------------------------------------
 * MenuSeparator
 * -----------------------------------------------------------------------------------------------*/

interface MenuSeparatorProps extends ViewProps {}

/* -------------------------------------------------------------------------------------------------
 * MenuArrow
 * -----------------------------------------------------------------------------------------------*/

// type MenuArrowElement = React.ElementRef<typeof PopperPrimitive.PopperArrow>
type PopperArrowProps = React.ComponentPropsWithoutRef<typeof PopperPrimitive.PopperArrow>
type MenuArrowProps = PopperArrowProps

/* -------------------------------------------------------------------------------------------------
 * MenuSub
 * -----------------------------------------------------------------------------------------------*/

type MenuSubContextValue = {
  contentId: string
  triggerId: string
  trigger: MenuSubTriggerElement | null
  onTriggerChange(trigger: MenuSubTriggerElement | null): void
  closeFromKeyboard(): void
}

export interface MenuSubProps extends PopperPrimitive.PopperProps {
  children?: React.ReactNode
  open?: boolean
  onOpenChange?(open: boolean): void
}

/* -------------------------------------------------------------------------------------------------
 * MenuSubTrigger
 * -----------------------------------------------------------------------------------------------*/

type MenuSubTriggerElement = MenuItemImplElement
interface MenuSubTriggerProps extends MenuItemImplProps {}

/* -------------------------------------------------------------------------------------------------
 * MenuSubContent
 * -----------------------------------------------------------------------------------------------*/

export type MenuSubContentElement = MenuContentImplElement
export interface MenuSubContentProps extends Omit<
  MenuContentImplProps,
  | keyof MenuContentImplPrivateProps
  | 'onCloseAutoFocus'
  | 'onEntryFocus'
  | 'side'
  | 'align'
> {
  /**
   * Used to force mounting when more control is needed. Useful when
   * controlling animation with React animation libraries.
   */
  forceMount?: boolean
}

type Point = { x: number; y: number }
type Polygon = Point[]
type Side = 'left' | 'right' | 'top' | 'bottom'
type GraceIntent = { area: Polygon; side: Side }

/* -------------------------------------------------------------------------------------------------
 * Menu
 * -----------------------------------------------------------------------------------------------*/

const [Collection, useCollection] = createCollection<MenuItemElement, ItemData>(MENU_NAME)

const { Provider: MenuProvider, useStyledContext: useMenuContext } =
  createStyledContext<MenuContextValue>()

const { Provider: MenuRootProvider, useStyledContext: useMenuRootContext } =
  createStyledContext<MenuRootContextValue>()

// Reserve each action’s full target in layout so adjacent hit insets cannot overlap.
const menuTarget = isWeb ? 24 : isAndroid ? 48 : 44

const MENU_CONTEXT = 'MenuContext'

const MenuImageFrame = styled(ThestralUIImage, {
  displayName: 'MenuItemImage',
})

export function createBaseMenu() {
  const MenuComp = (props: ScopedProps<MenuBaseProps>) => {
    const {
      scope = MENU_CONTEXT,
      open = false,
      children,
      dir,
      onOpenChange,
      modal = true,
      allowFlip = { padding: 10 },
      stayInFrame = { padding: 10 },
      // Floating UI resolves logical alignment from the panel direction.
      placement = 'bottom-start',
      resize = true,
      offset = 10,
      ...rest
    } = props
    const direction = useDirection(dir)
    const [content, setContent] = React.useState<MenuContentElement | null>(null)
    const [selecting, setSelecting] = React.useState(false)
    const isUsingKeyboardRef = React.useRef(false)
    const handleOpenChange = useCallbackRef(onOpenChange)

    React.useEffect(() => {
      if (!isWeb) return
      // Capture phase ensures we set the boolean before any side effects execute
      // in response to the key or pointer event as they might depend on this value.

      const handleKeyDown = () => {
        isUsingKeyboardRef.current = true
        document.addEventListener('pointerdown', handlePointer, {
          capture: true,
          once: true,
        })
        document.addEventListener('pointermove', handlePointer, {
          capture: true,
          once: true,
        })
      }
      const handlePointer = () => (isUsingKeyboardRef.current = false)
      document.addEventListener('keydown', handleKeyDown, { capture: true })
      return () => {
        document.removeEventListener('keydown', handleKeyDown, { capture: true })
        document.removeEventListener('pointerdown', handlePointer, { capture: true })
        document.removeEventListener('pointermove', handlePointer, { capture: true })
      }
    }, [])

    return (
      <DirectionProvider dir={direction}>
        <PopperPrimitive.Popper
          scope={scope}
          open={open}
          placement={placement}
          allowFlip={allowFlip}
          // Let the panel shrink on its chosen side before it can overlap
          // the trigger. An explicit cross-axis setting still takes priority.
          stayInFrame={
            isWeb && resize && stayInFrame && typeof stayInFrame !== 'function'
              ? {
                  padding: 10,
                  crossAxis: false,
                  ...(stayInFrame === true ? {} : stayInFrame),
                }
              : stayInFrame
          }
          resize={resize}
          offset={offset}
          {...rest}
        >
          <MenuProvider
            scope={scope}
            open={open}
            onOpenChange={handleOpenChange}
            content={content}
            onContentChange={setContent}
          >
            <MenuRootProvider
              scope={scope}
              open={open}
              onClose={React.useCallback(
                () => handleOpenChange(false),
                [handleOpenChange]
              )}
              isUsingKeyboardRef={isUsingKeyboardRef}
              {...(isWeb && { selecting, setSelecting })}
              dir={direction}
              modal={modal}
            >
              {/** this provider is just to avoid crashing when using useSubMenuContext() inside MenuPortal */}
              <MenuSubProvider scope={scope}>{children}</MenuSubProvider>
            </MenuRootProvider>
          </MenuProvider>
        </PopperPrimitive.Popper>
      </DirectionProvider>
    )
  }

  const RepropagateMenuAndMenuRootProvider = (
    props: ScopedProps<{
      menuContext: any
      rootContext: any
      popperContext: any
      menuSubContext: any
      children: React.ReactNode
    }>
  ) => {
    const {
      scope = MENU_CONTEXT,
      menuContext,
      rootContext,
      popperContext,
      menuSubContext,
      children,
    } = props

    return (
      <PopperPrimitive.PopperProvider {...popperContext} scope={scope}>
        <MenuProvider scope={scope} {...menuContext}>
          <MenuRootProvider scope={scope} {...rootContext}>
            {menuSubContext ? (
              <MenuSubProvider scope={scope} {...menuSubContext}>
                {children}
              </MenuSubProvider>
            ) : (
              children
            )}
          </MenuRootProvider>
        </MenuProvider>
      </PopperPrimitive.PopperProvider>
    )
  }

  MenuComp.displayName = MENU_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuAnchor
   * -----------------------------------------------------------------------------------------------*/

  const ANCHOR_NAME = 'MenuAnchor'

  const MenuAnchor = (props: MenuAnchorProps) => {
    return <PopperPrimitive.PopperAnchor scope={MENU_CONTEXT} {...props} />
  }

  MenuAnchor.displayName = ANCHOR_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuPortal
   * -----------------------------------------------------------------------------------------------*/

  const PORTAL_NAME = 'MenuPortal'

  // Menu.Portal is optional, so Content and SubContent read this context with no
  // provider above them: an undefined default makes that a crash
  const { Provider: PortalProvider, useStyledContext: usePortalContext } =
    createStyledContext<PortalContextValue>({}, 'Portal')

  // Gorhom renders children in another tree. Read presence inside Animate so
  // its frozen exit child still carries each change to the destination.
  function MenuPortalHost({
    children,
    scope,
    zIndex,
    outside,
  }: {
    children: React.ReactNode
    scope: string
    zIndex?: number
    outside: React.RefObject<(() => void) | null>
  }) {
    const presence = React.useContext(PresenceContext)
    // Animate freezes its exit child. Read the live owners here so a closing
    // panel releases input immediately and a submenu shares the root backdrop.
    const root = useMenuRootContext(scope)
    const menu = useMenuContext(scope)
    const sub = useMenuSubContext(scope)
    const open = root.open && menu.open
    const modal = root.modal && open && !sub?.triggerId
    const dismiss = useCallbackRef(() => {
      if (!open) return
      if (outside.current) outside.current()
      else menu.onOpenChange(false)
    })
    return (
      <PortalPrimitive
        stackZIndex
        accessibilityViewIsModal={modal && !root.selecting}
        onRequestClose={open ? () => menu.onOpenChange(false) : undefined}
      >
        <PresenceContext.Provider value={presence}>
          <View
            zIndex={zIndex ?? 100}
            inset={0}
            position="absolute"
            // Modal web layers own their pointer policy. Nonmodal menus
            // must accept hits without making the full viewport a target.
            pointerEvents={!open ? 'none' : isWeb && root.modal ? undefined : 'box-none'}
            {...(isWeb && !open && { inert: true })}
          >
            {!isWeb && modal && <MenuDismissLayer onDismiss={dismiss} />}
            {children}
          </View>
        </PresenceContext.Provider>
      </PortalPrimitive>
    )
  }

  const MenuPortal = (props: ScopedProps<MenuPortalProps>) => {
    const { scope = MENU_CONTEXT, forceMount, zIndex, children } = props
    const menuContext = useMenuContext(scope)
    const rootContext = useMenuRootContext(scope)
    const popperContext = PopperPrimitive.usePopperContext(scope)
    const menuSubContext = useMenuSubContext(scope)
    const themeName = useThemeName()
    const outside = React.useRef<(() => void) | null>(null)

    const themedChildren = (
      <Theme forceClassName name={themeName}>
        {children}
      </Theme>
    )

    const content = needsPortalRepropagation() ? (
      <RepropagateMenuAndMenuRootProvider
        menuContext={menuContext}
        rootContext={rootContext}
        popperContext={popperContext}
        menuSubContext={menuSubContext}
        scope={scope}
      >
        {themedChildren}
      </RepropagateMenuAndMenuRootProvider>
    ) : (
      themedChildren
    )

    // For submenus, we need to check if the root menu is still open
    // If root closes, submenu should close immediately (no exit animation)
    const isPresent = forceMount || (rootContext.open && menuContext.open)

    return (
      <Animate type="presence" present={isPresent}>
        <MenuPortalHost scope={scope} outside={outside} zIndex={zIndex}>
          <PortalProvider
            scope={scope}
            forceMount={forceMount}
            portaled
            outside={outside}
          >
            {content}
          </PortalProvider>
        </MenuPortalHost>
      </Animate>
    )
  }

  MenuPortal.displayName = PORTAL_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuContent
   * -----------------------------------------------------------------------------------------------*/

  const CONTENT_NAME = 'MenuContent'

  const { Provider: MenuContentProvider, useStyledContext: useMenuContentContext } =
    createStyledContext<MenuContentContextValue>()

  const MenuContentFrame = styled(PopperPrimitive.PopperContentFrame, {
    displayName: CONTENT_NAME,
  })

  const MenuContent = createStyledHOC(
    MenuContentFrame,
    (props: ScopedProps<MenuContentProps>, forwardedRef) => {
      const scope = props.scope || MENU_CONTEXT
      const portalContext = usePortalContext(scope)
      const { forceMount = portalContext.forceMount, ...contentProps } = props
      const rootContext = useMenuRootContext(scope)
      // The portal owns the exit lifecycle when present. Inline panels own
      // their own lifetime and only stay mounted when explicitly requested.
      if (!rootContext.open && !forceMount && !portalContext.portaled) return null

      return (
        <Collection.Provider scope={scope}>
          <Collection.Slot scope={scope}>
            <MenuRootContent {...contentProps} ref={forwardedRef} />
          </Collection.Slot>
        </Collection.Provider>
      )
    }
  )

  /* ---------------------------------------------------------------------------------------------- */

  const MenuRootContent = createRefComponent<
    MenuRootContentTypeElement,
    ScopedProps<MenuRootContentTypeProps>
  >((props, forwardedRef) => {
    const scope = props.scope || MENU_CONTEXT
    const context = useMenuContext(scope)
    const { modal, selecting } = useMenuRootContext(scope)
    const ref = React.useRef<MenuRootContentTypeElement>(null)
    const composedRefs = useComposedRefs(forwardedRef, ref)

    return (
      <MenuContentImpl
        {...props}
        scope={scope}
        ref={composedRefs}
        // we make sure we're not trapping once it's been closed
        // (closed !== unmounted when animating out)
        trapFocus={modal && context.open}
        // make sure to only disable pointer events when open
        // this avoids blocking interactions while animating out
        disableOutsidePointerEvents={modal && context.open && !selecting}
        disableOutsideScroll={isWeb && modal && context.open}
        // When focus is trapped, a `focusout` event may still happen.
        // We make sure we don't trigger our `onDismiss` in such case.
        onFocusOutside={composeEventHandlers(
          props.onFocusOutside,
          (event) => {
            if (modal) event.cancel()
          },
          { checkDefaultPrevented: false }
        )}
        onDismiss={() => context.onOpenChange(false)}
      />
    )
  })

  const MenuContentImpl = createRefComponent<
    MenuContentImplElement,
    ScopedProps<StyledHOCMenuContentProps>
  >((props, forwardedRef) => {
    const {
      scope = MENU_CONTEXT,
      loop = false,
      trapFocus,
      onOpenAutoFocus,
      onCloseAutoFocus,
      disableOutsidePointerEvents,
      onEntryFocus,
      onEscapeKeyDown,
      onPointerDownOutside,
      onFocusOutside,
      onInteractOutside,
      onDismiss,
      disableOutsideScroll,
      disableDismissOnScroll = false,
      ...contentProps
    } = props

    const { outside, portaled, forceMount } = usePortalContext(scope)
    React.useLayoutEffect(() => {
      if (isWeb || !outside) return
      const dispatch = () => {
        const details = createChangeEventDetails<
          'outside-press',
          PointerEvent,
          { interaction: 'pointer' }
        >('outside-press', undefined, undefined, { interaction: 'pointer' })
        onPointerDownOutside?.(details)
        onInteractOutside?.(details)
        if (!details.isCanceled) onDismiss?.(details)
      }
      outside.current = dispatch
      return () => {
        if (outside.current === dispatch) outside.current = null
      }
    }, [outside, onPointerDownOutside, onInteractOutside, onDismiss])
    const context = useMenuContext(scope)
    const rootContext = useMenuRootContext(scope)
    const popperContext = PopperPrimitive.usePopperContext(scope)
    const getItems = useCollection(scope)
    useMenuFocus(
      context.open && rootContext.open,
      getItems,
      popperContext.refs?.reference
    )
    const [currentItemId, setCurrentItemId] = React.useState<string | null>(null)
    const contentRef = React.useRef<ThestralUIElement>(null)
    const composedRefs = useComposedRefs(
      forwardedRef,
      contentRef,
      context.onContentChange
    )
    const timerRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const searchRef = React.useRef('')
    const drag = React.useRef<MenuContentContextValue['drag']['current']>(null)
    React.useEffect(() => {
      if (!isWeb || !context.open) return
      const doc = (contentRef.current as HTMLElement | null)?.ownerDocument
      const reset = () => {
        drag.current = null
      }
      doc?.addEventListener('pointerdown', reset, true)
      doc?.addEventListener('pointercancel', reset, true)
      doc?.addEventListener('pointerup', reset)
      return () => {
        reset()
        doc?.removeEventListener('pointerdown', reset, true)
        doc?.removeEventListener('pointercancel', reset, true)
        doc?.removeEventListener('pointerup', reset)
      }
    }, [context.open])
    const pointerGraceTimerRef = React.useRef(0)
    const pointerGraceIntentRef = React.useRef<GraceIntent | null>(null)
    const pointerDirRef = React.useRef<Side>('right')
    const lastPointerRef = React.useRef({ x: 0, y: 0 })

    const handleTypeaheadSearch = (key: string) => {
      const search = searchRef.current + key
      const items = getItems().filter(isUsableCommand)
      const root = (contentRef.current as HTMLElement | null)?.getRootNode() as
        | Document
        | ShadowRoot
        | undefined
      const current = items.findIndex((item) => item.ref.current === root?.activeElement)
      const next = getNextMatch(items, search, current)
      const newItem = next?.ref.current as HTMLElement | undefined

      // Reset `searchRef` 1 second after it was last updated
      ;(function updateSearch(value: string) {
        searchRef.current = value
        clearTimeout(timerRef.current)
        if (value !== '') timerRef.current = setTimeout(() => updateSearch(''), 1000)
      })(search)

      if (newItem) {
        /**
         * Imperative focus during keydown is risky so we prevent React's batching updates
         * to avoid potential bugs. See: https://github.com/facebook/react/issues/20332
         */
        setTimeout(() => {
          if (newItem.isConnected && searchRef.current === search) newItem.focus()
        })
      }
    }

    React.useEffect(() => {
      return () => clearTimeout(timerRef.current)
    }, [])

    // dismiss on scroll (web only) - only when the scroll actually moves the
    // menu's anchor. a scroll in an unrelated subtree leaves the menu's
    // position unchanged, so it should not dismiss.
    const { onOpenChange } = context
    React.useEffect(() => {
      if (!isWeb || disableDismissOnScroll || !context.open) return
      const handleScroll = (event: Event) => {
        const scrolled = event.target as Node | null
        if (!scrolled) return
        // never dismiss when scrolling within the menu's own content
        const content = contentRef.current as unknown as HTMLElement | null
        if (content?.contains(scrolled)) return
        // resolve the menu's anchor element (the trigger). a virtual reference
        // (e.g. a context menu pinned to a point) may expose its DOM origin
        // via `contextElement`.
        const reference = popperContext.refs?.reference?.current as
          | Element
          | { contextElement?: Element | null }
          | null
          | undefined
        const anchor =
          reference instanceof Element ? reference : (reference?.contextElement ?? null)
        // when we can see the anchor element, only dismiss if the scrolled
        // container actually contains it - i.e. this scroll moved the menu
        // relative to the viewport. window/document scrolls have `document`
        // as the target, which contains the anchor, so those still dismiss.
        if (anchor && !scrolled.contains(anchor)) return
        onOpenChange(false)
      }
      window.addEventListener('scroll', handleScroll, { capture: true, passive: true })
      return () => {
        window.removeEventListener('scroll', handleScroll, { capture: true })
      }
    }, [disableDismissOnScroll, context.open, onOpenChange, popperContext.refs])

    const open = context.open && rootContext.open
    // Submenus register their anchor after the panel mounts. The panel
    // is inert until Floating UI places it, so start its focus session
    // only once a keyboard focus request can reach the first command.
    const sub = useMenuSubContext(scope)
    const focusReady = !sub.triggerId || popperContext.isPositioned !== false

    const isPointerMovingToSubmenu = React.useCallback((event: React.PointerEvent) => {
      const isMovingTowards =
        pointerDirRef.current === pointerGraceIntentRef.current?.side
      const inArea = isPointerInGraceArea(event, pointerGraceIntentRef.current?.area)
      return isMovingTowards && inArea
    }, [])

    const preventGraceExit = React.useCallback(
      (event: React.PointerEvent) => {
        if (isPointerMovingToSubmenu(event)) event.preventDefault()
      },
      [isPointerMovingToSubmenu]
    )

    // Popper forwards the menu's writing direction to its content frame.
    const MenuPopperContent: React.ComponentType<
      React.ComponentProps<typeof PopperPrimitive.PopperContent> & { dir: Direction }
    > = PopperPrimitive.PopperContent

    const content = (
      <MenuPopperContent
        role="menu"
        // tabIndex allows the content to be focusable so that onItemLeave can
        // focus the content frame and properly blur the previously focused item
        tabIndex={-1}
        aria-orientation="vertical"
        data-state={getOpenState(context.open)}
        data-thestralui-menu-content=""
        dir={rootContext.dir}
        scope={scope || MENU_CONTEXT}
        {...contentProps}
        {...(isWeb &&
          !open && {
            inert: true,
            'aria-hidden': true,
            pointerEvents: 'none' as const,
            ...((forceMount || !portaled) && { display: 'none' as const }),
          })}
        {...(!isWeb &&
          !open && {
            pointerEvents: 'none' as const,
            'aria-hidden': true,
            display: 'none' as const,
          })}
        ref={composedRefs}
        {...(isWeb
          ? {
              onKeyDown: composeEventHandlers(contentProps.onKeyDown, (event) => {
                // submenu key events bubble through portals. We only care about keys in this menu.
                const target = event.target as HTMLElement
                const isKeyDownInside =
                  target.closest('[data-thestralui-menu-content]') === event.currentTarget
                const isModifierKey = event.ctrlKey || event.altKey || event.metaKey
                if (
                  event.nativeEvent.isComposing ||
                  target.isContentEditable ||
                  target.closest('input,textarea,select')
                )
                  return
                const isCharacterKey = Array.from(event.key).length === 1
                if (isKeyDownInside) {
                  // menus should not be navigated using tab key so we prevent it
                  if (event.key === 'Tab') event.preventDefault()
                  if (!isModifierKey && isCharacterKey) {
                    if (event.key === ' ' && searchRef.current) event.preventDefault()
                    handleTypeaheadSearch(event.key)
                  }
                }
                // focus first/last item based on key pressed when on THIS menu's content frame
                // isKeyDownInside ensures we only handle keys for this menu, not bubbled from submenus
                // isOnContentFrame ensures we only handle when focused on the content frame, not an item
                const isOnContentFrame = (event.target as HTMLElement).hasAttribute(
                  'data-thestralui-menu-content'
                )
                if (
                  !isKeyDownInside ||
                  (!isOnContentFrame &&
                    !target.hasAttribute('data-thestralui-menu-scroll'))
                )
                  return
                if (!FIRST_LAST_KEYS.includes(event.key)) return
                event.preventDefault()
                const items = getItems().filter(isUsableCommand)
                const candidateNodes = items.map((item) => item.ref.current!)
                if (LAST_KEYS.includes(event.key)) candidateNodes.reverse()
                focusFirst(candidateNodes as HTMLElement[], {
                  focusVisible: true,
                  preventScroll: !sub.triggerId,
                })
              }),
              // TODO
              onBlur: composeEventHandlers(props.onBlur, (event: React.FocusEvent) => {
                // clear search buffer when leaving the menu
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  clearTimeout(timerRef.current)
                  searchRef.current = ''
                }
              }),
              // TODO
              onPointerMove: composeEventHandlers(props.onPointerMove, (event) => {
                if (event.pointerType !== 'mouse') return
                const target = event.target as HTMLElement
                // A drag can start on the trigger before this panel mounts.
                if (event.isPrimary && event.buttons === 1 && !drag.current) {
                  drag.current = { pointerId: event.pointerId, origin: null }
                }
                if (!(event.currentTarget as HTMLElement).contains(target)) return
                const last = lastPointerRef.current
                const dx = event.clientX - last.x
                const dy = event.clientY - last.y
                if (dx || dy) {
                  pointerDirRef.current =
                    Math.abs(dy) > Math.abs(dx)
                      ? dy > 0
                        ? 'bottom'
                        : 'top'
                      : dx > 0
                        ? 'right'
                        : 'left'
                  lastPointerRef.current = { x: event.clientX, y: event.clientY }
                }
              }),
            }
          : {})}
      />
    )

    return (
      <MenuContentProvider
        scope={scope}
        onClose={rootContext.onClose}
        searchRef={searchRef}
        drag={drag}
        onItemEnter={preventGraceExit}
        onItemLeave={React.useCallback(
          (event: React.PointerEvent) => {
            if (isPointerMovingToSubmenu(event)) return
            if (isWeb) contentRef.current?.focus()
            setCurrentItemId(null)
          },
          [isPointerMovingToSubmenu]
        )}
        onTriggerLeave={preventGraceExit}
        pointerGraceTimerRef={pointerGraceTimerRef}
        onPointerGraceIntentChange={React.useCallback((intent: GraceIntent | null) => {
          pointerGraceIntentRef.current = intent
        }, [])}
      >
        {isWeb && open && <FocusGuards />}
        <RemoveScroll enabled={disableOutsideScroll}>
          <FocusScope
            asChild={false}
            trapped={trapFocus}
            {...(isWeb && { enabled: open && focusReady })}
            onMountAutoFocus={composeEventHandlers(onOpenAutoFocus, (event) => {
              // when opening, explicitly focus the content area only and leave
              // `onEntryFocus` in control of focusing first item
              event.cancel()
              const host = contentRef.current as HTMLElement | null
              host?.focus({ preventScroll: true })
            })}
            onUnmountAutoFocus={onCloseAutoFocus}
          >
            <DismissableLayer
              forceUnmount={!open}
              disableOutsidePointerEvents={disableOutsidePointerEvents}
              onEscapeKeyDown={onEscapeKeyDown}
              onPointerDownOutside={onPointerDownOutside}
              onFocusOutside={onFocusOutside}
              onInteractOutside={onInteractOutside}
              onDismiss={onDismiss}
              asChild
            >
              <RovingFocusGroup
                asChild
                __scopeRovingFocusGroup={scope || MENU_CONTEXT}
                dir={rootContext.dir}
                orientation="vertical"
                loop={loop}
                currentTabStopId={currentItemId}
                onCurrentTabStopIdChange={setCurrentItemId}
                onEntryFocus={composeEventHandlers(onEntryFocus, (event) => {
                  // for keyboard users, focus first item for immediate navigation
                  // for mouse users, prevent auto-focus to avoid showing focus style
                  if (!rootContext.isUsingKeyboardRef.current) {
                    event.cancel()
                  }
                })}
              >
                {content}
              </RovingFocusGroup>
            </DismissableLayer>
          </FocusScope>
        </RemoveScroll>
      </MenuContentProvider>
    )
  })

  MenuContent.displayName = CONTENT_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuItem
   * -----------------------------------------------------------------------------------------------*/

  const DestructiveItem = React.createContext(false)
  const ITEM_NAME = 'MenuItem'
  const ITEM_SELECT = 'menu.itemSelect'

  const MenuItem = createStyledHOC(
    View,
    (props: ScopedProps<MenuItemProps>, forwardedRef) => {
      const {
        disabled = false,
        onSelect,
        preventCloseOnSelect,
        children,
        scope = MENU_CONTEXT,
        // filter out native-only props that shouldn't reach the DOM
        destructive,
        hidden,
        ...itemProps
      }: typeof props & { androidIconName?: unknown } = props
      delete itemProps.androidIconName
      const ref = React.useRef<ThestralUIElement>(null)
      const rootContext = useMenuRootContext(scope)
      const contentContext = useMenuContentContext(scope)
      const composedRefs = useComposedRefs(forwardedRef, ref)

      // An outer panel item can be slotted into a second menu's trigger.
      // Only a selection in this root's own panel may dismiss this root.
      const ownsItem = !contentContext || contentContext.onClose === rootContext.onClose
      const handleSelect = () => {
        const menuItem = ref.current
        if (!disabled && menuItem) {
          if (isWeb) {
            const menuItemEl = menuItem as HTMLElement
            const itemSelectEvent = new CustomEvent(ITEM_SELECT, {
              bubbles: true,
              cancelable: true,
            })
            menuItemEl.addEventListener(ITEM_SELECT, (event) => onSelect?.(event), {
              once: true,
            })
            // Dispatch synchronously for cancellation, but keep the command's
            // React updates in the same commit as closing the menu. Flushing
            // here mounts an autofocus target while its page is still inert.
            menuItemEl.dispatchEvent(itemSelectEvent)
            // close the menu unless preventCloseOnSelect is set or event.preventDefault() was called
            if (ownsItem && !itemSelectEvent.defaultPrevented && !preventCloseOnSelect) {
              rootContext.onClose()
            }
          } else {
            const selection = new Event(ITEM_SELECT, { cancelable: true })
            Object.defineProperty(selection, 'target', { value: menuItem })
            onSelect?.(selection)
            if (ownsItem && !selection.defaultPrevented && !preventCloseOnSelect) {
              rootContext.onClose()
            }
          }
        }
      }

      const press = composeEventHandlers(props.onPress, handleSelect)

      if (hidden) return null
      const content = isWeb ? (
        typeof children === 'string' ? (
          <Text>{children}</Text>
        ) : (
          children
        )
      ) : (
        wrapChildrenInText(MenuItemTitle, { children })
      )

      return (
        <MenuItemImpl
          {...itemProps}
          scope={scope}
          ref={composedRefs}
          disabled={disabled}
          onPress={(event) => {
            if (!isWeb) return press?.(event)
            if (disabled || event.defaultPrevented) return
            const { target, currentTarget } =
              event as unknown as React.MouseEvent<HTMLElement> & { target: HTMLElement }
            const nested = target?.closest?.(
              'a[href],button,input,select,textarea,[contenteditable="true"],[role="button"]'
            )
            if (nested && nested !== currentTarget && currentTarget.contains(nested))
              return
            const item = ref.current as HTMLElement | null
            const { setSelecting } = rootContext
            if (
              !item ||
              !setSelecting ||
              !rootContext.modal ||
              !ownsItem ||
              preventCloseOnSelect ||
              !(props.onPress || onSelect)
            )
              return press?.(event)

            // A command can synchronously focus a field behind the menu.
            // Release this portal's isolation before entering user code.
            // Parent modals and the menu's focus trap remain registered.
            const before = new CustomEvent('menu.beforeSelect')
            item.addEventListener(before.type, () => setSelecting(true), { once: true })
            dispatchDiscreteCustomEvent(item, before)
            try {
              press?.(event)
            } finally {
              // Batch restoration with closing, including a vetoed close.
              setSelecting(false)
            }
          }}
          onPointerDown={(event) => {
            props.onPointerDown?.(event)
            if (
              isWeb &&
              !event.defaultPrevented &&
              event.isPrimary &&
              event.button === 0
            ) {
              contentContext.drag.current = {
                pointerId: event.pointerId,
                origin: event.currentTarget,
              }
            }
          }}
          onPointerUp={composeEventHandlers(props.onPointerUp, (event) => {
            // Opening on pointerdown can place a row directly under a stationary
            // pointer. Only a real primary drag should synthesize a cross-row click.
            if (!isWeb || !event.isPrimary || event.button !== 0) return
            const drag = contentContext.drag.current
            if (!drag || drag.pointerId !== event.pointerId) return
            contentContext.drag.current = null
            if (drag.origin !== event.currentTarget) {
              ;(event.currentTarget as HTMLElement).click()
            }
          })}
          {...(isWeb
            ? {
                onKeyDown: composeEventHandlers(props.onKeyDown, (event) => {
                  if (
                    event.nativeEvent.isComposing ||
                    event.target !== event.currentTarget
                  )
                    return
                  const isTypingAhead = contentContext.searchRef.current !== ''
                  if (disabled || (isTypingAhead && event.key === ' ')) return
                  if (SELECTION_KEYS.includes(event.key)) {
                    event.currentTarget?.click()
                    /**
                     * We prevent default browser behaviour for selection keys as they should trigger
                     * a selection only:
                     * - prevents space from scrolling the page.
                     * - if keydown causes focus to move, prevents keydown from firing on the new target.
                     */
                    event.preventDefault()
                  }
                }),
              }
            : {})}
        >
          {!isWeb && destructive ? (
            <DestructiveItem.Provider value>{content}</DestructiveItem.Provider>
          ) : (
            content
          )}
        </MenuItemImpl>
      )
    }
  )

  const MenuItemImpl = createRefComponent<
    MenuItemImplElement,
    ScopedProps<MenuItemImplProps>
  >((props, forwardedRef) => {
    const {
      scope = MENU_CONTEXT,
      className,
      disabled = false,
      textValue,
      ...itemProps
    } = props
    // Submenu triggers enter here without passing through MenuItem.
    delete itemProps.destructive
    delete itemProps.hidden
    const contentContext = useMenuContentContext(scope)
    const ref = React.useRef<ThestralUIElement>(null)
    const composedRefs = useComposedRefs(forwardedRef, ref)
    const [isFocused, setIsFocused] = React.useState(false)

    if (props.hidden) return null
    return (
      <Collection.ItemSlot scope={scope} disabled={disabled} textValue={textValue}>
        <RovingFocusGroup.Item
          asChild
          __scopeRovingFocusGroup={scope}
          tabIndex={disabled ? -1 : 0}
        >
          <View
            className={`is_${ITEM_NAME} ${className || ''}`.trim()}
            role="menuitem"
            {...(textValue &&
              !itemProps.accessibilityLabel &&
              (!isWeb ||
                !React.Children.toArray(itemProps.children).some(
                  (child) => typeof child === 'string' || typeof child === 'number'
                )) && { 'aria-label': textValue })}
            minHeight={menuTarget}
            minWidth={menuTarget}
            justifyContent="center"
            data-highlighted={isFocused ? '' : undefined}
            aria-disabled={disabled || undefined}
            data-disabled={disabled ? '' : undefined}
            {...itemProps}
            ref={composedRefs}
            /**
             * We focus items on `pointerMove` to achieve the following:
             *
             * - Mouse over an item (it focuses)
             * - Leave mouse where it is and use keyboard to focus a different item
             * - Wiggle mouse without it leaving previously focused item
             * - Previously focused item should re-focus
             *
             * If we used `mouseOver`/`mouseEnter` it would not re-focus when the mouse
             * wiggles. This is to match native menu implementation.
             */
            onPointerMove={composeEventHandlers(props.onPointerMove, (event) => {
              if (event.pointerType !== 'mouse') return

              if (disabled) {
                contentContext.onItemLeave(event)
              } else {
                contentContext.onItemEnter(event)
                if (!event.defaultPrevented) {
                  const item = event.currentTarget as HTMLElement
                  item.focus({ preventScroll: true, focusVisible: false })
                }
              }
            })}
            onPointerLeave={composeEventHandlers(props.onPointerLeave, (event) => {
              contentContext.onItemLeave(event as any)
            })}
            onFocus={composeEventHandlers(props.onFocus, () => setIsFocused(true))}
            onBlur={composeEventHandlers(props.onBlur, () => setIsFocused(false))}
          />
        </RovingFocusGroup.Item>
      </Collection.ItemSlot>
    )
  })

  MenuItem.displayName = ITEM_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuItemTitle
   * -----------------------------------------------------------------------------------------------*/
  const ITEM_TITLE_NAME = 'MenuItemTitle'
  const MenuItemTitle = createStyledHOC(
    Text,
    (props: MenuItemTitleProps, forwardedRef) => {
      const destructive = React.useContext(DestructiveItem)
      return (
        <Text
          {...(!isWeb && {
            flexShrink: 1,
            minWidth: 0,
            color: destructive ? 'red11' : 'color',
          })}
          {...props}
          ref={forwardedRef}
        />
      )
    }
  )

  MenuItemTitle.displayName = ITEM_TITLE_NAME
  /* ---------------------------------------------------------------------------------------------- */

  /* -------------------------------------------------------------------------------------------------
   * MenuItemSubTitle
   * -----------------------------------------------------------------------------------------------*/
  const ITEM_SUB_TITLE_NAME = 'MenuItemSubTitle'
  const MenuItemSubTitle = createStyledHOC(
    Text,
    (props: MenuItemSubTitleProps, forwardedRef) => {
      return (
        <Text
          {...(!isWeb && { flexShrink: 1, minWidth: 0, color: 'color' })}
          {...props}
          ref={forwardedRef}
        />
      )
    }
  )

  MenuItemSubTitle.displayName = ITEM_SUB_TITLE_NAME

  /* ---------------------------------------------------------------------------------------------- */

  /* -------------------------------------------------------------------------------------------------
   * MenuItemImage
   * -----------------------------------------------------------------------------------------------*/
  const ITEM_IMAGE = 'MenuItemImage'
  const MenuItemImage = createRefComponent<ThestralUIElement, ImageProps>(
    (props, forwardedRef) => {
      // filter out native-only props that shouldn't reach the DOM
      const rest: typeof props & { ios?: unknown; androidIconName?: unknown } = {
        ...props,
      }
      delete rest.ios
      delete rest.androidIconName
      return <MenuImageFrame {...rest} ref={forwardedRef} />
    }
  )

  MenuItemImage.displayName = ITEM_IMAGE

  /* ---------------------------------------------------------------------------------------------- */

  /* -------------------------------------------------------------------------------------------------
   * MenuItemIcon
   * -----------------------------------------------------------------------------------------------*/

  const ITEM_ICON = 'MenuItemIcon'
  const MenuItemIcon = createStyledHOC(View, (props: MenuItemIconProps, forwardedRef) => {
    // filter out native-only props that shouldn't reach the DOM
    const rest: typeof props & {
      ios?: unknown
      android?: unknown
      androidIconName?: unknown
    } = { ...props }
    delete rest.ios
    delete rest.android
    delete rest.androidIconName
    return <View {...rest} ref={forwardedRef} />
  })

  MenuItemIcon.displayName = ITEM_ICON

  /* ---------------------------------------------------------------------------------------------- */

  /* -------------------------------------------------------------------------------------------------
   * MenuCheckboxItem
   * -----------------------------------------------------------------------------------------------*/

  const CHECKBOX_ITEM_NAME = 'MenuCheckboxItem'

  const MenuCheckboxItem = createStyledHOC(
    View,
    (props: ScopedProps<MenuCheckboxItemProps>, forwardedRef) => {
      const {
        checked = false,
        onCheckedChange,
        scope = MENU_CONTEXT,
        className,
        ...checkboxItemProps
      }: typeof props & { value?: unknown; onValueChange?: unknown } = props
      // Native menu state belongs to the platform adapter.
      delete checkboxItemProps.value
      delete checkboxItemProps.onValueChange
      return (
        <ItemIndicatorProvider scope={scope} checked={checked}>
          <MenuItem
            className={`is_${CHECKBOX_ITEM_NAME} ${className || ''}`.trim()}
            role={isWeb ? 'menuitemcheckbox' : 'checkbox'}
            aria-checked={isIndeterminate(checked) ? 'mixed' : checked}
            {...checkboxItemProps}
            scope={scope}
            ref={forwardedRef}
            data-state={getCheckedState(checked)}
            onSelect={composeEventHandlers(
              checkboxItemProps.onSelect,
              () => onCheckedChange?.(isIndeterminate(checked) ? true : !checked),
              { checkDefaultPrevented: false }
            )}
          />
        </ItemIndicatorProvider>
      )
    }
  )

  MenuCheckboxItem.displayName = CHECKBOX_ITEM_NAME
  /* -------------------------------------------------------------------------------------------------
   * MenuRadioGroup
   * -----------------------------------------------------------------------------------------------*/

  const RADIO_GROUP_NAME = 'MenuRadioGroup'

  const { Provider: RadioGroupProvider, useStyledContext: useRadioGroupContext } =
    createStyledContext<MenuRadioGroupProps>()

  const MenuRadioGroup = createStyledHOC(
    View,
    (props: ScopedProps<MenuRadioGroupProps>, forwardedRef) => {
      const {
        value,
        onValueChange,
        scope = MENU_CONTEXT,
        className,
        ...groupProps
      } = props
      const handleValueChange = useCallbackRef(onValueChange)
      return (
        <RadioGroupProvider scope={scope} value={value} onValueChange={handleValueChange}>
          <View
            {...(isWeb && { role: 'group' as const })}
            className={`is_${RADIO_GROUP_NAME} ${className || ''}`.trim()}
            {...groupProps}
            ref={forwardedRef}
          />
        </RadioGroupProvider>
      )
    }
  )

  MenuRadioGroup.displayName = RADIO_GROUP_NAME
  /* -------------------------------------------------------------------------------------------------
   * MenuRadioItem
   * -----------------------------------------------------------------------------------------------*/

  const RADIO_ITEM_NAME = 'MenuRadioItem'

  const MenuRadioItem = createStyledHOC(
    View,
    (props: ScopedProps<MenuRadioItemProps>, forwardedRef) => {
      const { value, scope = MENU_CONTEXT, className, ...radioItemProps } = props
      const context = useRadioGroupContext(scope)
      const checked = value === context.value
      if (radioItemProps.hidden) return null
      return (
        <ItemIndicatorProvider scope={scope} checked={checked}>
          <MenuItem
            className={`is_${RADIO_ITEM_NAME} ${className || ''}`.trim()}
            {...radioItemProps}
            scope={scope}
            aria-checked={checked}
            ref={forwardedRef}
            role={isWeb ? 'menuitemradio' : 'radio'}
            data-state={getCheckedState(checked)}
            onSelect={composeEventHandlers(
              radioItemProps.onSelect,
              () => context.onValueChange?.(value),
              { checkDefaultPrevented: false }
            )}
          />
        </ItemIndicatorProvider>
      )
    }
  )

  MenuRadioItem.displayName = RADIO_ITEM_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuItemIndicator
   * -----------------------------------------------------------------------------------------------*/

  const ITEM_INDICATOR_NAME = 'MenuItemIndicator'

  const { Provider: ItemIndicatorProvider, useStyledContext: useItemIndicatorContext } =
    createStyledContext<CheckboxContextValue>()

  const MenuItemIndicator = createStyledHOC(
    View,
    (props: ScopedProps<MenuItemIndicatorProps>, forwardedRef) => {
      const { scope = MENU_CONTEXT, className, forceMount, ...itemIndicatorProps } = props
      const indicatorContext = useItemIndicatorContext(scope)
      return (
        <Presence>
          {forceMount ||
          isIndeterminate(indicatorContext.checked) ||
          indicatorContext.checked === true ? (
            <View
              className={`is_${ITEM_INDICATOR_NAME} ${className || ''}`.trim()}
              render={isWeb ? htmlTemplates.span : htmlTemplates.span.type}
              {...itemIndicatorProps}
              ref={forwardedRef}
              data-state={getCheckedState(indicatorContext.checked)}
            />
          ) : null}
        </Presence>
      )
    }
  )

  MenuItemIndicator.displayName = ITEM_INDICATOR_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuArrow
   * -----------------------------------------------------------------------------------------------*/

  // TODO this wrapped a styled component but it cant flatten anyways so likely fine just need to check
  const MenuArrow = createRefComponent<ThestralUIElement, MenuArrowProps>(
    function MenuArrow(props, forwardedRef) {
      const { scope = MENU_CONTEXT, className, ...rest } = props
      return (
        <PopperPrimitive.PopperArrow
          scope={scope}
          className={`is_PopperArrow ${className || ''}`.trim()}
          {...rest}
          ref={forwardedRef}
        />
      )
    }
  )

  /* -------------------------------------------------------------------------------------------------
   * MenuSub
   * -----------------------------------------------------------------------------------------------*/

  const SUB_NAME = 'MenuSub'

  const { Provider: MenuSubProvider, useStyledContext: useMenuSubContext } =
    createStyledContext<MenuSubContextValue>()

  const MenuSub: React.FC<ScopedProps<MenuSubProps>> = (props) => {
    const isTouchDevice = useIsTouchDevice()
    const { scope = MENU_CONTEXT } = props
    const rootContext = useMenuRootContext(scope)

    // detect if this sub is nested inside another sub that opened to a side
    const parentPopperContext = PopperPrimitive.usePopperContext(scope)
    const parentSide = parentPopperContext.placement?.split('-')[0]
    const isNestedSubmenu = parentSide === 'left' || parentSide === 'right'

    // nested submenus inherit the parent's direction so they cascade
    // rather than flipping back on top of the grandparent
    const defaultPlacement = isTouchDevice
      ? 'bottom'
      : isNestedSubmenu
        ? (`${parentSide}-start` as any)
        : rootContext.dir === 'rtl'
          ? 'left-start'
          : 'right-start'
    const {
      children,
      open = false,
      onOpenChange,
      allowFlip: allowFlipProp = { padding: 10 },
      stayInFrame = { padding: 10 },
      placement = defaultPlacement,
      ...rest
    } = props

    // for nested submenus, flip to opposite side (never top/bottom which overlap parent)
    const allowFlip = React.useMemo(() => {
      if (!isNestedSubmenu || typeof allowFlipProp === 'boolean') return allowFlipProp
      if ((allowFlipProp as any).fallbackPlacements) return allowFlipProp

      const side = placement.split('-')[0]
      const align = placement.split('-')[1] || 'start'
      const otherAlign = align === 'start' ? 'end' : 'start'

      if (side === 'left' || side === 'right') {
        const oppositeSide = side === 'right' ? 'left' : 'right'
        return {
          ...(typeof allowFlipProp === 'object' ? allowFlipProp : {}),
          fallbackPlacements: [
            `${side}-${otherAlign}`,
            `${oppositeSide}-${align}`,
            `${oppositeSide}-${otherAlign}`,
          ] as any,
        }
      }

      return allowFlipProp
    }, [isNestedSubmenu, allowFlipProp, placement])

    const parentMenuContext = useMenuContext(scope)
    const [trigger, setTrigger] = React.useState<MenuSubTriggerElement | null>(null)
    const [content, setContent] = React.useState<MenuContentElement | null>(null)
    const handleOpenChange = useCallbackRef(onOpenChange)

    const [keyboardClose, requestKeyboardClose] = React.useReducer(
      (n: number) => n + 1,
      0
    )
    const handledClose = React.useRef(0)
    const closeFromKeyboard = useCallbackRef(() => {
      if (isWeb) requestKeyboardClose()
      handleOpenChange(false)
      if (!isWeb) trigger?.focus()
    })
    React.useLayoutEffect(() => {
      if (handledClose.current === keyboardClose) return
      handledClose.current = keyboardClose
      // The owner can reject a close. Returning focus before its decision
      // would leave a still-open submenu without a keyboard target.
      if (!open && parentMenuContext.open) {
        const options = { preventScroll: true, focusVisible: true }
        ;(trigger as HTMLElement | null)?.focus(options)
      }
    }, [keyboardClose, open, parentMenuContext.open, trigger])

    // Prevent the parent menu from reopening with open submenus.
    React.useEffect(() => {
      if (!parentMenuContext.open && open) handleOpenChange(false)
    }, [parentMenuContext.open, open, handleOpenChange])

    return (
      <PopperPrimitive.Popper
        open={open}
        placement={placement}
        allowFlip={allowFlip}
        stayInFrame={stayInFrame}
        {...(isWeb && { resize: true })}
        {...rest}
        scope={scope}
      >
        <MenuProvider
          scope={scope}
          open={open}
          onOpenChange={handleOpenChange}
          content={content}
          onContentChange={setContent}
        >
          <MenuSubProvider
            scope={scope}
            contentId={useId()}
            triggerId={useId()}
            trigger={trigger}
            onTriggerChange={setTrigger}
            closeFromKeyboard={closeFromKeyboard}
          >
            {children}
          </MenuSubProvider>
        </MenuProvider>
      </PopperPrimitive.Popper>
    )
  }

  MenuSub.displayName = SUB_NAME
  /* -------------------------------------------------------------------------------------------------
   * MenuSubTrigger
   * -----------------------------------------------------------------------------------------------*/

  const SUB_TRIGGER_NAME = 'MenuSubTrigger'

  const MenuSubTrigger = createRefComponent<
    ThestralUIElement,
    ScopedProps<MenuSubTriggerProps>
  >((props, forwardedRef) => {
    const scope = props.scope || MENU_CONTEXT
    const context = useMenuContext(scope)
    const rootContext = useMenuRootContext(scope)
    const subContext = useMenuSubContext(scope)
    const contentContext = useMenuContentContext(scope)
    const popperContext = PopperPrimitive.usePopperContext(scope)
    const openTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
    const { pointerGraceTimerRef, onPointerGraceIntentChange } = contentContext
    const { onSelect, ...triggerProps } = props as typeof props & {
      onSelect?: (event: Event) => void
    }
    function select() {
      if (!onSelect) return true
      const event = new Event(ITEM_SELECT, { cancelable: true })
      Object.defineProperty(event, 'target', { value: subContext.trigger })
      onSelect(event)
      return !event.defaultPrevented
    }

    // keyboard navigation follows text direction, not placement side
    // ArrowRight always opens, ArrowLeft always closes (flipped only for RTL)
    const effectiveDir: Direction = rootContext.dir

    const clearOpenTimer = React.useCallback(() => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current)
      openTimerRef.current = null
    }, [])

    React.useEffect(() => {
      if (isWeb && (props.disabled || !rootContext.open)) clearOpenTimer()
      return clearOpenTimer
    }, [clearOpenTimer, props.disabled, rootContext.open])

    // A grace period belongs to the trigger that created it. An unrelated
    // sibling may disappear while the pointer is crossing the panel.
    const ownedGraceTimer = React.useRef<number | null>(null)
    React.useEffect(() => {
      return () => {
        if (ownedGraceTimer.current !== pointerGraceTimerRef.current) return
        clearTimeout(pointerGraceTimerRef.current)
        onPointerGraceIntentChange(null)
      }
    }, [pointerGraceTimerRef, onPointerGraceIntentChange])

    return (
      <MenuAnchor
        className={`is_${SUB_TRIGGER_NAME}`}
        asChild="except-style"
        scope={scope}
      >
        <MenuItemImpl
          id={subContext.triggerId}
          aria-haspopup="menu"
          aria-expanded={context.open}
          aria-controls={subContext.contentId}
          data-state={getOpenState(context.open)}
          {...triggerProps}
          {...(!isWeb && {
            children: wrapChildrenInText(MenuItemTitle, {
              children: triggerProps.children,
            }),
          })}
          ref={composeRefs(forwardedRef, subContext.onTriggerChange)}
          // This is redundant for mouse users but we cannot determine pointer type from
          // click event and we cannot use pointerup event (see git history for reasons why)
          onPress={(event) => {
            props.onPress?.(event)
            if (props.disabled || event.defaultPrevented || !select()) return
            /**
             * We manually focus because iOS Safari doesn't always focus on click (e.g. buttons)
             * and we rely heavily on `onFocusOutside` for submenus to close when switching
             * between separate submenus.
             */
            if (isWeb) {
              subContext.trigger?.focus()
            }
            if (!context.open) context.onOpenChange(true)
          }}
          onPointerMove={composeEventHandlers(
            props.onPointerMove,
            whenMouse((event: React.PointerEvent<Element>) => {
              contentContext.onItemEnter(event)
              if (event.defaultPrevented) return
              if (!props.disabled && !context.open && !openTimerRef.current) {
                contentContext.onPointerGraceIntentChange(null)
                openTimerRef.current = setTimeout(() => {
                  context.onOpenChange(true)
                  clearOpenTimer()
                }, 100)
              }
            })
          )}
          onPointerLeave={composeEventHandlers(props.onPointerLeave, (eventIn) => {
            const event = eventIn as any as React.PointerEvent

            clearOpenTimer()
            // Native hosts can have bounding boxes without any DOM dataset.
            // Pointer grace triangles apply only to browser hover menus.
            if (!isWeb) return

            // Moving diagonally toward the submenu should keep it open. Use the
            // measured bounds when available and estimate them from the trigger
            // while the submenu is mounting.
            const content = context.content as HTMLElement | null
            // A single pointer event can cross directly into the portal. The
            // last move on the trigger then describes the approach to the
            // trigger, not the direction in which the pointer just left it.
            const destination = event.relatedTarget as Node | null
            if (destination?.nodeType && content?.contains(destination)) {
              contentContext.onPointerGraceIntentChange(null)
              event.preventDefault()
              return
            }
            const rect = content?.getBoundingClientRect()
            let side: Side
            let near: number
            let far: number
            let top: number
            let bottom: number
            if (rect && content) {
              side = (content.dataset.side ||
                content.querySelector<HTMLElement>('[data-side]')?.dataset.side ||
                'right') as Side
              const vertical = side === 'top' || side === 'bottom'
              const forward = side === 'right' || side === 'bottom'
              const start = vertical ? rect.top : rect.left
              const end = vertical ? rect.bottom : rect.right
              near = forward ? start : end
              far = forward ? end : start
              top = vertical ? rect.left : rect.top
              bottom = vertical ? rect.right : rect.bottom
            } else if (isWeb && subContext.trigger) {
              const trigger = (
                subContext.trigger as unknown as HTMLElement
              ).getBoundingClientRect()
              if (!trigger) return
              const placement = popperContext.placement?.split('-')[0]
              side =
                placement === 'left' ||
                placement === 'right' ||
                placement === 'top' ||
                placement === 'bottom'
                  ? placement
                  : rootContext.dir === 'rtl'
                    ? 'left'
                    : 'right'
              const vertical = side === 'top' || side === 'bottom'
              const forward = side === 'right' || side === 'bottom'
              near = forward
                ? (vertical ? trigger.bottom : trigger.right) + 4
                : (vertical ? trigger.top : trigger.left) - 4
              far = near + (forward ? 200 : -200)
              top = (vertical ? trigger.left : trigger.top) - 50
              bottom = (vertical ? trigger.right : trigger.bottom) + 50
            } else {
              contentContext.onTriggerLeave(event)
              if (!event.defaultPrevented) contentContext.onPointerGraceIntentChange(null)
              return
            }

            const vertical = side === 'top' || side === 'bottom'
            const point = (axis: number, cross: number) =>
              vertical ? { x: cross, y: axis } : { x: axis, y: cross }
            const origin =
              (vertical ? event.clientY : event.clientX) +
              (side === 'right' || side === 'bottom' ? -5 : 5)
            contentContext.onPointerGraceIntentChange({
              side,
              area: [
                point(origin, vertical ? event.clientX : event.clientY),
                point(near, top),
                point(far, top),
                point(far, bottom),
                point(near, bottom),
              ],
            })
            clearTimeout(pointerGraceTimerRef.current)
            ownedGraceTimer.current = pointerGraceTimerRef.current = window.setTimeout(
              () => contentContext.onPointerGraceIntentChange(null),
              300
            )
          })}
          {...(isWeb
            ? {
                onKeyDown: composeEventHandlers(props.onKeyDown, (event) => {
                  const isTypingAhead = contentContext.searchRef.current !== ''
                  if (props.disabled || (isTypingAhead && event.key === ' ')) return
                  // use effectiveDir so arrow keys match the submenu's actual position
                  // (e.g., ArrowLeft opens a left-side submenu)
                  const willOpen = SUB_OPEN_KEYS[effectiveDir].includes(event.key)
                  if (willOpen) {
                    if (!select()) return
                    // if submenu is already open (e.g., opened via hover), focus the first item
                    if (context.open && context.content) {
                      // find and focus the first focusable item in the submenu
                      const contentEl = context.content as unknown as HTMLElement
                      const firstItem = Array.from(
                        contentEl.querySelectorAll<HTMLElement>(
                          '[role^="menuitem"]:not([data-disabled])'
                        )
                      ).find(isVisibleCommand)
                      if (firstItem) {
                        firstItem.focus({ focusVisible: true })
                        event.preventDefault()
                        return
                      }
                    }

                    // set the popper reference for keyboard-only open
                    // (normally set on mouseEnter, see PopperAnchor)
                    const triggerEl = event.currentTarget as HTMLElement
                    popperContext.refs?.setReference(triggerEl)

                    context.onOpenChange(true)
                    // force popper to recalculate position after render
                    requestAnimationFrame(() => {
                      popperContext.update?.()
                    })
                    // The trigger may hold focus if opened via pointer interaction
                    // so we ensure content is given focus again when switching to keyboard.
                    // use focusVisible: true since this is keyboard navigation
                    context.content?.focus({ focusVisible: true })
                    // prevent window from scrolling
                    event.preventDefault()
                  }
                }),
              }
            : null)}
        />
      </MenuAnchor>
    )
  })

  MenuSubTrigger.displayName = SUB_TRIGGER_NAME

  /* -------------------------------------------------------------------------------------------------
   * MenuSubContent
   * -----------------------------------------------------------------------------------------------*/

  const SUB_CONTENT_NAME = 'MenuSubContent'

  const MenuSubContentFrame = styled(PopperPrimitive.PopperContentFrame, {
    displayName: SUB_CONTENT_NAME,
  })

  const MenuSubContent = createStyledHOC(
    MenuSubContentFrame,
    (props: ScopedProps<MenuSubContentProps>, forwardedRef) => {
      const scope = props.scope || MENU_CONTEXT
      const portalContext = usePortalContext(scope)
      const { forceMount = portalContext.forceMount, ...subContentProps } = props
      const context = useMenuContext(scope)
      const rootContext = useMenuRootContext(scope)
      const subContext = useMenuSubContext(scope)
      const popperContext = PopperPrimitive.usePopperContext(scope)
      const ref = React.useRef<MenuSubContentElement>(null)
      const composedRefs = useComposedRefs(forwardedRef, ref)
      if (!(rootContext.open && context.open) && !forceMount && !portalContext.portaled)
        return null

      // determine side from actual placement, not just RTL direction
      // placement like "left-start" or "right-end" - extract the side
      const placementSide = popperContext.placement?.split('-')[0] as
        | 'left'
        | 'right'
        | 'top'
        | 'bottom'
        | undefined
      const dataSide: Side =
        (isWeb && placementSide) || placementSide === 'left' || placementSide === 'right'
          ? placementSide
          : rootContext.dir === 'rtl'
            ? 'left'
            : 'right'

      // keyboard navigation follows text direction, not placement side
      const effectiveDir: Direction = rootContext.dir

      return (
        <Collection.Provider scope={scope}>
          <Collection.Slot scope={scope}>
            <MenuContentImpl
              id={subContext.contentId}
              aria-labelledby={subContext.triggerId}
              // A measured submenu can be shorter than its list of actions,
              // even when the caller did not supply a separate ScrollView.
              {...(isWeb && { overflowY: 'auto' as const })}
              {...subContentProps}
              ref={composedRefs}
              data-side={dataSide}
              disableOutsidePointerEvents={false}
              // A portaled submenu sits outside the root's allowed DOM
              // range. Register its content with the same document lock.
              disableOutsideScroll={
                isWeb && rootContext.modal && rootContext.open && context.open
              }
              trapFocus={false}
              onOpenAutoFocus={(event) => {
                // when opening a submenu, focus content for keyboard users only
                if (rootContext.isUsingKeyboardRef.current) {
                  // scope query to this submenu's subtree so nested submenus
                  // don't accidentally focus a sibling/parent submenu content
                  const root = ref.current as unknown as HTMLElement
                  const content = root?.querySelector?.(
                    '[data-thestralui-menu-content]'
                  ) as HTMLElement | null
                  ;(content || root)?.focus({ preventScroll: true })
                }
                event.cancel()
              }}
              // The menu might close because of focusing another menu item in the parent menu. We
              // don't want it to refocus the trigger in that case so we handle trigger focus ourselves.
              onCloseAutoFocus={(event) => event.cancel()}
              onFocusOutside={composeEventHandlers(props.onFocusOutside, (event) => {
                // We prevent closing when the trigger is focused to avoid triggering a re-open animation
                // on pointer interaction.
                if (isWeb) {
                  if (event.event?.target === subContext.trigger) event.cancel()
                } else if (event.event?.target !== subContext.trigger)
                  context.onOpenChange(false)
              })}
              {...(isWeb && {
                onDismiss: (event) => {
                  if (event.reason === 'focus-out') context.onOpenChange(false)
                },
              })}
              onEscapeKeyDown={composeEventHandlers(props.onEscapeKeyDown, (event) => {
                subContext.closeFromKeyboard()
                // we close the submenu ourselves, so veto the layer's dismiss
                event.cancel()
                // and still ensure escape doesn't exit fullscreen (cancel no
                // longer touches the native event)
                event.event?.preventDefault?.()
              })}
              {...(isWeb
                ? {
                    onKeyDown: composeEventHandlers(props.onKeyDown, (event) => {
                      // Submenu key events bubble through portals. We only care about keys in this menu.
                      const isKeyDownInside = event.currentTarget.contains(
                        event.target as HTMLElement
                      )
                      // use effectiveDir so arrow keys match the submenu's actual position
                      // (e.g., ArrowRight closes a left-side submenu)
                      const isCloseKey = SUB_CLOSE_KEYS[effectiveDir].includes(event.key)
                      if (isKeyDownInside && isCloseKey) {
                        subContext.closeFromKeyboard()
                        // prevent window from scrolling
                        event.preventDefault()
                      }
                    }),
                  }
                : null)}
            />
          </Collection.Slot>
        </Collection.Provider>
      )
    }
  )

  MenuSubContent.displayName = SUB_CONTENT_NAME

  const Anchor = MenuAnchor
  const Portal = MenuPortal
  const Content = MenuContent
  const GroupLabel = React.createContext<((name: string | undefined) => void) | null>(
    null
  )
  const Group = createStyledHOC(View, (props: MenuGroupProps, ref) => {
    const [label, setLabel] = React.useState<string>()
    return (
      <GroupLabel.Provider value={setLabel}>
        <View
          role="group"
          {...(label && !props.accessibilityLabel && { 'aria-label': label })}
          {...props}
          ref={ref}
        />
      </GroupLabel.Provider>
    )
  })
  Group.displayName = 'MenuGroup'
  const Label = createStyledHOC(Text, ({ textValue, ...props }: MenuLabelProps, ref) => {
    const publish = React.useContext(GroupLabel)
    const label =
      textValue ??
      props['aria-label'] ??
      props.accessibilityLabel ??
      React.Children.toArray(props.children)
        .filter((node) => typeof node === 'string' || typeof node === 'number')
        .join('')
    React.useLayoutEffect(() => {
      if (!publish || !label) return
      publish(label)
      return () => publish(undefined)
    }, [publish, label])
    return (
      <Text
        {...(!isWeb && { flexShrink: 1, minWidth: 0, color: 'color' })}
        {...props}
        ref={ref}
      />
    )
  })
  Label.displayName = 'MenuLabel'
  const Item = MenuItem
  const CheckboxItem = MenuCheckboxItem
  const RadioGroup = MenuRadioGroup
  const RadioItem = MenuRadioItem
  const ItemIndicator = MenuItemIndicator
  const Separator = createStyledHOC(View, (props: MenuSeparatorProps, ref) => {
    return <View role="separator" aria-orientation="horizontal" {...props} ref={ref} />
  })
  Separator.displayName = 'MenuSeparator'
  const Arrow = MenuArrow
  const Sub = MenuSub
  const SubTrigger = MenuSubTrigger
  const SubContent = MenuSubContent
  const ItemTitle = MenuItemTitle
  const ItemSubtitle = MenuItemSubTitle
  const ItemImage = MenuItemImage
  const ItemIcon = MenuItemIcon

  const Menu = withStaticProperties(MenuComp, {
    Anchor,
    Portal,
    Content,
    Group,
    Label,
    Item,
    CheckboxItem,
    RadioGroup,
    RadioItem,
    ItemIndicator,
    Separator,
    Arrow,
    Sub,
    SubTrigger,
    SubContent,
    ItemTitle,
    ItemSubtitle,
    ItemImage,
    ItemIcon,
  })

  return {
    Menu,
  }
}

/* -----------------------------------------------------------------------------------------------*/

function getOpenState(open: boolean) {
  return open ? 'open' : 'closed'
}

function isIndeterminate(checked?: CheckedState): checked is 'indeterminate' {
  return checked === 'indeterminate'
}

function getCheckedState(checked: CheckedState) {
  return isIndeterminate(checked) ? 'indeterminate' : checked ? 'checked' : 'unchecked'
}

function focusFirst(
  candidates: HTMLElement[],
  options: FocusOptions & { focusVisible?: boolean }
) {
  const owner = candidates[0]?.ownerDocument
  if (!owner) return
  const PREVIOUSLY_FOCUSED_ELEMENT = owner.activeElement
  for (const candidate of candidates) {
    // if focus is already where we want to go, we don't want to keep going through the candidates
    if (candidate === PREVIOUSLY_FOCUSED_ELEMENT) return
    candidate.focus(options)
    if (owner.activeElement !== PREVIOUSLY_FOCUSED_ELEMENT) return
  }
}

function isVisibleCommand(node: HTMLElement) {
  if (node.closest('[inert],[hidden],[aria-hidden="true"],[aria-disabled="true"]'))
    return false
  return node.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true }) ?? true
}

function isUsableCommand(
  item: ItemData & { ref: React.RefObject<MenuItemElement | undefined> }
) {
  const node = item.ref.current as HTMLElement | undefined
  return !item.disabled && !!node && isVisibleCommand(node)
}

// Keep duplicate labels distinct, and use live text for items whose children
// update independently of the menu (for example after a language change).
function getNextMatch<
  T extends ItemData & { ref: React.RefObject<MenuItemElement | undefined> },
>(items: T[], search: string, current: number) {
  const chars = Array.from(search)
  const cycle = chars.every((char) => char === chars[0])
  const prefix = (cycle ? chars[0] : search).toLowerCase()
  const start = current < 0 ? 0 : cycle ? current + 1 : current
  for (let offset = 0; offset < items.length; offset++) {
    const index = (start + offset) % items.length
    const item = items[index]
    const node = item.ref.current as HTMLElement | undefined
    const label = item.textValue ?? node?.textContent?.trim()
    if (label?.toLowerCase().startsWith(prefix))
      return index === current ? undefined : item
  }
}

// Determine if a point is inside of a polygon.
// Based on https://github.com/substack/point-in-polygon
function isPointInPolygon(point: Point, polygon: Polygon) {
  const { x, y } = point
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x
    const yi = polygon[i].y
    const xj = polygon[j].x
    const yj = polygon[j].y

    // prettier-ignore
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }

  return inside
}

function isPointerInGraceArea(event: React.PointerEvent, area?: Polygon) {
  if (!area) return false
  const cursorPos = { x: event.clientX, y: event.clientY }
  return isPointInPolygon(cursorPos, area)
}

export type {
  MenuAnchorProps,
  MenuArrowProps,
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuGroupProps,
  MenuItemIconProps,
  MenuItemIndicatorProps,
  MenuItemProps,
  MenuItemSubTitleProps,
  MenuItemTitleProps,
  MenuLabelProps,
  MenuPortalProps,
  MenuBaseProps as MenuProps,
  MenuRadioGroupProps,
  MenuRadioItemProps,
  MenuSeparatorProps,
  MenuSubTriggerProps,
}
