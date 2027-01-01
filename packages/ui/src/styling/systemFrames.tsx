import { useContext, useReducer, useState, type ComponentType } from 'react'
import { getThemeStateContext } from './theme/useThemeState'
import { useRawThemeState } from './theme/useTheme'
import { contrastingColor, readableText } from './nativeContrast'
import { processColor } from './ports/native-host'
import { useThemeScheme } from './theme/useThemeName'
import { hooks } from './hosts'
import type {
  DisclosureProps,
  SystemCardProps,
  SystemListItemProps,
  SystemProgressProps,
  SystemSeparatorProps,
  SystemTabsProps,
} from './systemComponents'

type Renderer<T> = (dark: boolean, props: T) => React.ReactNode

function secondaryInk(foreground: number, background: number, placeholder: unknown) {
  if (typeof placeholder === 'number' && readableText(placeholder, background)) {
    return placeholder
  }
  // The title already passes. Find the lowest 8-bit opacity that still
  // gives the subtitle 4.5:1 contrast against the same cell background.
  const rgb = foreground & 0xffffff
  let low = 0
  let high = foreground >>> 24
  while (low < high) {
    const alpha = (low + high) >>> 1
    if (readableText((alpha << 24) | rgb, background)) high = alpha
    else low = alpha + 1
  }
  return ((low << 24) | rgb) >>> 0
}

function surfaceColors(theme: import('./types/types').ThemeParsed) {
  const foreground = processColor(theme.color?.val)
  if (typeof foreground !== 'number') return
  // React children on cards use the current theme foreground. Prefer the
  // raised surface, then the page itself, and only then a contrasting fill.
  for (const fill of [
    theme['background-active']?.val,
    theme.background?.val,
    contrastingColor(foreground),
  ]) {
    if (typeof fill !== 'string') continue
    const background = processColor(fill)
    if (typeof background !== 'number' || background >>> 24 !== 255) continue
    if (!readableText(foreground, background)) continue
    return {
      fill,
      contrastBackground: background,
      rowForeground: foreground,
      placeholder: theme['placeholder-color']?.val,
    }
  }
}

export function bindSystemComponents(
  {
    NativeAccordion,
    NativeCollapsible,
    NativeListItem,
    NativeTabs,
    NativeSegments,
  }: Record<
    | 'NativeAccordion'
    | 'NativeCollapsible'
    | 'NativeListItem'
    | 'NativeTabs'
    | 'NativeSegments',
    ComponentType<Record<string, unknown>>
  >,
  android: () => boolean,
  useRowSize: (height: number) => { style: unknown; onInputSize: unknown },
  renderProgress: Renderer<SystemProgressProps>,
  renderSeparator: Renderer<SystemSeparatorProps>,
  renderCard: (dark: boolean, props: SystemCardProps, fill?: string) => React.ReactNode
) {
  function useSurface() {
    // Standalone hosts without a provider retain UIKit defaults.
    const standalone = !useContext(getThemeStateContext())
    const { scheme, theme } = useRawThemeState(
      standalone ? { passThrough: true } : { forceClassName: true },
      standalone
    )
    const dark = scheme === 'dark'
    const colors = dark && !android() && theme ? surfaceColors(theme) : undefined
    return { dark, colors }
  }

  function SystemProgress(props: SystemProgressProps) {
    return renderProgress(useThemeScheme() === 'dark', props)
  }

  function SystemDisclosure({
    component,
    testID,
    ref,
    style,
    onLayout,
    onPress,
    ...props
  }: DisclosureProps) {
    const Host = component === 'Accordion' ? NativeAccordion : NativeCollapsible
    const dark = useThemeScheme() === 'dark'
    const material = android()
    const row = useRowSize(material ? 56 : 44)
    const interactive = !!onPress && !props.locked && !props.disabled
    return (
      <Host
        ref={ref}
        accessible={false}
        testID={material ? testID : undefined}
        onLayout={onLayout}
        style={[row.style, style]}
        onInputSize={row.onInputSize}
        configuration={{
          ...props,
          dark,
          testID,
          direction: props.direction ?? (hooks.getBaseViews?.().isRTL ? 'rtl' : 'ltr'),
          ...(material && {
            title: props.label,
            heading: component === 'Accordion',
            interactive,
          }),
        }}
        onActivate={interactive ? onPress : undefined}
      />
    )
  }

  function SystemListItem({
    ref,
    style,
    onLayout,
    onPress,
    ...props
  }: SystemListItemProps) {
    const { dark, colors } = useSurface()
    const material = android()
    const row = useRowSize(
      material ? (props.subtitle ? 72 : 56) : props.subtitle ? 60 : 44
    )
    return (
      <NativeListItem
        ref={ref}
        accessible={false}
        testID={material ? props.testID : undefined}
        onLayout={onLayout}
        style={[row.style, style]}
        onInputSize={row.onInputSize}
        configuration={{
          ...props,
          dark,
          // The enclosing card or group owns the fill. UIKit defaults both
          // the table and its cell to systemBackground when this is omitted.
          ...(!material && { rowBackground: 0 }),
          ...(colors && {
            rowForeground: colors.rowForeground,
            rowSecondary: props.subtitle
              ? secondaryInk(
                  colors.rowForeground,
                  colors.contrastBackground,
                  processColor(colors.placeholder)
                )
              : undefined,
          }),
          interactive: !!onPress,
          direction: props.direction ?? (hooks.getBaseViews?.().isRTL ? 'rtl' : 'ltr'),
        }}
        onActivate={props.disabled ? undefined : onPress}
      />
    )
  }

  function SystemSeparator(props: SystemSeparatorProps) {
    return renderSeparator(useThemeScheme() === 'dark', props)
  }

  function SystemCard(props: SystemCardProps) {
    const { dark, colors } = useSurface()
    return renderCard(dark, props, colors?.fill)
  }

  // The Glass segmented control and in-page Tabs share one controlled selection
  // binding. Reconcile even when the owner rejects a native edit.
  function SystemTabs({
    ref,
    style,
    onLayout,
    onValueChange,
    ...props
  }: SystemTabsProps) {
    const dark = useThemeScheme() === 'dark'
    const material = android()
    const Host = material ? NativeTabs : NativeSegments
    const [height, setHeight] = useState(material ? 48 : 44)
    const [revision, reconcile] = useReducer((n: number) => n + 1, 0)
    const disabled = props.disabled || !props.options.length
    return (
      <Host
        ref={ref}
        accessible={false}
        testID={android() ? props.testID : undefined}
        onLayout={onLayout}
        style={[{ alignSelf: 'stretch', height, maxWidth: '100%' }, style]}
        configuration={{
          ...props,
          ...(material && { dark, scheme: dark ? 'dark' : 'light' }),
          disabled,
          revision,
          kind: 'segments',
          direction: props.direction ?? (hooks.getBaseViews?.().isRTL ? 'rtl' : 'ltr'),
        }}
        {...(!material && {
          onInputSize: ({ nativeEvent }: { nativeEvent: { height: number } }) => {
            if (nativeEvent.height > 0) setHeight(nativeEvent.height)
          },
        })}
        onInputChange={({ nativeEvent }: { nativeEvent: { value: string } }) => {
          if (
            !disabled &&
            props.options.some(
              (item) => item.value === nativeEvent.value && !item.disabled
            )
          )
            onValueChange(nativeEvent.value)
          reconcile()
        }}
      />
    )
  }

  return {
    SystemProgress,
    SystemDisclosure,
    SystemCard,
    SystemListItem,
    SystemSeparator,
    SystemTabs,
  }
}
