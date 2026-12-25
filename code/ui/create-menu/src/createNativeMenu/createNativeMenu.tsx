/**
 * createNativeMenu - native menu implementation for React Native
 *
 * Web: returns empty stub components (withNativeMenu uses the web components instead)
 * Native: lazily resolves the registered adapter at render time.
 */

import {
  getNativeMenuAdapter,
  requireNativeMenu,
  NativeMenuContext,
  unstable_claimExternalPressOwnership,
  unstable_releaseExternalPressOwnership,
} from '@thestralui/native'
import { isWeb, withStaticProperties, isIos, useThemeScheme } from '@thestralui/web'
import { useDirection } from '@thestralui/use-direction'
import type { FC } from 'react'
import React from 'react'
import { materialContextMenu } from './materialContextMenu'
import { uiKitMenu } from './uiKitMenu'
import type {
  ContextMenuPreviewProps,
  NativeContextMenuAuxiliaryProps,
  NativeMenuArrowProps,
  NativeMenuCheckboxItemProps,
  NativeMenuContentProps,
  NativeMenuGroupProps,
  NativeMenuItemIconProps,
  NativeMenuItemImageProps,
  NativeMenuItemIndicatorProps,
  NativeMenuItemProps,
  NativeMenuItemSubtitleProps,
  NativeMenuItemTitleProps,
  NativeMenuLabelProps,
  NativeMenuProps,
  NativeMenuSeparatorProps,
  NativeMenuSubContentProps,
  NativeMenuSubProps,
  NativeMenuSubTriggerProps,
  MenuTriggerProps,
} from './createNativeMenuTypes'

// native menu modules share this compound-component shape
type NativeMenuModule = {
  Root: FC<Record<string, unknown>>
  Trigger: FC<MenuTriggerProps>
  Content: FC<NativeMenuContentProps>
  Item: FC<NativeMenuItemProps>
  ItemTitle: FC<NativeMenuItemTitleProps>
  ItemSubtitle: FC<NativeMenuItemSubtitleProps>
  ItemIcon: FC<NativeMenuItemIconProps>
  ItemImage: FC<NativeMenuItemImageProps>
  ItemIndicator: FC<NativeMenuItemIndicatorProps>
  Group: FC<NativeMenuGroupProps>
  Label: FC<NativeMenuLabelProps>
  Separator: FC<NativeMenuSeparatorProps>
  Sub: FC<NativeMenuSubProps>
  SubTrigger: FC<NativeMenuSubTriggerProps>
  SubContent: FC<NativeMenuSubContentProps>
  CheckboxItem: FC<NativeMenuCheckboxItemProps>
  Preview: FC<ContextMenuPreviewProps>
  Auxiliary: FC<NativeContextMenuAuxiliaryProps>
}

// component types we recognize via displayName matching
type MappedComponentType =
  | 'SubContent'
  | 'SubTrigger'
  | 'Content'
  | 'Sub'
  | 'Group'
  | 'Item'
  | 'ItemTitle'
  | 'ItemSubtitle'
  | 'ItemIcon'
  | 'ItemImage'
  | 'ItemIndicator'
  | 'Label'
  | 'Separator'
  | 'CheckboxItem'
  | 'Preview'
  | 'Auxiliary'

const MAPPED_TYPES: MappedComponentType[] = [
  'SubContent',
  'SubTrigger',
  'Content',
  'Sub',
  'Group',
  'Item',
  'ItemTitle',
  'ItemSubtitle',
  'ItemIcon',
  'ItemImage',
  'ItemIndicator',
  'Label',
  'Separator',
  'CheckboxItem',
  'Preview',
  'Auxiliary',
]

// types whose children get recursively transformed
const CONTAINER_TYPES: MappedComponentType[] = [
  'SubContent',
  'SubTrigger',
  'Content',
  'Sub',
  'Group',
  'Item',
]

type ComponentMap = Pick<NativeMenuModule, MappedComponentType>

type TriggerPressBoundaryHandlers = {
  claim(debugName?: string | null): void
  release(debugName?: string | null): void
  resolveParts(element: React.ReactElement): React.ReactNode
}

export type NativeMenuComponents = {
  Menu: FC<NativeMenuProps> & {
    Trigger: FC<MenuTriggerProps>
    Content: FC<NativeMenuContentProps>
    Item: FC<NativeMenuItemProps>
    ItemTitle: FC<NativeMenuItemTitleProps>
    ItemSubtitle: FC<NativeMenuItemSubtitleProps>
    SubTrigger: FC<NativeMenuSubTriggerProps>
    Group: FC<NativeMenuGroupProps>
    ItemIcon: FC<NativeMenuItemIconProps>
    Separator: FC<NativeMenuSeparatorProps>
    CheckboxItem: FC<NativeMenuCheckboxItemProps>
    ItemIndicator: FC<NativeMenuItemIndicatorProps>
    ItemImage: FC<NativeMenuItemImageProps>
    Label: FC<NativeMenuLabelProps>
    Arrow: FC<NativeMenuArrowProps>
    Sub: FC<NativeMenuSubProps>
    SubContent: FC<NativeMenuSubContentProps>
    Preview: FC<ContextMenuPreviewProps>
    Portal: FC<{ children: React.ReactNode }>
    RadioGroup: FC<{ children: React.ReactNode }>
    RadioItem: FC<{ children: React.ReactNode }>
    Auxiliary: FC<NativeContextMenuAuxiliaryProps>
  }
}

// shared helpers (stateless, no need to recreate per call)

function getComponentType(displayName: string): MappedComponentType | null {
  for (const type of MAPPED_TYPES) {
    if (
      displayName === type ||
      displayName === `Menu${type}` ||
      displayName === `ContextMenu${type}` ||
      displayName.includes(`(${type})`)
    ) {
      return type
    }
  }
  return null
}

// A named styled part still declares its base component in staticConfig.
function partName(type: unknown): string {
  const component = type as {
    displayName?: string
    staticConfig?: { Component?: unknown }
  }
  const base = component.staticConfig?.Component
  return base && base !== type
    ? partName(base) || component.displayName || ''
    : component.displayName || ''
}

// Opaque components may use hooks and context to decide which commands to
// expose. Let React render them, then collect only their mounted menu parts.
type RegisterPart = (key: string, part: React.ReactElement | null) => void
const PartContext = React.createContext<RegisterPart | null>(null)
const PartSource = React.memo(function PartSource({
  source,
  register,
}: {
  source: React.ReactElement
  register: (
    source: React.ReactElement,
    key: string,
    part: React.ReactElement | null
  ) => void
}) {
  const publish = React.useCallback<RegisterPart>(
    (key, part) => register(source, key, part),
    [register, source]
  )
  return <PartContext.Provider value={publish}>{source}</PartContext.Provider>
})

function isPortalLike(displayName: string): boolean {
  return displayName === 'Portal' || displayName.includes('Portal')
}

function isTriggerLike(displayName: string): boolean {
  return displayName === 'Trigger' || displayName.includes('(Trigger)')
}

function menuTrigger(children: React.ReactNode): MenuTriggerProps | undefined {
  for (const child of React.Children.toArray(children)) {
    if (!React.isValidElement<MenuTriggerProps>(child)) continue
    const name = partName(child.type)
    if (isTriggerLike(name)) return child.props
    if (
      child.type === React.Fragment ||
      isPortalLike(name) ||
      name.includes('ScrollView')
    ) {
      const trigger = menuTrigger(child.props.children)
      if (trigger) return trigger
    }
  }
}

// Each mounted menu owns one press token. Only the trigger callbacks and
// lifecycle cleanup may claim or release it, never model construction.
function createTriggerBoundary() {
  let owner: object | null = null
  const release = (debugName?: string | null) => {
    if (!owner) return
    unstable_releaseExternalPressOwnership(owner, debugName)
    owner = null
  }
  const claim = (debugName?: string | null) => {
    release(debugName)
    owner = unstable_claimExternalPressOwnership(debugName)
  }
  return { claim, release }
}

function composeHandlers<T extends (...args: any[]) => void>(first?: T, second?: T) {
  return (...args: Parameters<T>) => {
    first?.(...args)
    second?.(...args)
  }
}

function getTriggerDebugName(
  menuType: 'ContextMenu' | 'Menu',
  props: Record<string, any>
) {
  const childProps =
    React.isValidElement(props.children) && props.children.props
      ? (props.children.props as Record<string, any>)
      : null

  const prefix = menuType === 'ContextMenu' ? 'ContextMenuTrigger' : 'MenuTrigger'
  const detail =
    childProps?.testID ??
    childProps?.accessibilityLabel ??
    (typeof props.textValue === 'string' ? props.textValue : null)

  return [prefix, detail].filter(Boolean).join(':') || prefix
}

// web never renders these stubs, but withNativeMenu requires their component shape
const emptyStub = (() => null) as FC<any>

function createWebStubs(): NativeMenuComponents {
  return {
    Menu: withStaticProperties(emptyStub as FC<NativeMenuProps>, {
      Trigger: emptyStub as FC<MenuTriggerProps>,
      Content: emptyStub as FC<NativeMenuContentProps>,
      Item: emptyStub as FC<NativeMenuItemProps>,
      ItemTitle: emptyStub as FC<NativeMenuItemTitleProps>,
      ItemSubtitle: emptyStub as FC<NativeMenuItemSubtitleProps>,
      SubTrigger: emptyStub as FC<NativeMenuSubTriggerProps>,
      Group: emptyStub as FC<NativeMenuGroupProps>,
      ItemIcon: emptyStub as FC<NativeMenuItemIconProps>,
      Separator: emptyStub as FC<NativeMenuSeparatorProps>,
      CheckboxItem: emptyStub as FC<NativeMenuCheckboxItemProps>,
      ItemIndicator: emptyStub as FC<NativeMenuItemIndicatorProps>,
      ItemImage: emptyStub as FC<NativeMenuItemImageProps>,
      Label: emptyStub as FC<NativeMenuLabelProps>,
      Arrow: emptyStub as FC<NativeMenuArrowProps>,
      Sub: emptyStub as FC<NativeMenuSubProps>,
      SubContent: emptyStub as FC<NativeMenuSubContentProps>,
      Preview: emptyStub as FC<ContextMenuPreviewProps>,
      Portal: emptyStub as FC<{ children: React.ReactNode }>,
      RadioGroup: emptyStub as FC<{ children: React.ReactNode }>,
      RadioItem: emptyStub as FC<{ children: React.ReactNode }>,
      Auxiliary: emptyStub as FC<NativeContextMenuAuxiliaryProps>,
    }),
  }
}

export const createNativeMenu = (
  MenuType: 'ContextMenu' | 'Menu'
): NativeMenuComponents => {
  if (process.env.THESTRALUI_TARGET === 'web' || isWeb) {
    return createWebStubs()
  }

  // ===========================================
  // native implementation lazily resolves the registered adapter
  // ===========================================

  const isContextMenu = MenuType === 'ContextMenu'
  const isAndroid = !isIos && !isWeb

  // cached after first successful resolve
  let resolved: { menu: NativeMenuModule; componentMap: ComponentMap } | null = null

  function resolve(): typeof resolved {
    if (resolved) return resolved
    const registered = requireNativeMenu(isContextMenu ? 'ContextMenuRoot' : 'Menu')
    if (!registered) return null
    const menu = ((isContextMenu && materialContextMenu()) ||
      registered) as NativeMenuModule
    resolved = {
      menu,
      componentMap: {
        SubContent: menu.SubContent,
        SubTrigger: menu.SubTrigger,
        Content: menu.Content,
        Sub: menu.Sub,
        Group: menu.Group,
        Item: menu.Item,
        ItemTitle: menu.ItemTitle,
        ItemSubtitle: menu.ItemSubtitle,
        ItemIcon: menu.ItemIcon,
        ItemImage: menu.ItemImage,
        ItemIndicator: menu.ItemIndicator,
        Label: menu.Label,
        Separator: menu.Separator,
        CheckboxItem: menu.CheckboxItem,
        Preview: menu.Preview,
        Auxiliary: menu.Auxiliary,
      },
    }
    return resolved
  }

  type RadioContext = {
    value?: string
    onValueChange?: (value: string) => void
  }

  // Zeego dispatches only one of onSelect and onValueChange. Normalize that
  // single callback at the adapter boundary so controlled choices still update.
  function choiceProps(
    props: Record<string, any>,
    value: unknown,
    change?: (next: string, previous: string) => void
  ) {
    if (getNativeMenuAdapter()?.name !== 'zeego') return { value, onValueChange: change }
    const current = value === true ? 'on' : value === false ? 'off' : String(value)
    return {
      value,
      shouldDismissMenuOnSelect: !props.preventCloseOnSelect,
      onSelect: () => {
        props.onSelect?.(new Event('menu.itemSelect', { cancelable: true }))
        change?.(current === 'on' ? 'off' : 'on', current)
      },
    }
  }

  // transform ThestralUI menu children into the registered adapter's components
  function transformChildren(
    menu: NativeMenuModule,
    map: ComponentMap,
    children: React.ReactNode,
    shouldReverseOnIos = false,
    triggerBoundaryHandlers?: TriggerPressBoundaryHandlers,
    radioContext?: RadioContext
  ): React.ReactNode {
    const result: React.ReactNode[] = []

    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) {
        result.push(child)
        return
      }

      const displayName = partName(child.type)
      const props = child.props as Record<string, any>

      // flatten portal wrappers
      if (child.type === React.Fragment || isPortalLike(displayName)) {
        const inner = transformChildren(
          menu,
          map,
          props.children as React.ReactNode,
          false,
          triggerBoundaryHandlers,
          radioContext
        )
        React.Children.forEach(inner, (c) => result.push(c))
        return
      }

      // flatten ScrollView so the adapter can inspect every menu item
      if (displayName.includes('ScrollView')) {
        const inner = transformChildren(
          menu,
          map,
          props.children as React.ReactNode,
          false,
          triggerBoundaryHandlers,
          radioContext
        )
        React.Children.forEach(inner, (c) => result.push(c))
        return
      }

      if (isTriggerLike(displayName)) {
        const debugName = getTriggerDebugName(MenuType, props)
        const claim = () => triggerBoundaryHandlers?.claim(debugName)
        const release = () => triggerBoundaryHandlers?.release(debugName)
        const { children: triggerChildren, ...triggerProps } = props

        const forwarded: Record<string, any> = {
          ...triggerProps,
          key: child.key,
          onTouchStart: composeHandlers(claim, props.onTouchStart),
          onTouchEnd: composeHandlers(props.onTouchEnd, release),
          onTouchCancel: composeHandlers(props.onTouchCancel, release),
          onResponderGrant: composeHandlers(claim, props.onResponderGrant),
          onResponderRelease: composeHandlers(props.onResponderRelease, release),
          onResponderTerminate: composeHandlers(props.onResponderTerminate, release),
          onPressIn: composeHandlers(claim, props.onPressIn),
          onPressOut: composeHandlers(props.onPressOut, release),
        }
        if (
          getNativeMenuAdapter()?.name === 'zeego' &&
          props.asChild &&
          React.isValidElement<Record<string, any>>(triggerChildren)
        ) {
          const own = triggerChildren.props
          // Zeego passes these props to cloneElement, which replaces the
          // child's props. Merge the two layers before handing them off.
          forwarded.style = [own.style, props.style]
          for (const key of Object.keys(forwarded)) {
            if (
              /^on[A-Z]/.test(key) &&
              typeof own[key] === 'function' &&
              typeof forwarded[key] === 'function'
            ) {
              forwarded[key] = composeHandlers(forwarded[key], own[key])
            }
          }
        }
        result.push(
          React.createElement(
            menu.Trigger,
            forwarded as MenuTriggerProps,
            triggerChildren
          )
        )
        return
      }

      // RadioGroup: render as an adapter Group and pipe value/onValueChange
      // down to any RadioItem descendants via radioContext
      if (displayName.includes('RadioGroup')) {
        const {
          value: rgValue,
          onValueChange: rgOnValueChange,
          children: rgChildren,
          ...rest
        } = props as Record<string, any>

        result.push(
          React.createElement(
            menu.Group,
            { ...rest, key: child.key } as any,
            transformChildren(
              menu,
              map,
              rgChildren as React.ReactNode,
              true,
              triggerBoundaryHandlers,
              { value: rgValue, onValueChange: rgOnValueChange }
            )
          )
        )
        return
      }

      // Native adapters share a checkbox primitive, so emit a CheckboxItem whose
      // 'on'/'off' state is derived from the enclosing RadioGroup's value.
      if (displayName.includes('RadioItem')) {
        // A standalone choice has no owner. Do not collect the same
        // published marker again as an opaque command source.
        if (!radioContext) return
        const {
          value: itemValue,
          children: rChildren,
          ...rest
        } = props as Record<string, any>

        const cleanChildren = React.Children.map(rChildren, (c) => {
          if (!React.isValidElement(c)) return c
          const dn = (c.type as { displayName?: string })?.displayName || ''
          if (dn.includes('ItemIndicator')) return null
          return c
        })

        result.push(
          React.createElement(
            menu.CheckboxItem,
            {
              ...rest,
              key: child.key,
              ...(getNativeMenuAdapter()?.name !== 'zeego' && { radio: true }),
              ...choiceProps(rest, itemValue === radioContext.value ? 'on' : 'off', () =>
                radioContext.onValueChange?.(itemValue)
              ),
            } as any,
            transformChildren(
              menu,
              map,
              cleanChildren,
              false,
              triggerBoundaryHandlers,
              radioContext
            )
          )
        )
        return
      }

      const componentType = getComponentType(displayName)

      // normalize checkbox checked/value props
      if (componentType === 'CheckboxItem') {
        const {
          checked,
          onCheckedChange,
          value,
          onValueChange,
          children: cbChildren,
          ...rest
        } = props as Record<string, any>

        const finalValue =
          value ?? (checked === 'indeterminate' ? 'mixed' : checked ? 'on' : 'off')
        const finalOnValueChange =
          onValueChange ??
          (onCheckedChange && ((v: string) => onCheckedChange(v === 'on')))

        const cleanChildren = React.Children.map(cbChildren, (c) => {
          if (!React.isValidElement(c)) return c
          const dn = (c.type as { displayName?: string })?.displayName || ''
          if (dn.includes('ItemIndicator')) return null
          return c
        })

        result.push(
          React.createElement(
            menu.CheckboxItem,
            {
              ...rest,
              key: child.key,
              ...choiceProps(rest, finalValue, finalOnValueChange),
            } as any,
            transformChildren(
              menu,
              map,
              cleanChildren,
              false,
              triggerBoundaryHandlers,
              radioContext
            )
          )
        )
        return
      }

      if (componentType) {
        const { children: childChildren, ...restProps } = props
        const AdapterComponent: FC<any> = map[componentType]
        const isContainer = CONTAINER_TYPES.includes(componentType)
        const shouldReverse =
          componentType === 'Content' ||
          componentType === 'SubContent' ||
          componentType === 'Group'
        result.push(
          React.createElement(
            AdapterComponent,
            // Passing null creates a literal "null" React key, masking the
            // stable SubTrigger key used by unkeyed submenu containers.
            { ...restProps, key: child.key ?? undefined } as any,
            isContainer
              ? transformChildren(
                  menu,
                  map,
                  childChildren,
                  shouldReverse,
                  triggerBoundaryHandlers,
                  radioContext
                )
              : childChildren
          )
        )
        return
      }

      if (typeof child.type !== 'string' && triggerBoundaryHandlers) {
        const parts = triggerBoundaryHandlers.resolveParts(child)
        result.push(
          transformChildren(
            menu,
            map,
            parts,
            false,
            triggerBoundaryHandlers,
            radioContext
          )
        )
        return
      }

      result.push(child)
    })

    // Legacy DropdownMenu adapters enumerate bottom-up. Expo's SwiftUI and
    // UIKit menus both expect the actions in declaration order.
    if (
      isIos &&
      shouldReverseOnIos &&
      !isContextMenu &&
      getNativeMenuAdapter()?.name === 'zeego'
    ) {
      result.reverse()
    }

    return result
  }

  // resolve each adapter component on its first render
  function lazyAdapter<P extends Record<string, any>>(
    name: keyof NativeMenuModule,
    displayName?: string
  ): FC<P> {
    const Comp: FC<P> = (props) => {
      const publish = React.useContext(PartContext)
      const id = React.useId()
      React.useLayoutEffect(() => {
        if (!publish) return
        publish(id, React.createElement(Comp, { ...props, key: id }))
        return () => publish(id, null)
      }, [publish, id, props])
      if (publish) return null
      const z = resolve()
      if (!z) return null
      return React.createElement(z.menu[name] as FC<any>, props)
    }
    Comp.displayName = displayName || name
    return Comp
  }

  const Trigger = lazyAdapter<MenuTriggerProps>('Trigger')
  const Content = lazyAdapter<NativeMenuContentProps>('Content')
  const Item = lazyAdapter<NativeMenuItemProps>('Item')
  const ItemTitle = lazyAdapter<NativeMenuItemTitleProps>('ItemTitle')
  const ItemSubtitle = lazyAdapter<NativeMenuItemSubtitleProps>('ItemSubtitle')
  const ItemIcon = lazyAdapter<NativeMenuItemIconProps>('ItemIcon')
  const ItemImage = lazyAdapter<NativeMenuItemImageProps>('ItemImage')
  const ItemIndicator = lazyAdapter<NativeMenuItemIndicatorProps>('ItemIndicator')
  const Group = lazyAdapter<NativeMenuGroupProps>('Group')
  const Label = lazyAdapter<NativeMenuLabelProps>('Label')
  const Separator = lazyAdapter<NativeMenuSeparatorProps>('Separator')
  const Sub = lazyAdapter<NativeMenuSubProps>('Sub')
  const SubTrigger = lazyAdapter<NativeMenuSubTriggerProps>('SubTrigger')
  const SubContent = lazyAdapter<NativeMenuSubContentProps>('SubContent')

  const Portal: FC<{ children: React.ReactNode }> = ({ children }) => <>{children}</>
  Portal.displayName = 'Portal'

  const Arrow: FC<NativeMenuArrowProps> = () => null
  Arrow.displayName = 'Arrow'

  // Publish the group itself when a custom component renders it. Flattening
  // its children here would lose the selected value and change handler.
  const RadioGroup = lazyAdapter<{ children: React.ReactNode }>(
    'Group',
    `${MenuType}RadioGroup`
  )
  const RadioItem = lazyAdapter<{ children: React.ReactNode }>(
    'CheckboxItem',
    `${MenuType}RadioItem`
  )

  const CheckboxItem = lazyAdapter<NativeMenuCheckboxItemProps>('CheckboxItem')

  const Preview: FC<ContextMenuPreviewProps> = isContextMenu
    ? lazyAdapter<ContextMenuPreviewProps>('Preview', `${MenuType}Preview`)
    : () => null
  Preview.displayName = `${MenuType}Preview`

  const Auxiliary: FC<NativeContextMenuAuxiliaryProps> = isContextMenu
    ? lazyAdapter<NativeContextMenuAuxiliaryProps>('Auxiliary', `${MenuType}Auxiliary`)
    : () => null
  Auxiliary.displayName = `${MenuType}Auxiliary`

  // on Android, provide NativeMenuContext so components use Gesture.Manual()
  // instead of Gesture.Tap() (which sends ACTION_CANCEL to MenuView)
  const Menu: FC<NativeMenuProps> = ({
    children,
    open,
    defaultOpen,
    dir,
    onOpenChange,
    onOpenWillChange,
  }) => {
    const direction = useDirection(dir, null)
    const colorScheme = useThemeScheme()
    const [{ claim: claimTriggerBoundary, release: releaseTriggerBoundary }] =
      React.useState(createTriggerBoundary)

    React.useEffect(() => releaseTriggerBoundary, [releaseTriggerBoundary])

    const handleOpenChange = React.useCallback(
      (isOpen: boolean) => {
        if (!isOpen) {
          releaseTriggerBoundary()
        }
        onOpenChange?.(isOpen)
      },
      [onOpenChange, releaseTriggerBoundary]
    )

    const handleOpenWillChange = React.useCallback(
      (willOpen: boolean) => {
        if (!willOpen) {
          releaseTriggerBoundary()
        }
        onOpenWillChange?.(willOpen)
      },
      [onOpenWillChange, releaseTriggerBoundary]
    )

    const [parts, setParts] = React.useState(
      () => new Map<React.ReactElement, Map<string, React.ReactElement>>()
    )
    const register = React.useCallback(
      (source: React.ReactElement, key: string, part: React.ReactElement | null) => {
        setParts((previous) => {
          const next = new Map(previous)
          const entries = new Map(previous.get(source))
          if (part) entries.set(key, part)
          else entries.delete(key)
          if (entries.size) next.set(source, entries)
          else next.delete(source)
          return next
        })
      },
      []
    )
    const sources: React.ReactNode[] = []
    const z = resolve()
    if (!z) return null

    const rootProps: Record<string, unknown> = {
      open,
      defaultOpen,
      dir: direction,
      ...(isAndroid &&
        getNativeMenuAdapter()?.name === 'zeego' && {
          style: { direction },
        }),
      ...(colorScheme && { colorScheme, themeVariant: colorScheme }),
      onOpenChange: onOpenChange ? handleOpenChange : undefined,
    }
    if (onOpenWillChange) {
      rootProps.onOpenWillChange = handleOpenWillChange
    }

    // Only a user-driven presentation can be owned by UIKit's trigger.
    const trigger = isIos && open === undefined && !defaultOpen && menuTrigger(children)
    const hasPreview =
      isContextMenu &&
      React.Children.toArray(children).some(
        (child) => React.isValidElement(child) && partName(child.type).endsWith('Preview')
      )
    const activeMenu =
      (trigger &&
        !hasPreview &&
        uiKitMenu(
          trigger.children,
          trigger.action === 'longPress' || (trigger.action !== 'press' && isContextMenu)
        )) ||
      z.menu
    const model = transformChildren(z.menu, z.componentMap, children, false, {
      claim: claimTriggerBoundary,
      release: releaseTriggerBoundary,
      resolveParts(source) {
        sources.push(
          <PartSource key={sources.length} source={source} register={register} />
        )
        return Array.from(parts.get(source)?.values() ?? [])
      },
    })
    const content = (
      <>
        {sources}
        <activeMenu.Root {...rootProps}>{model}</activeMenu.Root>
      </>
    )

    if (isAndroid) {
      return (
        <NativeMenuContext.Provider value={true}>{content}</NativeMenuContext.Provider>
      )
    }

    return content
  }
  Menu.displayName = MenuType

  return {
    Menu: withStaticProperties(Menu, {
      Trigger,
      Content,
      Item,
      ItemTitle,
      ItemSubtitle,
      ItemIcon,
      ItemImage,
      ItemIndicator,
      Group,
      Label,
      Separator,
      Sub,
      SubTrigger,
      SubContent,
      CheckboxItem,
      Portal,
      RadioGroup,
      RadioItem,
      Arrow,
      Preview,
      Auxiliary,
    }),
  }
}
