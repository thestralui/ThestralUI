import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from 'react'
import { useWindowDimensions, View } from '../navigation-stack/navigation-primitives'
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from '../navigation-stack/navigation-safe-area'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import type {
  NavigationAction,
  NavigationBarProps,
  NavigationItem,
  NavigationSearchFieldProps,
  NavigationToolbarProps,
} from '../navigation-stack/stack-types'
import type { NavigationTab } from './tabs'
import type { TabSelection } from './navigation-tab-types'

import { controlHost } from '../../../styling/ports/native-controls'
import { navigationHost } from '../navigation-stack/native-navigation-host'

type NativeSize = { width: number; height: number }
type SizeEvent = { nativeEvent: NativeSize }
// A missing bar must also suppress its JS layout and any custom controls.
function materialHost(name: Parameters<typeof navigationHost>[0]) {
  return navigationHost<any>(name, 'android')
}

const bars = {
  bar: materialHost('NavigationBar'),
  large: materialHost('NavigationLargeTitle'),
  toolbar: materialHost('NavigationToolbar'),
}
const icons = {
  circle: materialHost('NavigationHeaderCircle'),
  accessory: materialHost('NavigationAccessoryButton'),
}
const searchField = materialHost('NavigationSearchField')
const tabs = materialHost('NavigationTabs')

// Each retained screen owns its active search session. The system editor
// replaces the top app bar while leaving the route's result list mounted.
const Search = createContext<{
  active: boolean
  setActive: (active: boolean) => void
} | null>(null)

export function MaterialSearchScope({ children }: PropsWithChildren) {
  const [active, setActive] = useState(false)
  return <Search.Provider value={{ active, setActive }}>{children}</Search.Provider>
}

type Action = Exclude<NavigationItem, { control: ReactNode }>
function isAction(item: NavigationItem): item is Action {
  return !('control' in item)
}
type MaterialCommand = Pick<
  Action,
  'id' | 'systemImage' | 'label' | 'disabled' | 'selected'
> & {
  actions?: MaterialCommand[]
}
function command(item: Action): MaterialCommand {
  return {
    id: item.id,
    systemImage: item.systemImage,
    label: 'value' in item ? (item.value ?? item.label) : item.label,
    ...('onPress' in item && { disabled: !!item.disabled, selected: !!item.selected }),
    ...('actions' in item && { actions: item.actions.map(command) }),
  }
}

function MaterialBar({
  kind,
  title,
  subtitle,
  back,
  items,
  minimumTopInset,
}: {
  kind: 'bar' | 'large' | 'toolbar'
  title?: string
  subtitle?: string
  back?: Action
  items: readonly NavigationItem[]
  minimumTopInset?: number
}) {
  const { theme } = useNativeNavigationTheme()
  const search = useContext(Search)
  const insets = useContext(SafeAreaInsetsContext)
  const { Host, name } = bars[kind]
  const bottom = kind === 'toolbar'
  const actions = items.filter(isAction)
  if (!Host || (!bottom && search?.active) || !controlHost(name)) return null
  const commands = back ? [back, ...actions] : actions
  const bar = (top: number) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: bottom ? 0 : Math.max(minimumTopInset ?? 0, top),
        paddingBottom: bottom ? insets?.bottom : 0,
      }}
    >
      <Host
        style={{ flex: 1, height: bottom ? 80 : kind === 'large' ? 152 : 64 }}
        configuration={{
          dark: theme.dark,
          kind,
          title: title ?? '',
          subtitle,
          back: back && command(back),
          items: actions.map(command),
        }}
        onAction={({
          nativeEvent: { id, parent },
        }: {
          nativeEvent: { id: string; parent?: string }
        }) => {
          const item = commands.find((candidate) => candidate.id === (parent ?? id))
          if (!item) return
          if ('actions' in item)
            item.actions.find((action) => action.id === id)?.onPress()
          else item.onPress()
        }}
      />
      {items.map(
        (item) => 'control' in item && <View key={item.id}>{item.control}</View>
      )}
    </View>
  )
  if (bottom || !insets) return bar(0)
  // A header in a sheet can move through the status area without a Yoga
  // layout change. Measure the overlap at this bar, in its actual window.
  return (
    <SafeAreaProvider style={{ flex: 0 }}>
      <SafeAreaInsetsContext.Consumer>
        {(local) => bar(local?.top ?? 0)}
      </SafeAreaInsetsContext.Consumer>
    </SafeAreaProvider>
  )
}

export function MaterialHeader(props: NavigationBarProps) {
  const items = [...(props.leading ?? []), ...(props.trailing ?? [])]
  if (props.titleMenu) items.unshift(props.titleMenu)
  return (
    <MaterialBar
      kind={props.largeTitle || props.titlePlacement === 'content' ? 'large' : 'bar'}
      title={props.title}
      subtitle={props.subtitle}
      back={props.hideBackButton ? undefined : props.back}
      minimumTopInset={props.minimumTopInset}
      items={items}
    />
  )
}

export function MaterialToolbar({ groups }: NavigationToolbarProps) {
  const items = groups.flat()
  const first = items[0]
  const back = first && isAction(first) && first.systemImage ? first : undefined
  return <MaterialBar kind="toolbar" back={back} items={back ? items.slice(1) : items} />
}

export function MaterialIconButton({
  kind,
  action,
  diameter,
}: {
  kind: 'circle' | 'accessory'
  action: NavigationAction
  diameter: number
}) {
  const { theme } = useNativeNavigationTheme()
  const Host = icons[kind].Host
  const [size, setSize] = useState<NativeSize>()
  if (!Host) return null
  return (
    <Host
      style={kind === 'accessory' && size ? size : { width: diameter, height: diameter }}
      onIntrinsicSize={({ nativeEvent: { width, height } }: SizeEvent) =>
        setSize({ width, height })
      }
      configuration={{ kind, dark: theme.dark, items: [command(action)] }}
      onAction={action.onPress}
    />
  )
}

// Keep the native counter per field without scheduling a render for each edit.
function createSearchEvents() {
  let count = 0
  return {
    get count() {
      return count
    },
    record(eventCount: number) {
      count = eventCount
    },
  }
}

type QueryEvent = { nativeEvent: { text: string; eventCount: number } }

export function MaterialSearchField(props: NavigationSearchFieldProps) {
  const [events] = useState(createSearchEvents)
  const { Host, name } = searchField
  if (!Host || !controlHost(name)) return null
  // Snapshot the count with the owner's value. Focus and layout updates in the
  // view must keep that pair until the owner renders again.
  return (
    <MaterialSearchView
      Host={Host}
      field={props}
      eventCount={events.count}
      onQuery={({ nativeEvent }) => {
        events.record(nativeEvent.eventCount)
        props.onChangeText(nativeEvent.text)
      }}
    />
  )
}

function MaterialSearchView({
  Host,
  field: props,
  eventCount,
  onQuery,
}: {
  Host: NonNullable<typeof searchField.Host>
  field: NavigationSearchFieldProps
  eventCount: number
  onQuery: (event: QueryEvent) => void
}) {
  const { theme } = useNativeNavigationTheme()
  const search = useContext(Search)
  const setActive = search?.setActive
  const { height } = useWindowDimensions()
  const top = useContext(SafeAreaInsetsContext)?.top ?? 0
  useEffect(() => () => setActive?.(false), [setActive])
  return (
    // The expanded Material SearchView owns the full-height surface. Reserve
    // its 72dp toolbar and divider in the route flow so result rows stay live.
    <View style={{ height: search?.active ? top + 73 : 64, overflow: 'visible' }}>
      <Host
        style={
          search?.active
            ? { position: 'absolute', top: 0, left: 0, right: 0, height }
            : { height: 64 }
        }
        configuration={{
          kind: 'search',
          testID: props.testID,
          dark: theme.dark,
          title: props.placeholder ?? props.label,
          autoFocus: !!props.autoFocus,
          value: props.value,
          eventCount,
          submitKey: props.submitKey,
          dismissLabel: props.dismissLabel,
          dismissTestID: props.dismissTestID,
          items: props.accessory
            ? [
                {
                  id: props.accessory.id,
                  label: props.accessory.label,
                  systemImage: props.accessory.systemImage,
                },
              ]
            : [],
          scope:
            props.dismissOnChange == null ? undefined : String(props.dismissOnChange),
        }}
        onAction={({ nativeEvent }: { nativeEvent: { id: string } }) => {
          if (props.accessory?.id === nativeEvent.id) props.accessory.onPress()
        }}
        onQuery={onQuery}
        onSubmit={({ nativeEvent }: { nativeEvent: { text: string } }) =>
          props.onSubmit?.(nativeEvent.text)
        }
        onFocusChange={({ nativeEvent }: { nativeEvent: { focused: boolean } }) => {
          setActive?.(nativeEvent.focused)
          props.onFocusChange?.(nativeEvent.focused)
        }}
      />
    </View>
  )
}

export function MaterialTabs({
  items,
  accessory,
  iconOnly,
  selected: isSelected,
  select,
  bottomInset,
}: TabSelection & {
  items: readonly NavigationTab[]
  accessory?: ReactNode
  iconOnly?: boolean
}) {
  const { theme } = useNativeNavigationTheme()
  const { scale } = useWindowDimensions()
  const accessoryInset = Math.round(12 * scale) / scale
  const { Host, name } = tabs
  const [height, setHeight] = useState(80)
  if (!Host || !controlHost(name)) return null
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        marginBottom: bottomInset,
      }}
    >
      <Host
        style={{ flex: 1, height }}
        onIntrinsicSize={({ nativeEvent }: SizeEvent) => setHeight(nativeEvent.height)}
        configuration={{
          kind: 'tabs',
          dark: theme.dark,
          iconOnly: !!iconOnly,
          items: items.map((item) => {
            const selected = isSelected(item.name)
            return {
              id: item.name,
              testID: item.testID,
              label: item.label,
              accessibilityLabel: item.accessibilityLabel,
              systemImage: selected ? (item.selectedSymbol ?? item.symbol) : item.symbol,
              badge: item.badge == null ? undefined : String(item.badge),
              selected,
            }
          }),
        }}
        onAction={({ nativeEvent: { id } }: { nativeEvent: { id: string } }) => {
          select(id)
        }}
      />
      {!!accessory && <View style={{ marginEnd: accessoryInset }}>{accessory}</View>}
    </View>
  )
}
