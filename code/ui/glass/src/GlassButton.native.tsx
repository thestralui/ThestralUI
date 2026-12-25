import { createStyledHOC, styled, useThemeScheme } from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { useState } from 'react'
import { StyleSheet, type NativeSyntheticEvent } from 'react-native'
import { useNativeMenu } from './useNativeMenu'
import { useButtonTypography } from './useControlTypography'
import { getNativeCapabilities, isAndroid } from '@thestralui/constants'
import { controlText, nativeControlView } from '@thestralui/native'
import { isGlassEnabled } from './material'
import { nativeGlassLayout, useMaterialColor } from './nativeAppearance'
import { loadGlassModules } from './nativeModules'
import type { GlassButtonProps } from './types'

const { NativeButton } = loadGlassModules()
const Action = nativeControlView('Button')
const Chip = nativeControlView('SystemFilterChip')
const PullDown = nativeControlView('PullDownButton')
const PopUp = nativeControlView('PopUpButton')
export const usesUIKitButton = !isAndroid
const Frame = styled(YStack, { displayName: 'GlassButton' })
type Size = { width: number; height: number }
const minimumSize = { width: 44, height: 44 }
const minimumBounds = { minWidth: 44, minHeight: 44 }
const SystemButton = styled(
  function SystemControl({
    style,
    materialAppearance,
    materialColor,
    labelColor,
    symbolColor,
    menu,
    onMenuOpenChange,
    accessibilityValue,
    accessibilityActions,
    onAccessibilityAction,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': now,
    'aria-valuetext': text,
    ...props
  }: any) {
    const Host = props.filterChip
      ? Chip
      : menu
        ? props.menuSelection === 'single'
          ? PopUp
          : PullDown
        : props.buttonVariant && props.buttonVariant !== 'glass'
          ? Action
          : NativeButton
    const nativeMenu = useNativeMenu(menu)
    const controlTint = useMaterialColor(materialColor)
    const foregroundColor = useMaterialColor(labelColor)
    const systemImageColor = useMaterialColor(symbolColor)
    const scheme = useThemeScheme()
    const [size, setSize] = useState<Size>()
    const resolved = StyleSheet.flatten(style) ?? {}
    const frame = nativeGlassLayout(resolved, true)
    const measureInitialSize =
      !!props.title && !size && frame.width == null && frame.height == null
    if (isAndroid) {
      return (
        <Host
          ref={props.ref}
          testID={props.controlID}
          nativeID={props.nativeID}
          accessible={false}
          configuration={{
            title: props.title,
            buttonVariant: props.buttonVariant,
            controlSize: props.buttonVariant ? props.controlSize : undefined,
            systemImageSize: props.buttonVariant ? props.systemImageSize : undefined,
            systemImage: props.systemImage,
            leadingSystemImage: props.leadingSystemImage,
            imagePlacement: props.imagePlacement,
            dark: (materialAppearance ?? scheme) === 'dark',
            label: props.controlLabel,
            accessible: props.controlAccessible,
            focusable: props.controlFocusable,
            hint: props.controlHint,
            role: props.role ?? props.accessibilityRole,
            expanded: props.controlExpanded,
            selected: props.controlSelected,
            disabled: props.controlDisabled,
            testID: props.controlID,
            filterChip: !!props.filterChip,
            single: props.menuSelection === 'single',
            longPress: props.menuTrigger === 'longPress',
          }}
          {...(menu?.length ? nativeMenu : {})}
          accessibilityActions={accessibilityActions}
          onAccessibilityAction={onAccessibilityAction}
          onActivate={props.onActivate}
          onLayout={props.onLayout}
          style={[size ?? { width: 48, height: 48 }, frame]}
          onIntrinsicSize={({ nativeEvent }: NativeSyntheticEvent<Size>) =>
            setSize({ width: nativeEvent.width, height: nativeEvent.height })
          }
        />
      )
    }
    // UIKit supplies the intrinsic content size. Authored Yoga dimensions retain precedence.
    return (
      <Host
        {...props}
        {...(menu?.length && {
          ...nativeMenu,
          onMenuDisplay: (event: Parameters<typeof nativeMenu.onMenuDisplay>[0]) => {
            nativeMenu.onMenuDisplay(event)
            onMenuOpenChange?.(true)
          },
          onMenuDismiss: onMenuOpenChange && (() => onMenuOpenChange(false)),
        })}
        accessible={false}
        measureInitialSize={measureInitialSize}
        // UIKit anchors menus to the visible button, including when its
        // intrinsic height is smaller than the surrounding touch target.
        usesIntrinsicHeight={
          (!!props.buttonVariant || !!menu?.length) &&
          !!props.title &&
          props.controlShape !== 'circle' &&
          (frame.height == null || frame.height === 'auto')
        }
        preferredWidthInLayout={(size ?? minimumSize).width}
        controlRole={props.role ?? props.accessibilityRole}
        controlActions={accessibilityActions}
        onControlAction={onAccessibilityAction}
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
        controlTint={controlTint}
        foregroundColor={foregroundColor}
        systemImageColor={systemImageColor}
        colorScheme={materialAppearance}
        style={[size ?? (measureInitialSize ? minimumBounds : minimumSize), frame]}
        onIntrinsicSize={({ nativeEvent }: NativeSyntheticEvent<Size>) =>
          // UIKit reports the visible face. Keep the default tap area through
          // intrinsic updates, leaving authored dimensions last in the style.
          setSize({
            width: Math.max(minimumSize.width, nativeEvent.width),
            height: Math.max(minimumSize.height, nativeEvent.height),
          })
        }
      />
    )
  },
  { displayName: 'GlassButton' },
  {
    ownsNativePress: 'controlShape',
    inlineProps: new Set([
      'title',
      'buttonVariant',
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
      'controlSize',
      'prominent',
      'filled',
      'filterChip',
      'controlShape',
      'materialAppearance',
      'materialColor',
      'labelColor',
      'symbolColor',
      'controlLabel',
      'controlAccessible',
      'controlFocusable',
      'controlID',
      'controlHint',
      'controlSelected',
      'controlExpanded',
      'controlDisabled',
      'onActivate',
      'menu',
      'menuTrigger',
      'menuSelection',
      'onMenuOpenChange',
    ]),
  }
)

export const GlassButton = createStyledHOC(Frame, (props: GlassButtonProps, ref) => {
  const typography = useButtonTypography(props)
  const {
    title: authoredTitle,
    buttonVariant,
    systemImage,
    leadingSystemImage,
    titleUnderline,
    systemImageSize,
    systemImageColor,
    symbolEffect,
    compactHeight,
    compactWidth,
    imagePlacement,
    shape,
    materialAppearance,
    prominent = false,
    filled = false,
    tint,
    foregroundColor,
    disabledForegroundColor,
    onPress,
    menu,
    menuTrigger,
    menuSelection,
    testID,
    accessibilityLabel,
    'aria-label': ariaLabel,
    accessibilityHint,
    accessibilityState,
    disabled,
    'aria-disabled': ariaDisabled,
    'aria-pressed': pressed,
    'aria-expanded': expanded,
    ...rest
  } = props
  delete rest.children
  delete rest.accessible
  delete rest.matchRowHeight
  const label = ariaLabel ?? accessibilityLabel
  const title = buttonVariant
    ? controlText(props.children) || authoredTitle || (!systemImage ? label : undefined)
    : authoredTitle
  if (process.env.NODE_ENV !== 'production' && buttonVariant) {
    if (buttonVariant === 'glass' && !getNativeCapabilities().liquidGlassActive)
      console.warn(
        'Button uses the standard system style where Liquid Glass is unavailable.'
      )
    if (
      isAndroid &&
      systemImage &&
      getNativeCapabilities().modules.ThestralMaterialControls?.hasSymbol?.(
        systemImage
      ) === false
    )
      console.warn(
        'This Button icon has no Material equivalent. The button uses its title or accessible label.'
      )
    if (!title && !systemImage)
      console.warn(
        'A native Button needs a text child, system symbol or accessible label.'
      )
  }
  const enabled = isGlassEnabled({
    disabled,
    'aria-disabled': ariaDisabled,
    accessibilityState,
    passThrough: rest.passThrough,
  })
  const selected = accessibilityState?.selected ?? pressed === true
  // A selected UIKit glass button can request inverse title ink while the
  // transparent material still shows a light page. Supply a matched pair
  // when the caller has left both colors to the theme.
  const selectedPalette =
    !isAndroid &&
    selected &&
    title &&
    !buttonVariant &&
    !materialAppearance &&
    tint == null &&
    foregroundColor == null
  // UIKit's small tinted capsule puts accent ink on an accent wash. Use
  // the theme's text color for an unstyled chip and keep the system fill.
  const defaultChipInk =
    !isAndroid &&
    props.filterChip &&
    tint == null &&
    foregroundColor == null &&
    systemImageColor == null
  delete rest.highlightedTint
  delete rest.size
  delete rest.typographyRole
  delete rest.surface
  delete rest.opaqueTint
  return (
    <SystemButton
      key={
        isAndroid && menu?.length
          ? JSON.stringify([testID, rest.nativeID, enabled])
          : testID
      }
      {...rest}
      ref={ref}
      buttonVariant={buttonVariant}
      title={title}
      controlSize={props.size}
      typography={props.typographyRole ? typography.token : undefined}
      systemImage={systemImage}
      leadingSystemImage={leadingSystemImage}
      titleUnderline={titleUnderline}
      systemImageSize={systemImageSize}
      symbolColor={systemImageColor}
      symbolEffect={symbolEffect}
      compactHeight={compactHeight}
      compactWidth={compactWidth}
      imagePlacement={imagePlacement}
      controlShape={shape ?? 'automatic'}
      materialAppearance={materialAppearance}
      prominent={prominent}
      filled={filled}
      materialColor={selectedPalette ? 'background-press' : tint}
      labelColor={
        !enabled && disabledForegroundColor != null
          ? disabledForegroundColor
          : selectedPalette || defaultChipInk
            ? 'color'
            : foregroundColor
      }
      menu={menu}
      menuTrigger={menuTrigger}
      menuSelection={menuSelection}
      onActivate={
        enabled && (!menu?.length || menuTrigger === 'longPress') ? onPress : undefined
      }
      controlLabel={
        label ??
        (!isAndroid && props.accessible !== false && props.tabIndex !== -1
          ? title
          : undefined)
      }
      controlAccessible={props.accessible ?? props.tabIndex !== -1}
      controlFocusable={props.tabIndex !== -1}
      controlID={testID}
      controlHint={accessibilityHint}
      controlSelected={selected}
      controlExpanded={expanded ?? accessibilityState?.expanded}
      controlDisabled={!enabled}
    />
  )
})
