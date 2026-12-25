import { createStyledHOC, styled, useTheme, useThemeScheme, View } from '@thestralui/core'
import { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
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
    joined,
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
    const nativeMenu = useNativeMenu(menu, undefined, props.menuSelection === 'single')
    const controlTint = useMaterialColor(materialColor)
    const foregroundColor = useMaterialColor(labelColor)
    const systemImageColor = useMaterialColor(symbolColor)
    const scheme = useThemeScheme()
    const theme = useTheme()
    const [size, setSize] = useState<Size>()
    const [menuOpen, setMenuOpen] = useState(false)
    const resolved = StyleSheet.flatten(style) ?? {}
    const frame = { ...nativeGlassLayout(resolved, true) }
    // The native size is a preference. Keep it inside the available column
    // and let rows share the available space with adjacent actions.
    if (frame.width == null) {
      frame.maxWidth ??= '100%'
      frame.flexShrink ??= 1
    }
    // Group.Item supplies a pair of square corners on each shared edge.
    // The system button can only round all four corners together. Let the
    // host draw this frame and keep the native control for touch and focus.
    const buttonVariant = joined
      ? 'plain'
      : (props.buttonVariant ??
        (isAndroid && !props.filterChip
          ? props.filled
            ? 'filled'
            : props.prominent
              ? 'tinted'
              : undefined
          : undefined))
    if (joined) {
      Object.assign(frame, {
        overflow: 'hidden',
        borderRadius: props.controlShape === 'roundedRectangle' ? 12 : 9999,
        ...(props.buttonVariant === 'bordered' && {
          borderWidth: 1,
          borderColor: controlTint ?? theme['border-color']?.val ?? theme.color?.val,
        }),
        backgroundColor:
          resolved.backgroundColor ??
          (props.buttonVariant !== 'bordered' && props.buttonVariant !== 'plain'
            ? (controlTint ?? theme['background-hover']?.val ?? theme.background?.val)
            : undefined),
      })
      for (const key of Object.keys(resolved)) {
        if (key.startsWith('border'))
          Object.assign(frame, { [key]: resolved[key as keyof typeof resolved] })
      }
    }

    const measureInitialSize =
      !!props.title && !size && frame.width == null && frame.height == null
    if (isAndroid) {
      // A titled single-selection menu suppresses its native image. An
      // icon-only trigger owns that slot and needs no duplicate accessory.
      const leading = !props.filterChip && props.leadingSystemImage
      const accessory =
        leading &&
        (props.systemImage || (props.title && props.menuSelection === 'single'))
      if (props.title && !props.filterChip && frame.height === 'auto') delete frame.height
      const dimensions = size ?? { width: 48, height: 48 }
      const action = (
        <Host
          ref={props.ref}
          testID={props.controlID}
          nativeID={props.nativeID}
          accessible={false}
          importantForAccessibility={
            props.importantForAccessibility ??
            (props['aria-hidden'] ? 'no-hide-descendants' : undefined)
          }
          configuration={{
            title: props.title,
            buttonVariant,
            controlSize: props.buttonVariant ? props.controlSize : undefined,
            systemImageSize: props.buttonVariant ? props.systemImageSize : undefined,
            systemImage: props.systemImage ?? (leading || undefined),
            leadingSystemImage: props.filterChip ? props.leadingSystemImage : undefined,
            imagePlacement:
              leading && !props.systemImage ? 'leading' : props.imagePlacement,
            dark: (materialAppearance ?? scheme) === 'dark',
            label: props.controlLabel,
            accessible: props.controlAccessible,
            focusable: props.controlFocusable,
            hint: props.controlHint,
            role: props.role ?? props.accessibilityRole,
            expanded: props.controlExpanded ?? (menu?.length ? menuOpen : undefined),
            selected: props.controlSelected,
            disabled: props.controlDisabled,
            testID: props.controlID,
            filterChip: !!props.filterChip,
            single: props.menuSelection === 'single',
            longPress: props.menuTrigger === 'longPress',
          }}
          {...(menu?.length && {
            ...nativeMenu,
            onMenuDisplay: (event: Parameters<typeof nativeMenu.onMenuDisplay>[0]) => {
              nativeMenu.onMenuDisplay(event)
              setMenuOpen(true)
              onMenuOpenChange?.(true)
            },
            onMenuDismiss: () => {
              nativeMenu.onMenuDismiss()
              setMenuOpen(false)
              onMenuOpenChange?.(false)
            },
          })}
          accessibilityActions={accessibilityActions}
          onAccessibilityAction={onAccessibilityAction}
          onActivate={props.onActivate}
          onLayout={props.onLayout}
          style={accessory ? { width: '100%', height: '100%' } : [dimensions, frame]}
          onIntrinsicSize={({ nativeEvent }: NativeSyntheticEvent<Size>) =>
            setSize({ width: nativeEvent.width, height: nativeEvent.height })
          }
        />
      )
      if (!accessory) return action
      const pointSize =
        Number.isFinite(props.systemImageSize) && props.systemImageSize > 0
          ? props.systemImageSize
          : 18
      // Reserve equal room on both sides of the centered native title.
      const width = dimensions.width + 2 * (pointSize + 8)
      return (
        <View
          accessible={false}
          style={[{ width, height: dimensions.height, justifyContent: 'center' }, frame]}
        >
          {action}
          <View pointerEvents="none" style={{ position: 'absolute', start: 8 }}>
            <SystemSymbol
              name={leading}
              size={pointSize}
              color={systemImageColor ?? foregroundColor ?? theme.color?.val}
            />
          </View>
        </View>
      )
    }
    // UIKit supplies the intrinsic content size. Authored Yoga dimensions retain precedence.
    return (
      <Host
        {...props}
        buttonVariant={buttonVariant}
        {...(menu?.length && {
          ...nativeMenu,
          onMenuDisplay: (event: Parameters<typeof nativeMenu.onMenuDisplay>[0]) => {
            nativeMenu.onMenuDisplay(event)
            onMenuOpenChange?.(true)
          },
          onMenuDismiss: () => {
            nativeMenu.onMenuDismiss()
            onMenuOpenChange?.(false)
          },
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
      'joined',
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
    : (authoredTitle ?? (controlText(props.children) || undefined))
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
  const selected =
    (isAndroid && props.filterChip ? rest['aria-selected'] : undefined) ??
    accessibilityState?.selected ??
    pressed === true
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
        menu?.length ? JSON.stringify([testID, rest.nativeID, rest.id, enabled]) : testID
      }
      {...rest}
      ref={ref}
      buttonVariant={buttonVariant}
      // Check before style expansion. A standalone borderRadius={0} also
      // resolves to four zero corners but keeps its system appearance.
      joined={
        (rest.borderTopLeftRadius === 0 || rest.borderBottomRightRadius === 0) &&
        (rest.borderTopRightRadius === 0 || rest.borderBottomLeftRadius === 0)
      }
      title={title}
      controlSize={props.size}
      // UIKit maps both lg and xl to the large bezel. Use the title
      // token to distinguish xl, leaving the other system fonts intact.
      typography={
        props.typographyRole || props.size === 'xl' ? typography.token : undefined
      }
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
        (!isAndroid && props.accessible !== false && Number(props.tabIndex) !== -1
          ? title
          : undefined)
      }
      controlAccessible={props.accessible ?? Number(props.tabIndex) !== -1}
      controlFocusable={Number(props.tabIndex) !== -1}
      controlID={testID}
      controlHint={accessibilityHint}
      controlSelected={selected}
      controlExpanded={expanded ?? accessibilityState?.expanded}
      disabled={!enabled}
      controlDisabled={!enabled}
    />
  )
})
