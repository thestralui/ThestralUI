import {
  createStyledHOC,
  getTokenValue,
  styled,
  useThemeScheme,
  Text,
  type Token,
} from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { useState } from 'react'
import { I18nManager, StyleSheet, type NativeSyntheticEvent } from 'react-native'
import { useDirection } from '@thestralui/use-direction'
import { PlainFrame } from './materialFrame.native'
import { MenuFallback } from './MenuFallback'
import { useNativeMenu } from './useNativeMenu'
import { useButtonTypography } from './useControlTypography'
import { FallbackButton } from './FallbackButton'
import { isGlassEnabled } from './material'
import {
  isSystemGlassPlatform,
  nativeGlassLayout,
  useMaterialColor,
} from './nativeAppearance'
import { loadGlassModules } from './nativeModules'
import type { GlassButtonProps } from './types'

const { NativeButton } = loadGlassModules()
const Frame = styled(YStack, { displayName: 'GlassButton' })
type Size = { width: number; height: number }
const minimumSize = { width: 44, height: 44 }
const minimumBounds = { minWidth: 44, minHeight: 44 }
function resolveInset(value: unknown, minimum?: number) {
  const points =
    typeof value === 'string' ? getTokenValue(value as Token, 'space') : value
  if (typeof points === 'number' && Number.isFinite(points))
    return Math.max(minimum ?? 0, points)
}

const SystemButton =
  NativeButton &&
  styled(
    function SystemControl({
      style,
      materialAppearance,
      materialColor,
      highlightedTint,
      labelColor,
      symbolColor,
      menu,
      accessibilityValue,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': now,
      'aria-valuetext': text,
      ...props
    }: any) {
      const nativeMenu = useNativeMenu(menu)
      const controlTint = useMaterialColor(materialColor)
      const controlHighlightedTint = useMaterialColor(highlightedTint)
      const foregroundColor = useMaterialColor(labelColor)
      const systemImageColor = useMaterialColor(symbolColor)
      const scheme = useThemeScheme()
      const [size, setSize] = useState<Size>()
      const resolved = StyleSheet.flatten(style) ?? {}
      const radius = resolved.borderRadius ?? resolved.borderTopLeftRadius
      const frame = nativeGlassLayout(resolved, true)
      const measureInitialSize =
        !!props.title && !size && frame.width == null && frame.height == null
      const compactFill = props.filled && props.compactHeight > 0
      const padding =
        resolved.paddingHorizontal ?? resolved.paddingInline ?? resolved.padding
      const direction = resolved.direction === 'inherit' ? undefined : resolved.direction
      const rtl = useDirection(direction, I18nManager.isRTL ? 'rtl' : 'ltr') === 'rtl'
      // The native style compiler expands px to physical edges. Preserve logical overrides in RTL.
      const leading =
        resolved.paddingStart ??
        resolved.paddingInlineStart ??
        (rtl ? resolved.paddingRight : resolved.paddingLeft) ??
        padding
      const trailing =
        resolved.paddingEnd ??
        resolved.paddingInlineEnd ??
        (rtl ? resolved.paddingLeft : resolved.paddingRight) ??
        padding
      const minimum = props.title
        ? (getTokenValue('2' as Token, 'space') ?? props.typography.size / 2)
        : undefined
      // UIKit supplies the intrinsic content size. Authored Yoga dimensions retain precedence.
      return (
        <NativeButton
          {...props}
          {...(menu?.length ? nativeMenu : {})}
          accessible={false}
          measureInitialSize={measureInitialSize}
          preferredWidthInLayout={(size ?? minimumSize).width}
          controlValue={
            min != null || max != null || now != null || text != null
              ? {
                  min: min ?? accessibilityValue?.min,
                  max: max ?? accessibilityValue?.max,
                  now: now ?? accessibilityValue?.now,
                  text: text ?? accessibilityValue?.text,
                }
              : accessibilityValue
          }
          minimumTitleInset={minimum}
          compactLeadingInset={props.title ? resolveInset(leading, minimum) : undefined}
          compactTrailingInset={props.title ? resolveInset(trailing, minimum) : undefined}
          fillStrokeWidth={
            compactFill ? (resolved.borderWidth ?? resolved.borderTopWidth) : undefined
          }
          fillStrokeColor={
            compactFill ? (resolved.borderColor ?? resolved.borderTopColor) : undefined
          }
          controlTint={controlTint}
          materialBackgroundColor={
            materialAppearance &&
            (materialAppearance !== scheme || (props.systemImage && !props.title))
              ? controlTint
              : undefined
          }
          controlHighlightedTint={controlHighlightedTint}
          foregroundColor={foregroundColor}
          systemImageColor={systemImageColor}
          colorScheme={materialAppearance ?? scheme}
          cornerRadius={typeof radius === 'number' ? radius : undefined}
          style={[size ?? (measureInitialSize ? minimumBounds : minimumSize), frame]}
          onIntrinsicSize={(event: NativeSyntheticEvent<Size>) =>
            setSize({ width: event.nativeEvent.width, height: event.nativeEvent.height })
          }
        />
      )
    },
    { displayName: 'GlassButton' },
    {
      ownsNativePress: 'controlShape',
      inlineProps: new Set([
        'title',
        'typography',
        'contentSizeCategory',
        'systemImage',
        'leadingSystemImage',
        'titleUnderline',
        'systemImageSize',
        'symbolEffect',
        'compactHeight',
        'compactWidth',
        'imagePlacement',
        'preserveDisabledTitleColor',
        'prominent',
        'filled',
        'controlShape',
        'materialAppearance',
        'materialColor',
        'highlightedTint',
        'labelColor',
        'symbolColor',
        'controlLabel',
        'controlID',
        'controlHint',
        'controlSelected',
        'controlExpanded',
        'controlDisabled',
        'onActivate',
        'menu',
        'menuTrigger',
        'menuSelection',
      ]),
    }
  )

export const GlassButton = createStyledHOC(Frame, (props: GlassButtonProps, ref) => {
  const typography = useButtonTypography(props)
  if (!SystemButton && (props.filled || !isSystemGlassPlatform()))
    return <FallbackButton {...props} />
  const {
    title,
    systemImage,
    leadingSystemImage,
    titleUnderline,
    systemImageSize,
    systemImageColor,
    symbolEffect,
    compactHeight,
    compactWidth,
    imagePlacement,
    shape = 'capsule',
    materialAppearance,
    highlightedTint,
    prominent = false,
    filled = false,
    tint,
    foregroundColor,
    disabledForegroundColor,
    onPress,
    menu,
    menuTrigger,
    menuSelection,
    children,
    testID,
    accessibilityLabel,
    'aria-label': ariaLabel,
    accessibilityHint,
    accessibilityState,
    disabled,
    'aria-disabled': ariaDisabled,
    'aria-pressed': pressed,
    'aria-expanded': expanded,
    role,
    accessibilityRole,
    accessible,
    ...rest
  } = props
  const label = ariaLabel ?? accessibilityLabel
  const enabled = isGlassEnabled({
    disabled,
    'aria-disabled': ariaDisabled,
    accessibilityState,
    passThrough: rest.passThrough,
  })
  delete rest.size
  delete rest.typographyRole
  delete rest.surface
  delete rest.opaqueTint
  if (!SystemButton) {
    const control = (trigger = {}) => (
      <PlainFrame
        {...rest}
        ref={ref as any}
        role={role ?? 'button'}
        accessible={accessible}
        accessibilityRole={accessibilityRole}
        accessibilityState={accessibilityState}
        aria-expanded={expanded}
        testID={testID}
        accessibilityLabel={label}
        disabled={!enabled}
        onPress={onPress}
        {...trigger}
      >
        {children ?? <Text {...typography.text}>{title ?? label}</Text>}
      </PlainFrame>
    )
    return menu?.length ? (
      <MenuFallback button={props}>{control}</MenuFallback>
    ) : (
      control()
    )
  }
  return (
    <SystemButton
      key={testID}
      {...rest}
      ref={ref}
      title={title}
      typography={typography.token}
      systemImage={systemImage}
      leadingSystemImage={leadingSystemImage}
      titleUnderline={titleUnderline}
      systemImageSize={systemImageSize}
      symbolColor={systemImageColor}
      symbolEffect={symbolEffect}
      compactHeight={compactHeight}
      compactWidth={compactWidth}
      imagePlacement={imagePlacement}
      controlShape={shape}
      materialAppearance={materialAppearance}
      highlightedTint={highlightedTint}
      prominent={prominent}
      filled={filled}
      materialColor={tint}
      labelColor={
        !enabled && disabledForegroundColor != null
          ? disabledForegroundColor
          : foregroundColor
      }
      preserveDisabledTitleColor={!enabled && disabledForegroundColor != null}
      menu={menu}
      menuTrigger={menuTrigger}
      menuSelection={menuSelection}
      onActivate={
        enabled && (!menu?.length || menuTrigger === 'longPress') ? onPress : undefined
      }
      controlLabel={label}
      controlID={testID}
      controlHint={accessibilityHint}
      controlSelected={accessibilityState?.selected ?? pressed === true}
      controlExpanded={expanded ?? accessibilityState?.expanded}
      controlDisabled={!enabled}
    />
  )
})
