import { isAndroid } from '@thestralui/constants'
import type { ComponentType, ReactElement, ReactNode } from 'react'
import React from 'react'

import type { NativeMenuAdapter, NativeMenuModule } from './nativeMenuState'

export type ExpoMenuAction = {
  id: string
  title: string
  image?: unknown
  symbol?: {
    name: string
    weight?: string
    scale?: 'small' | 'medium' | 'large'
    hierarchicalColor?: string
    paletteColors?: string[]
  }
  radio?: boolean
  state?: 'on' | 'off' | 'mixed'
  preventCloseOnSelect?: boolean
  attributes?: {
    destructive?: boolean
    disabled?: boolean
    hidden?: boolean
  }
  subactions?: ExpoMenuAction[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  displayInline?: boolean
}

export type ExpoMenuViewProps = {
  actions: ExpoMenuAction[]
  submenuPath?: string[]
  onSubmenuChange?: (event: { nativeEvent: { path: string[] } }) => void
  open?: boolean
  defaultOpen?: boolean
  dir?: 'ltr' | 'rtl'
  colorScheme?: 'light' | 'dark'
  title?: string
  shouldOpenOnLongPress?: boolean
  preview?: ReactNode
  triggerStyle?: import('react-native').ViewProps['style']
  onPressAction?: (event: { nativeEvent: { event: string } }) => void
  onOpenMenu?: () => void
  onCloseMenu?: () => void
  children?: ReactNode
}

export type ExpoUIMenuAdapterOptions = {
  MenuView: ComponentType<any>
}

type MarkerProps = {
  children?: ReactNode
  [key: string]: unknown
}

function marker(name: string): ComponentType<MarkerProps> {
  const Marker = () => null
  Marker.displayName = `ExpoUI${name}`
  return Marker
}

function isMarkerType(candidate: unknown, type: ComponentType<MarkerProps>): boolean {
  if (candidate === type) return true
  // createMenu runs every native component through withNativeMenu, which wraps
  // it in a new function component and copies the marker's displayName onto the
  // wrapper. that wrapper is a different reference, so an identity-only check
  // matches nothing and every item silently comes back with an empty title, no
  // icon, and no submenu. fall back to the (unique, ExpoUI-prefixed) name.
  const wanted = (type as { displayName?: string }).displayName
  if (!wanted) return false
  return (
    typeof candidate === 'function' &&
    (candidate as { displayName?: string }).displayName === wanted
  )
}

function elementOfType(
  children: ReactNode,
  type: ComponentType<MarkerProps>
): ReactElement<MarkerProps> | null {
  for (const child of React.Children.toArray(children)) {
    if (React.isValidElement<MarkerProps>(child) && isMarkerType(child.type, type)) {
      return child
    }
  }
  return null
}

const warnedUnsupported = new Set<string>()

// The community MenuAction has no subtitle or auxiliary view. these are decorations on a menu that is otherwise complete, so
// drop them and warn once. throwing took down the whole app for an optional
// embellishment. apps cannot avoid this without forking their markup per adapter.
function warnUnsupported(feature: string) {
  if (warnedUnsupported.has(feature) || process.env.NODE_ENV === 'production') {
    return
  }
  warnedUnsupported.add(feature)
  console.warn(
    `[ThestralUI] @expo/ui/community/menu does not support ${feature}, so it will not render. ` +
      `Register a different native menu adapter if you need it.`
  )
}

function textFromNode(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textFromNode).join('')
  if (!React.isValidElement<MarkerProps>(node)) return ''
  return React.Children.toArray(node.props.children).map(textFromNode).join('')
}

// Sections are inline. Only a real submenu consumes an ID from the path.
// A controlled row proposes a move and waits for its owner to commit it.
function submenuNavigation(
  actions: ExpoMenuAction[],
  state: Map<string, boolean>,
  update: (next: Map<string, boolean>) => void
) {
  function find(nodes: ExpoMenuAction[], id?: string): ExpoMenuAction | undefined {
    for (const item of nodes) {
      if (!item.subactions || item.attributes?.disabled || item.attributes?.hidden)
        continue
      if (item.displayInline) {
        const nested = find(item.subactions, id)
        if (nested) return nested
      } else if (
        id === undefined
          ? (item.open ?? state.get(item.id) ?? item.defaultOpen)
          : item.id === id
      ) {
        return item
      }
    }
  }
  const path: string[] = []
  let level = actions
  let parent: ExpoMenuAction | undefined
  for (let item = find(level); item; item = find(level)) {
    path.push(item.id)
    parent = item
    level = item.subactions!
  }
  return {
    submenuPath: path,
    onSubmenuChange: ({ nativeEvent }: { nativeEvent: { path: string[] } }) => {
      const next = nativeEvent.path
      const enter = next.length === path.length + 1
      if (!enter && next.length !== path.length - 1) return
      if (next.some((id, index) => index < path.length && path[index] !== id)) return
      const item = enter ? find(level, next[path.length]) : parent
      if (!item) return
      if (item.open === undefined) update(new Map(state).set(item.id, enter))
      item.onOpenChange?.(enter)
    },
  }
}

export function createExpoUIMenuAdapter({
  MenuView,
}: ExpoUIMenuAdapterOptions): NativeMenuAdapter {
  const NativeMenuView: ComponentType<ExpoMenuViewProps> = MenuView

  function createModule(isContextMenu: boolean): NativeMenuModule {
    const Trigger = marker('Trigger')
    const Content = marker('Content')
    const Item = marker('Item')
    const ItemTitle = marker('ItemTitle')
    const ItemSubtitle = marker('ItemSubtitle')
    const ItemIcon = marker('ItemIcon')
    const ItemImage = marker('ItemImage')
    const ItemIndicator = marker('ItemIndicator')
    const Group = marker('Group')
    const Label = marker('Label')
    const Separator = marker('Separator')
    const Sub = marker('Sub')
    const SubTrigger = marker('SubTrigger')
    const SubContent = marker('SubContent')
    const CheckboxItem = marker('CheckboxItem')
    const Preview = marker('Preview')
    const Auxiliary = marker('Auxiliary')

    function leadingLabel(children: ReactNode) {
      const first = React.Children.toArray(children)[0]
      return React.isValidElement<MarkerProps>(first) && isMarkerType(first.type, Label)
        ? first
        : null
    }
    function Root({
      children,
      open,
      defaultOpen,
      dir,
      colorScheme,
      onOpenChange,
      onOpenWillChange,
    }: {
      children?: ReactNode
      open?: boolean
      defaultOpen?: boolean
      dir?: 'ltr' | 'rtl'
      colorScheme?: 'light' | 'dark'
      onOpenChange?: (open: boolean) => void
      onOpenWillChange?: (open: boolean) => void
    }) {
      const [submenus, setSubmenus] = React.useState(() => new Map<string, boolean>())
      const trigger = elementOfType(children, Trigger)
      const content = elementOfType(children, Content)
      const preview = elementOfType(children, Preview)
      const auxiliary = elementOfType(children, Auxiliary)

      if (auxiliary) warnUnsupported('context-menu auxiliary views')
      if (preview && isAndroid) warnUnsupported('context-menu previews on Android')
      const previewContent = preview?.props.children
      // Content can be conditional. Keep the trigger in place without a
      // recognizer while there is no panel or the trigger is disabled.
      if (!trigger) return null
      if (!content || trigger.props.disabled) return <>{trigger.props.children}</>

      let tracksSubmenus = false
      let nextId = 0
      const handlers = new Map<string, () => void>()

      // React keys are scoped to siblings. The OS sends back a single ID
      // for the entire menu, including all its groups and submenus.
      const ids = new Set<string>()
      function actionId(element?: ReactElement<MarkerProps>): string {
        const key = element?.key == null ? '' : String(element.key).replace(/^\.\$/, '')
        let id = key
        while (!id || ids.has(id)) id = `thestralui-menu-${nextId++}`
        ids.add(id)
        return id
      }

      function itemTitle(element: ReactElement<MarkerProps>): string {
        if (typeof element.props.textValue === 'string') return element.props.textValue
        const title = elementOfType(element.props.children, ItemTitle)
        if (title) return textFromNode(title.props.children)
        return React.Children.toArray(element.props.children)
          .filter((node) => typeof node === 'string' || typeof node === 'number')
          .join('')
      }

      function actionImage(element: ReactElement<MarkerProps>): unknown {
        const image = elementOfType(element.props.children, ItemImage)
        if (image) {
          const { source, src } = image.props
          if (typeof src === 'string' && src) return { uri: src }
          if (typeof src === 'number') return src
          if (Array.isArray(source)) return source.find((candidate) => candidate != null)
          if (source != null) return source
        }
        const icon = elementOfType(element.props.children, ItemIcon)
        if (!icon) return undefined
        if (isAndroid && icon.props.androidIconName) return icon.props.androidIconName
        const ios = icon.props.ios
        if (
          typeof ios === 'object' &&
          ios &&
          'name' in ios &&
          typeof ios.name === 'string'
        ) {
          return ios.name
        }
        return typeof icon.props.iosIconName === 'string'
          ? icon.props.iosIconName
          : undefined
      }

      function artwork(element: ReactElement<MarkerProps>) {
        const image = actionImage(element)
        const symbol = elementOfType(element.props.children, ItemIcon)?.props
          .ios as ExpoMenuAction['symbol']
        return !isAndroid &&
          symbol &&
          image === symbol.name &&
          Object.keys(symbol).length > 1
          ? { image, symbol }
          : { image }
      }

      function attributes(
        element: ReactElement<MarkerProps>
      ): ExpoMenuAction['attributes'] {
        const destructive = element.props.destructive === true
        const disabled = element.props.disabled === true
        const hidden = element.props.hidden === true
        return destructive || disabled || hidden
          ? { destructive, disabled, hidden }
          : undefined
      }

      function actionsFrom(
        childrenToParse: ReactNode,
        outerLabel = false
      ): ExpoMenuAction[] {
        const actions: ExpoMenuAction[] = []
        let section: ExpoMenuAction[] | null = null
        let sectionTitle = ''

        function append(action: ExpoMenuAction) {
          if (section) {
            section.push(action)
          } else {
            actions.push(action)
          }
        }

        function flushSection() {
          if (!section?.length) {
            section = []
            return
          }
          actions.push({
            id: actionId(),
            title: sectionTitle,
            subactions: section,
            displayInline: true,
          })
          section = []
          sectionTitle = ''
        }

        for (const child of React.Children.toArray(childrenToParse)) {
          if (!React.isValidElement<MarkerProps>(child)) continue

          if (isMarkerType(child.type, Label)) {
            if (outerLabel && !actions.length && !section) {
              outerLabel = false
              continue
            }
            if (section) flushSection()
            else section = []
            sectionTitle = String(
              child.props.textValue ?? textFromNode(child.props.children)
            )
            continue
          }
          if (isMarkerType(child.type, Separator)) {
            if (!section) section = actions.splice(0)
            flushSection()
            continue
          }

          if (isMarkerType(child.type, Group)) {
            const subactions = actionsFrom(child.props.children, true)
            if (!subactions.some((action) => !action.attributes?.hidden)) continue
            const label = leadingLabel(child.props.children)
            append({
              id: actionId(child),
              title: label
                ? String(label.props.textValue ?? textFromNode(label.props.children))
                : '',
              subactions,
              displayInline: true,
            })
            continue
          }

          if (isMarkerType(child.type, Sub)) {
            const subTrigger = elementOfType(child.props.children, SubTrigger)
            const subContent = elementOfType(child.props.children, SubContent)
            if (!subTrigger || !subContent) continue
            const subactions = actionsFrom(subContent.props.children)
            if (!subactions.some((action) => !action.attributes?.hidden)) continue
            const { open, defaultOpen, onOpenChange } = child.props
            const state: Pick<ExpoMenuAction, 'open' | 'defaultOpen' | 'onOpenChange'> =
              {}
            if (typeof open === 'boolean') state.open = open
            if (typeof defaultOpen === 'boolean') state.defaultOpen = defaultOpen
            if (typeof onOpenChange === 'function')
              state.onOpenChange = (value) => onOpenChange(value)
            if (Object.keys(state).length) tracksSubmenus = true
            append({
              id: actionId(child.key?.toString().startsWith('.$') ? child : subTrigger),
              ...state,
              title: itemTitle(subTrigger),
              ...artwork(subTrigger),
              attributes: attributes(subTrigger),
              subactions,
            })
            continue
          }

          if (!isMarkerType(child.type, Item) && !isMarkerType(child.type, CheckboxItem))
            continue

          if (elementOfType(child.props.children, ItemSubtitle)) {
            warnUnsupported('menu item subtitles')
          }

          const id = actionId(child)
          const onSelect = child.props.onSelect
          const selection = child.props.preventCloseOnSelect
            ? { preventCloseOnSelect: true }
            : {}
          if (isMarkerType(child.type, CheckboxItem)) {
            const current =
              child.props.value === true ||
              child.props.value === 'on' ||
              child.props.checked === true
            const state = child.props.value === 'mixed' ? 'mixed' : current ? 'on' : 'off'
            const onValueChange = child.props.onValueChange
            const onCheckedChange = child.props.onCheckedChange
            handlers.set(id, () => {
              if (typeof onSelect === 'function')
                onSelect(new Event('menu.itemSelect', { cancelable: true }))
              if (typeof onValueChange === 'function') {
                onValueChange(current ? 'off' : 'on', state)
              } else if (typeof onCheckedChange === 'function') {
                onCheckedChange(!current)
              }
            })
            append({
              id,
              title: itemTitle(child),
              ...artwork(child),
              state,
              ...(child.props.radio === true && { radio: true }),
              ...selection,
              attributes: attributes(child),
            })
            continue
          }

          if (typeof onSelect === 'function') {
            handlers.set(id, () =>
              onSelect(new Event('menu.itemSelect', { cancelable: true }))
            )
          }
          append({
            id,
            ...selection,
            title: itemTitle(child),
            ...artwork(child),
            attributes: attributes(child),
          })
        }

        if (section) flushSection()
        return actions
      }

      const label = leadingLabel(content.props.children)
      const triggerAction = trigger.props.action
      const child = trigger.props.children
      const forwarded: Record<string, unknown> = {}
      if (React.isValidElement<MarkerProps>(child)) {
        for (const [key, value] of Object.entries(trigger.props)) {
          if (
            /^(aria-|accessibility)/.test(key) ||
            key === 'accessible' ||
            key === 'testID'
          ) {
            forwarded[key] = value
            continue
          }
          if (!/^on(Touch|Responder|Press)/.test(key) || typeof value !== 'function')
            continue
          const own = child.props[key]
          forwarded[key] =
            typeof own === 'function'
              ? (...args: unknown[]) => {
                  value(...args)
                  own(...args)
                }
              : value
        }
      }
      const layout: Record<string, unknown> = {}
      for (const key of [
        'width',
        'minWidth',
        'maxWidth',
        'flex',
        'flexBasis',
        'flexGrow',
        'flexShrink',
        'alignSelf',
      ]) {
        if (trigger.props[key] != null) layout[key] = trigger.props[key]
      }
      const opener = React.isValidElement<MarkerProps>(child)
        ? React.cloneElement(child, forwarded)
        : child

      const actions = actionsFrom(content.props.children, true)
      const navigation = tracksSubmenus
        ? submenuNavigation(actions, submenus, setSubmenus)
        : undefined

      return (
        <NativeMenuView
          {...navigation}
          open={open}
          triggerStyle={[
            layout,
            trigger.props.style as import('react-native').ViewProps['style'],
          ]}
          preview={
            !isAndroid &&
            (typeof previewContent === 'function'
              ? React.createElement(previewContent as ComponentType)
              : previewContent)
          }
          defaultOpen={defaultOpen}
          dir={dir}
          colorScheme={colorScheme}
          actions={actions}
          title={
            label
              ? String(label.props.textValue ?? textFromNode(label.props.children))
              : undefined
          }
          shouldOpenOnLongPress={
            triggerAction === 'longPress' || (triggerAction !== 'press' && isContextMenu)
          }
          onPressAction={(event) => handlers.get(event.nativeEvent.event)?.()}
          onOpenMenu={
            onOpenWillChange || onOpenChange
              ? () => {
                  onOpenWillChange?.(true)
                  onOpenChange?.(true)
                }
              : undefined
          }
          onCloseMenu={
            onOpenWillChange || onOpenChange
              ? () => {
                  onOpenWillChange?.(false)
                  onOpenChange?.(false)
                }
              : undefined
          }
        >
          {opener}
        </NativeMenuView>
      )
    }

    return {
      Root,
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
      Preview,
      Auxiliary,
    }
  }

  return {
    name: 'expo-ui',
    Menu: createModule(false),
    ContextMenu: createModule(true),
  }
}
