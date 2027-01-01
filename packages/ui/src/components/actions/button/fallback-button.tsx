import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useState } from 'react'
import {
  compactMenuTitleInset,
  compactOutlineInset,
  minimumControlSize,
  presentationCorners,
} from '../../overlays/presentation/presentation-metrics'
import { Text } from '../../../styling/types/native-view'
import { View } from '../../../styling/types/native-view'
import { getToken, getTokenValue } from '../../../styling/config'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { useTheme } from '../../../styling/theme/useTheme'
import { type Token } from '../../../styling/types/types'
import { useButtonTypography } from './use-button-typography'
import { isGlassEnabled } from '../../surfaces/glass/material'
import { MenuFallback } from '../../overlays/menu/menu-fallback'
import { Glass } from '../../surfaces/glass/glass.same-style'
import type { GlassButtonProps, GlassProps } from '../../surfaces/glass/glass.types'

function CompactContent({
  height,
  fill,
  radius,
  button,
  children,
}: {
  height: number
  fill: GlassButtonProps['surface']
  radius: GlassButtonProps['borderRadius']
  button: GlassButtonProps
  children: React.ReactNode
}) {
  const [contentHeight, setContentHeight] = useState(0)
  const stroke =
    typeof button.borderWidth === 'string'
      ? getTokenValue(button.borderWidth as Token, 'space')
      : button.borderWidth
  const inset =
    isAndroid && typeof stroke === 'number' && stroke > 0
      ? compactOutlineInset(stroke)
      : undefined
  return (
    <>
      <View
        aria-hidden
        pointerEvents="none"
        position="absolute"
        top={
          button.paddingTop ??
          button.paddingVertical ??
          button.paddingBlock ??
          button.padding ??
          0
        }
        right={
          button.paddingRight ??
          button.paddingHorizontal ??
          button.paddingInline ??
          button.padding ??
          0
        }
        bottom={
          button.paddingBottom ??
          button.paddingVertical ??
          button.paddingBlock ??
          button.padding ??
          0
        }
        left={
          button.paddingLeft ??
          button.paddingHorizontal ??
          button.paddingInline ??
          button.padding ??
          0
        }
        justifyContent="center"
      >
        <View
          {...(button.compactWidth &&
            button.compactWidth > 0 && {
              width: button.compactWidth,
              maxWidth: '100%',
              alignSelf: 'center',
            })}
          height={Math.max(height, contentHeight)}
          maxHeight="100%"
          backgroundColor={fill}
          borderRadius={radius}
          borderWidth={button.borderWidth ?? 0}
          borderColor={button.borderColor}
          borderStyle={button.borderStyle}
        />
      </View>
      <View
        {...(isWeb && { position: 'relative' as const })}
        minWidth={0}
        maxWidth="100%"
        flexShrink={1}
        flexDirection={button.flexDirection}
        paddingVertical={inset}
        alignItems="center"
        justifyContent="center"
        gap={button.gap}
        onLayout={({ nativeEvent }) => setContentHeight(nativeEvent.layout.height)}
      >
        {children}
      </View>
    </>
  )
}

export function FallbackButton(props: Parameters<typeof FallbackButtonContent>[0]) {
  if (!useDrawnControl('GlassButton', 'FallbackButton')) return null
  return <FallbackButtonContent {...props} />
}

function FallbackButtonContent({
  filledFrame,
  filterChip: _filterChip,
  buttonVariant: _buttonVariant,
  leadingSystemImage: _leadingSystemImage,
  materialIconFrame: MaterialIconFrame,
  typographyRole,
  size: titleSize,
  menu,
  menuTrigger,
  menuSelection,
  onMenuOpenChange: _menuOpenChange,
  title,
  titleUnderline,
  contentSizeCategory: _category,
  materialAppearance: _appearance,
  highlightedTint,
  systemImage: _symbol,
  systemImageSize: _symbolSize,
  systemImageColor,
  symbolEffect: _symbolEffect,
  compactHeight,
  compactWidth,
  matchRowHeight,
  imagePlacement,
  foregroundColor,
  disabledForegroundColor,
  shape = 'capsule',
  prominent,
  filled,
  children,
  tint,
  opaqueTint,
  surface,
  ...props
}: GlassButtonProps & {
  materialIconFrame?: React.ComponentType<
    GlassProps & { pressedInk?: GlassProps['tint'] }
  >
  filledFrame?: React.ComponentType<
    React.ComponentProps<typeof View> & {
      renderInsetTitle?: (
        padding: React.ComponentProps<typeof View>['style']
      ) => React.ReactNode
    }
  >
  minimumTitleInset?: number
}) {
  const typography = useButtonTypography({ typographyRole, size: titleSize })
  const theme = useTheme()
  const solid = prominent || filled
  const brand = solid && theme['accent-background'] && theme['accent-color']
  const fill = surface ?? tint ?? (brand ? 'accent-background' : 'color')
  const enabled = isGlassEnabled(props)
  // A filled Material action can specify a tonal disabled palette. Fading
  // the whole layer would also fade its label a second time over the fill.
  const disabledInk = isAndroid && solid && !enabled ? disabledForegroundColor : undefined
  // Android may apply view alpha per drawing operation. Composite a disabled
  // action as a unit so joined glyphs and overlapping icons fade only once.
  const fadeMaterial = isAndroid && !enabled && disabledInk == null
  const disabledOpacity = disabledInk != null ? 1 : isAndroid ? 0.64 : 0.48
  const color =
    disabledInk ??
    foregroundColor ??
    (solid ? (brand && !surface && !tint ? 'accent-color' : 'background') : 'color')
  const [pressed, setPressed] = useState(false)
  // A whole-control fade over an image can erase text contrast. An explicit
  // Android highlight replaces the material color and keeps the title opaque.
  const highlights = isAndroid && enabled && highlightedTint != null
  const contact = highlights && pressed ? highlightedTint : undefined
  // An Android material can be optically smaller than its touch
  // target. Keep press and selection semantics on the single outer host.
  const stretchIcon = isAndroid && matchRowHeight && shape === 'circle'
  const iconHeight = compactHeight ?? (stretchIcon ? minimumControlSize : undefined)
  const compactIcon =
    isAndroid &&
    !solid &&
    !title &&
    children != null &&
    (shape === 'circle' || shape === 'roundedRectangle') &&
    iconHeight &&
    iconHeight > 0
  // Fading a face over the same surface only dims the covered glyph. Put
  // the Material pressed state under the icon, clipped by its optical face.
  const iconFeedback =
    compactIcon && enabled && highlightedTint == null && !!(props.onPress || menu?.length)
  const trackPress = highlights || iconFeedback
  if (pressed && !trackPress) setPressed(false)
  const compactTitle =
    isAndroid &&
    !solid &&
    title &&
    shape !== 'circle' &&
    compactHeight &&
    compactHeight > 0
  const rectangular = shape === 'roundedRectangle'
  const radius =
    props.borderRadius ??
    getTokenValue((rectangular ? 'xl' : 'full') as Token, 'radius') ??
    (rectangular ? presentationCorners.roundedRectangle : presentationCorners.capsule)
  const direction = props.flexDirection ?? (imagePlacement === 'top' ? 'column' : 'row')
  const compact =
    solid && title && shape !== 'circle' && compactHeight && compactHeight > 0
  const textChild = typeof children === 'string' || typeof children === 'number'
  const content =
    !textChild && children != null ? (
      children
    ) : (
      <Text
        {...typography.text}
        {...(titleUnderline && {
          textDecorationLine: 'underline',
          textDecorationStyle: titleUnderline,
        })}
        color={color}
        flexShrink={1}
        minWidth={0}
        overflowWrap="anywhere"
        textAlign="center"
      >
        {textChild
          ? children
          : (title ?? props['aria-label'] ?? props.accessibilityLabel)}
      </Text>
    )
  const material = {
    tint: tint ?? ('background/86' as const),
    opaqueTint:
      tint == null
        ? 'Preserve the drawn action’s label contrast over media.'
        : opaqueTint,
    surface,
  }
  const layout = {
    ...(title &&
      children != null &&
      props['aria-label'] == null &&
      props.accessibilityLabel == null && { accessibilityLabel: title }),
    role: props.accessibilityRole == null ? 'button' : undefined,
    ...(fadeMaterial && { needsOffscreenAlphaCompositing: true }),
    cursor: 'pointer',
    ...(isWeb && (title || textChild) && shape !== 'circle' && { paddingInline: '3' }),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: direction,
    borderRadius: radius,
    minWidth:
      typeof props.width === 'number'
        ? Math.min(props.width, minimumControlSize)
        : minimumControlSize,
    maxWidth: '100%',
    flexShrink: 1,
    minHeight: minimumControlSize,
  } as const
  const interaction = {
    borderWidth: 0,
    outlineColor: 'focus-visible:outline-color',
    outlineWidth: 'focus-visible:2px',
    outlineStyle: 'focus-visible:solid',
    opacity: enabled ? 'hover:0.96 press:0.92' : disabledOpacity,
  } as const
  const control = (trigger = {}) => {
    const events: typeof props & Pick<GlassProps, 'onPressIn' | 'onPressOut'> = {
      ...props,
      ...trigger,
    }
    const feedback = trackPress
      ? {
          opacity: props.opacity ?? 1,
          onPressIn: (event: Parameters<NonNullable<GlassProps['onPressIn']>>[0]) => {
            setPressed(true)
            events.onPressIn?.(event)
          },
          onPressOut: (event: Parameters<NonNullable<GlassProps['onPressOut']>>[0]) => {
            setPressed(false)
            events.onPressOut?.(event)
          },
        }
      : undefined
    const paint =
      contact == null ? material : { ...material, tint: contact, surface: contact }
    if (compactTitle && filledFrame) {
      const Frame = filledFrame
      // When an Arabic menu title outgrows its face, the line can fill the
      // entire target. Leave room for the reader outline and separation
      // outside the face, preserving the label size and compact material.
      const protectTitle =
        menu?.length &&
        children == null &&
        typography.token.lineHeight > compactHeight &&
        /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(title)
      return (
        <Frame
          {...layout}
          paddingVertical={protectTitle ? compactMenuTitleInset : undefined}
          opacity={interaction.opacity}
          {...events}
          {...feedback}
          renderInsetTitle={(padding) => (
            <Glass
              {...paint}
              accessible={false}
              pointerEvents="none"
              borderRadius={radius}
              style={padding}
              flexShrink={1}
              flexDirection={direction}
              minHeight={compactHeight}
              minWidth={
                rectangular && compactWidth && compactWidth > 0 ? compactWidth : undefined
              }
              alignItems="center"
              justifyContent="center"
              gap={props.gap}
            >
              {content}
            </Glass>
          )}
        />
      )
    }
    if (compactIcon && MaterialIconFrame) {
      const iconWidth =
        rectangular && compactWidth && compactWidth > 0 ? compactWidth : iconHeight
      // A wrapping row can measure its remaining width as zero before Yoga
      // applies the touch minimum. A smaller face already fits that minimum.
      const fixedWidth = rectangular && iconWidth <= minimumControlSize
      if (stretchIcon) {
        // The adjacent title can grow with the system font. Let Yoga size the
        // target to this flex line so revealing either action shows the row.
        delete events.height
        delete (events as { h?: unknown }).h
        events.alignSelf = 'stretch'
      }
      return (
        <View {...layout} {...interaction} {...events} {...feedback}>
          <MaterialIconFrame
            pressedInk={iconFeedback && pressed ? (systemImageColor ?? color) : undefined}
            {...paint}
            pointerEvents="none"
            accessible={false}
            width={iconWidth}
            height={iconHeight}
            minWidth={fixedWidth ? iconWidth : undefined}
            maxWidth={fixedWidth ? undefined : '100%'}
            maxHeight="100%"
            borderRadius={radius}
            alignItems="center"
            justifyContent="center"
          >
            {content}
          </MaterialIconFrame>
        </View>
      )
    }
    if (solid || (!isWeb && title && children == null)) {
      const FilledFrame = filledFrame ?? View
      // Back translucent tints with a little of the inverse surface. Keep
      // the artwork visible and leave explicit foreground/fill pairs alone.
      const backTint =
        isWeb &&
        !compact &&
        (textChild || children == null) &&
        tint != null &&
        !opaqueTint &&
        surface == null &&
        events.backgroundColor == null &&
        foregroundColor == null
      return (
        <FilledFrame
          {...layout}
          {...interaction}
          // A gradient can pass through the ring color. Pair the stroke
          // with a one-pixel inner edge that also works on dark artwork.
          {...(backTint && {
            outlineColor: 'focus-visible:color-mix(in srgb, mauve-600 37%, mauve-950)',
            outlineOffset: 'focus-visible:1px',
            boxShadow: `focus-visible:0 0 0 1px color-mix(in srgb, ${getToken('mauve-600' as Token, 'color')} 90%, ${getToken('mauve-50' as Token, 'color')})`,
          })}
          {...events}
          {...feedback}
          backgroundColor={
            compact
              ? 'transparent'
              : (contact ??
                events.backgroundColor ??
                (backTint
                  ? 'color/52 dark:color/20'
                  : solid
                    ? fill
                    : (surface ??
                      (isAndroid && theme.surface ? 'surface' : 'background'))))
          }
          {...(compact && { borderWidth: 0 })}
        >
          {backTint && (
            <View
              aria-hidden
              pointerEvents="none"
              position="absolute"
              inset={0}
              zIndex={-1}
              borderRadius={radius}
              backgroundColor={tint}
            />
          )}
          {!solid && (
            <Glass
              {...paint}
              position="absolute"
              inset={0}
              pointerEvents="none"
              accessible={false}
              borderRadius={radius}
            />
          )}
          {compact ? (
            <CompactContent
              height={compactHeight}
              fill={contact ?? fill}
              radius={radius}
              button={{ ...props, compactWidth, flexDirection: direction }}
            >
              {content}
            </CompactContent>
          ) : (
            content
          )}
        </FilledFrame>
      )
    }
    return (
      <Glass
        {...layout}
        {...paint}
        interactive
        opacity={enabled ? undefined : disabledOpacity}
        {...events}
        {...feedback}
      >
        {content}
      </Glass>
    )
  }
  return menu?.length ? (
    <MenuFallback button={{ ...props, title, menu, menuTrigger, menuSelection }}>
      {control}
    </MenuFallback>
  ) : (
    control()
  )
}
