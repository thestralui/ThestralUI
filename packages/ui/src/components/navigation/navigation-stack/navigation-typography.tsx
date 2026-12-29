import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { navigationHost } from './native-navigation-host'
import type {
  NavigationAction,
  NavigationBarProps,
  NavigationMenu,
  NavigationToolbarProps,
} from './stack-types'

const hiddenHost = { position: 'absolute', width: 0, height: 0 } as const

const getSearchFontHost = navigationHost<{
  groups?: readonly (readonly object[])[]
  submitKey?: string
  autoCorrect?: boolean
  spellCheck?: boolean
  searchAccessory?: { id: string; label: string; systemImage?: string }
  onSearchAccessory?: () => void
  onNavigationAction?: (event: { nativeEvent: { id: string } }) => void
  style: typeof hiddenHost
}>('NavigationSearchField', 'ios')

const getTitleHost = navigationHost<{
  details: {
    subtitle?: string
    alignment?: string
    actions?: readonly object[]
  }
  onSelect: (event: { nativeEvent: { id: string } }) => void
  style: typeof hiddenHost
}>('NavigationBar', 'ios')

export function NavigationItemTitle({
  subtitle,
  menu,
  alignment,
}: {
  subtitle?: string
  menu?: NavigationMenu
  alignment?: NavigationBarProps['titleAlignment']
}) {
  const TitleHost = getTitleHost()
  if (!TitleHost) return null
  const actions = menu?.actions.map(({ id, label, systemImage, selected, disabled }) => ({
    id,
    label,
    systemImage,
    selected,
    disabled,
  }))
  return (
    <TitleHost
      details={{ subtitle, alignment, actions }}
      style={hiddenHost}
      onSelect={(event) =>
        menu?.actions.find((action) => action.id === event.nativeEvent.id)?.onPress()
      }
    />
  )
}

const getAccessoryHost = navigationHost<{
  symbol: string
  name: string
  style: typeof hiddenHost
  onSelect: () => void
}>('NavigationAccessoryButton', 'ios')

export function SystemAccessoryButton({
  symbol,
  label,
  onPress,
}: {
  symbol: string
  label: string
  onPress: () => void
}) {
  const AccessoryHost = getAccessoryHost()
  if (!AccessoryHost) return null
  return (
    <AccessoryHost symbol={symbol} name={label} style={hiddenHost} onSelect={onPress} />
  )
}

const getItemButtonHost = navigationHost<{
  details: {
    liquidGlassActive: boolean
    symbol?: string
    diameter: number
    imageSize: number
  }
  materialTint: string
  ink: string
  name: string
  identifier: string
  disabled: boolean
  selected?: boolean
  expanded?: boolean
  onSelect: () => void
  style: { width: number; height: number }
}>('NavigationHeaderCircle', 'ios')

/** The floating action is a UIButton. Items inside a header use UIBarButtonItem directly. */
export function NavigationItemButton({
  action,
  diameter,
  pointSize,
  tint,
  foregroundColor,
}: NonNullable<NavigationAction['symbolGlass']> & { action: NavigationAction }) {
  const ItemButtonHost = getItemButtonHost()
  if (!ItemButtonHost) return null
  const side = Math.max(44, diameter)
  return (
    <ItemButtonHost
      details={{
        liquidGlassActive: getNativeCapabilities().liquidGlassActive,
        symbol: action.systemImage,
        diameter,
        imageSize: pointSize,
      }}
      materialTint={tint}
      ink={foregroundColor}
      name={action.label}
      identifier={action.id}
      disabled={!!action.disabled}
      selected={action.selected}
      expanded={action.expanded}
      onSelect={action.onPress}
      style={{ width: side, height: side }}
    />
  )
}

const getPortraitHost = navigationHost<{
  cornerRadius?: number
  size?: number
  uri?: string
  initials: string
  name: string
  identifier: string
  pinned?: boolean
  disabled: boolean
  style: { width: number; height: number }
  onSelect: () => void
}>('NavigationPortrait', 'ios')

export function NavigationPortrait({
  action,
  pinned,
}: {
  action: NavigationAction
  pinned?: boolean
}) {
  const PortraitHost = getPortraitHost()
  if (!PortraitHost || !action.portrait) return null
  return (
    <PortraitHost
      {...action.portrait}
      name={action.label}
      identifier={action.id}
      pinned={pinned}
      disabled={!!action.disabled}
      style={pinned ? hiddenHost : { width: 44, height: 44 }}
      onSelect={action.onPress}
    />
  )
}

export function NavigationSearchFont({
  accessory,
  submitKey,
  autoCorrect,
  spellCheck,
}: {
  submitKey?: string
  autoCorrect?: boolean
  spellCheck?: boolean
  accessory?: Pick<NavigationAction, 'id' | 'label' | 'systemImage' | 'onPress'>
}) {
  const SearchFontHost = getSearchFontHost()
  if (!SearchFontHost) return null
  return (
    <SearchFontHost
      submitKey={submitKey}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      style={hiddenHost}
      searchAccessory={
        accessory && {
          id: accessory.id,
          label: accessory.label,
          systemImage: accessory.systemImage,
        }
      }
      onSearchAccessory={accessory?.onPress}
    />
  )
}

export function systemActionToolbar({ groups }: NavigationToolbarProps) {
  if (
    groups.some((group) =>
      group.some((item) => 'control' in item || 'portrait' in item || 'value' in item)
    )
  )
    return null
  const SearchFontHost = getSearchFontHost()
  if (!SearchFontHost) return <></>
  const actions = new Map<string, () => void>()
  const descriptors = groups.map((group) =>
    group.flatMap((item) => {
      if ('control' in item) return []
      const command = (
        action: {
          id: string
          label: string
          systemImage?: string
          onPress: () => void
          selected?: boolean
          disabled?: boolean
        },
        key: string
      ) => {
        actions.set(key, action.onPress)
        return {
          id: key,
          label: action.label,
          systemImage: action.systemImage,
          selected: action.selected,
          disabled: action.disabled,
        }
      }
      const entry =
        'actions' in item
          ? {
              id: item.id,
              label: item.label,
              systemImage: item.systemImage,
              disabled: item.disabled,
              selected: item.selected,
              actions: item.actions.map((action) =>
                command(action, item.id + '/' + action.id)
              ),
            }
          : command(item, item.id)
      return [entry]
    })
  )
  return (
    <SearchFontHost
      groups={descriptors}
      onNavigationAction={(event) => actions.get(event.nativeEvent.id)?.()}
      style={hiddenHost}
    />
  )
}
