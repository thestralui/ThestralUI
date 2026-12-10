import { useNativeNavigationTheme } from './index'
import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { useTypography } from '@thestralui/web/typography'
import type {
  NavigationAction,
  NavigationBarProps,
  NavigationMenu,
  NavigationToolbarProps,
} from './stackTypes'
import { Platform, useWindowDimensions } from './navigationPrimitives'

type Typography = ReturnType<typeof useTypography>
type NativeFont = Pick<
  Typography,
  'family' | 'size' | 'weight' | 'textStyle' | 'maxFontSizeMultiplier'
>
type Metrics = { scaledSize: (font: NativeFont) => Promise<number> }

function nativeMetrics(): Metrics | undefined {
  return Platform.OS === 'ios'
    ? (globalThis as { expo?: { modules?: { ThestralNavigationTypography?: Metrics } } })
        .expo?.modules?.ThestralNavigationTypography
    : undefined
}

function fontDescriptor({
  family,
  size,
  weight,
  textStyle,
  maxFontSizeMultiplier,
}: Typography): NativeFont {
  return { family, size, weight, textStyle, maxFontSizeMultiplier }
}

/** Expo Router's UIKit font properties take final points. Its host applies no text ramp. */
export function useNavigationFont(type: Typography, titleColor?: string) {
  const { fontScale = 1 } = useWindowDimensions()
  const { family, size, weight, textStyle, maxFontSizeMultiplier } = type
  const [measured, setMeasured] = useState<{ key: string; size: number }>()
  const key = [size, textStyle, maxFontSizeMultiplier, fontScale].join('/')
  const metrics = nativeMetrics()
  useEffect(() => {
    if (!metrics) return
    let active = true
    void metrics
      .scaledSize({ family, size, weight, textStyle, maxFontSizeMultiplier })
      .then(
        (next) => {
          if (active) setMeasured({ key, size: next })
        },
        () => {}
      )
    return () => {
      active = false
    }
  }, [metrics, family, size, weight, textStyle, maxFontSizeMultiplier, key])

  const multiplier =
    maxFontSizeMultiplier && maxFontSizeMultiplier >= 1
      ? Math.min(maxFontSizeMultiplier, fontScale)
      : fontScale
  const points = measured?.key === key ? measured.size : size * multiplier
  // The screens header bridge declares Int32 sizes; pass the nearest point.
  // Toolbar items and tab appearance accept fractional sizes directly.
  const fontSize = titleColor === undefined ? points : Math.round(points)
  return useMemo(
    () => ({
      fontFamily: family,
      fontSize,
      fontWeight: weight,
      ...(titleColor === undefined ? {} : { color: titleColor }),
    }),
    [family, fontSize, weight, titleColor]
  )
}

type SearchHost = ComponentType<{
  typography: NativeFont
  groups?: readonly (readonly object[])[]
  submitKey?: string
  searchPrompt?: { full: string; compact: string }
  searchAccessory?: { id: string; label: string; systemImage?: string }
  onSearchAccessory?: () => void
  actionTint?: string
  onNavigationAction?: (event: { nativeEvent: { id: string } }) => void
  style: { position: 'absolute'; width: number; height: number }
}>
function loadSearchFontHost() {
  if (!nativeMetrics()) return
  try {
    return require('expo-modules-core').requireNativeViewManager(
      'ThestralNavigationTypography',
      'NavigationSearchFontView'
    ) as SearchHost
  } catch {
    return
  }
}
const SearchFontHost = loadSearchFontHost()

const hiddenHost = { position: 'absolute', width: 0, height: 0 } as const

function systemView<T>(name: string): ComponentType<T> | undefined {
  if (!nativeMetrics()) return
  try {
    return require('expo-modules-core').requireNativeViewManager(
      'ThestralNavigationTypography',
      name
    )
  } catch {
    return
  }
}

const TitleHost = systemView<{
  details: {
    inline?: boolean
    subtitle?: string
    alignment?: string
    actions?: readonly object[]
    title?: string
    label?: string
    material?: NavigationMenu['material']
    disclosureLine?: NavigationMenu['disclosureLine']
    symbol?: string
    identifier?: string
  }
  typography: NativeFont
  heading: NativeFont
  ink: string
  onSelect: (event: { nativeEvent: { id: string } }) => void
  style: typeof hiddenHost
}>('NavigationItemTitleView')

export function NavigationItemTitle({
  inline,
  title,
  subtitle,
  menu,
  alignment,
  titleRole,
  foregroundColor,
}: {
  inline?: boolean
  title?: string
  subtitle?: string
  menu?: NavigationMenu
  alignment?: NavigationBarProps['titleAlignment']
  titleRole?: NavigationBarProps['titleRole']
  foregroundColor?: string
}) {
  const typography = useTypography('caption')
  const heading = useTypography(titleRole ?? 'title')
  const { theme } = useNativeNavigationTheme()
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
      heading={fontDescriptor(heading)}
      ink={foregroundColor ?? theme.colors.text}
      typography={fontDescriptor(typography)}
      details={{
        inline,
        subtitle,
        alignment,
        actions,
        title,
        label: menu?.label,
        material: menu?.material,
        disclosureLine: menu?.disclosureLine,
        symbol: menu?.systemImage,
        identifier: menu?.id,
      }}
      style={hiddenHost}
      onSelect={(event) =>
        menu?.actions.find((action) => action.id === event.nativeEvent.id)?.onPress()
      }
    />
  )
}

const AccessoryHost = systemView<{
  symbol: string
  name: string
  typography: NativeFont
  style: { flex: number; minHeight: number }
  onSelect: () => void
}>('NavigationAccessoryView')

export function SystemAccessoryButton({
  symbol,
  label,
  onPress,
}: {
  symbol: string
  label: string
  onPress: () => void
}) {
  const typography = useTypography('label')
  if (!AccessoryHost) return null
  return (
    <AccessoryHost
      symbol={symbol}
      name={label}
      typography={fontDescriptor(typography)}
      style={{ flex: 1, minHeight: 44 }}
      onSelect={onPress}
    />
  )
}

const ItemButtonHost = systemView<{
  details:
    | NonNullable<NavigationAction['content']>
    | {
        title: string
        symbol: string
        diameter: number
        imageSize: number
        material: 'glass'
      }
  dark: boolean
  materialTint?: string
  typography: NativeFont
  caption: NativeFont
  ink: string
  name: string
  identifier: string
  disabled: boolean
  selected?: boolean
  expanded?: boolean
  onSelect: () => void
  onContentWidth: (event: { nativeEvent: { width: number } }) => void
  style: { width: number; height: number }
}>('NavigationItemButtonView')

export const hasHeaderSymbolControl =
  !!ItemButtonHost && Number.parseInt(String(Platform.Version), 10) >= 26

export function NavigationItemButton({
  action,
  dark,
  foregroundColor,
}: {
  action: NavigationAction
  dark: boolean
  foregroundColor?: string
}) {
  const { theme } = useNativeNavigationTheme()
  const typography = useTypography('eyebrow')
  const caption = useTypography('eyebrow')
  const [fittingWidth, setFittingWidth] = useState(44)
  const circle = action.symbolGlass
  const symbol =
    circle && action.systemImage
      ? {
          title: '',
          symbol: action.systemImage,
          diameter: circle.diameter,
          imageSize: circle.pointSize,
          material: 'glass' as const,
        }
      : undefined
  const details = action.content ?? symbol
  if (!ItemButtonHost || !details) return null
  return (
    <ItemButtonHost
      details={details}
      dark={dark}
      materialTint={action.content?.materialTint ?? circle?.tint}
      typography={fontDescriptor(typography)}
      caption={fontDescriptor(caption)}
      ink={
        action.content?.foregroundColor ??
        circle?.foregroundColor ??
        foregroundColor ??
        theme.colors.text
      }
      name={action.label}
      identifier={action.id}
      disabled={!!action.disabled}
      selected={action.selected}
      expanded={action.expanded}
      onSelect={action.onPress}
      onContentWidth={(event) => setFittingWidth(event.nativeEvent.width)}
      style={{
        width: action.content
          ? (action.content.width ?? Math.max(action.content.minWidth ?? 0, fittingWidth))
          : Math.max(44, circle?.diameter ?? 0),
        height: 44,
      }}
    />
  )
}

const PortraitHost = systemView<{
  cornerRadius?: number
  size?: number
  uri?: string
  initials: string
  name: string
  identifier: string
  pinned?: boolean
  ringColor: string
  disabled: boolean
  style: { width: number; height: number }
  onSelect: () => void
}>('NavigationPortraitView')

export function NavigationPortrait({
  action,
  pinned,
}: {
  action: NavigationAction
  pinned?: boolean
}) {
  const { theme } = useNativeNavigationTheme()
  if (!PortraitHost || !action.portrait) return null
  return (
    <PortraitHost
      {...action.portrait}
      name={action.label}
      identifier={action.id}
      pinned={pinned}
      ringColor={theme.colors.primary}
      disabled={!!action.disabled}
      style={pinned ? hiddenHost : { width: 44, height: 44 }}
      onSelect={action.onPress}
    />
  )
}

export function NavigationSearchFont({
  typography,
  accessory,
  submitKey,
  prompt,
}: {
  submitKey?: string
  prompt?: { full: string; compact: string }
  typography: Typography
  accessory?: Pick<NavigationAction, 'id' | 'label' | 'systemImage' | 'onPress'>
}) {
  if (!SearchFontHost) return null
  return (
    <SearchFontHost
      typography={fontDescriptor(typography)}
      submitKey={submitKey}
      searchPrompt={prompt}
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

export function systemActionToolbar(
  { groups }: NavigationToolbarProps,
  typography: Typography,
  tint: string
) {
  if (
    !SearchFontHost ||
    groups.some((group) =>
      group.some((item) => 'control' in item || 'portrait' in item || 'value' in item)
    )
  )
    return null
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
      typography={fontDescriptor(typography)}
      groups={descriptors}
      actionTint={tint}
      onNavigationAction={(event) => actions.get(event.nativeEvent.id)?.()}
      style={hiddenHost}
    />
  )
}
