import { useReducer, useState, type ComponentType } from 'react'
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
  renderCard: Renderer<SystemCardProps>
) {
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
    const dark = useThemeScheme() === 'dark'
    const row = useRowSize(
      android() ? (props.subtitle ? 72 : 56) : props.subtitle ? 60 : 44
    )
    return (
      <NativeListItem
        ref={ref}
        accessible={false}
        testID={android() ? props.testID : undefined}
        onLayout={onLayout}
        style={[row.style, style]}
        onInputSize={row.onInputSize}
        configuration={{
          ...props,
          dark,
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
    return renderCard(useThemeScheme() === 'dark', props)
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
