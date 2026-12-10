import { useState } from 'react'
import { presentationCorners } from './presentationMetrics'
import {
  Text,
  View,
  getTokenValue,
  isAndroid,
  useTheme,
  type Token,
} from '@thestralui/core'
import { useButtonTypography } from './useControlTypography'
import { isGlassEnabled } from './material'
import { MenuFallback } from './MenuFallback'
import { Glass } from './Glass'
import type { GlassButtonProps } from './types'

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
  return (
    <>
      <View
        aria-hidden
        pointerEvents="none"
        position="absolute"
        top={0}
        right={0}
        bottom={0}
        left={0}
        justifyContent="center"
      >
        <View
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
        minWidth={0}
        maxWidth="100%"
        flexShrink={1}
        flexDirection={button.flexDirection}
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

export function FallbackButton({
  typographyRole,
  size: titleSize,
  menu,
  menuTrigger,
  menuSelection: _selection,
  title,
  contentSizeCategory: _category,
  materialAppearance: _appearance,
  highlightedTint: _highlightedTint,
  systemImage: _symbol,
  systemImageSize: _symbolSize,
  systemImageColor: _symbolColor,
  symbolEffect: _symbolEffect,
  compactHeight,
  compactWidth: _compactWidth,
  imagePlacement,
  foregroundColor,
  disabledForegroundColor: _disabledForegroundColor,
  shape = 'capsule',
  prominent,
  filled,
  children,
  tint,
  opaqueTint,
  surface,
  ...props
}: GlassButtonProps) {
  const typography = useButtonTypography({ typographyRole, size: titleSize })
  const theme = useTheme()
  const solid = prominent || filled
  const brand = solid && theme['accent-background'] && theme['accent-color']
  const fill = surface ?? tint ?? (brand ? 'accent-background' : 'color')
  const color =
    foregroundColor ??
    (solid ? (brand && !surface && !tint ? 'accent-color' : 'background') : 'color')
  const enabled = isGlassEnabled(props)
  const Frame = solid ? View : Glass
  const size = solid && isAndroid ? 48 : 44
  const rectangular = shape === 'roundedRectangle'
  const radius =
    props.borderRadius ??
    getTokenValue((rectangular ? 'xl' : 'full') as Token, 'radius') ??
    (rectangular ? presentationCorners.roundedRectangle : presentationCorners.capsule)
  const direction = props.flexDirection ?? (imagePlacement === 'top' ? 'column' : 'row')
  const compact =
    solid && title && shape !== 'circle' && compactHeight && compactHeight > 0
  const content = children ?? (
    <Text {...typography.text} color={color}>
      {title ?? props['aria-label'] ?? props.accessibilityLabel}
    </Text>
  )
  const control = (trigger = {}) => (
    <Frame
      role="button"
      cursor="pointer"
      alignItems="center"
      justifyContent="center"
      flexDirection={direction}
      borderRadius={radius}
      minWidth={size}
      minHeight={size}
      {...(solid
        ? ({
            backgroundColor: fill,
            borderWidth: 0,
            outlineColor: 'focus-visible:outline-color',
            outlineWidth: 'focus-visible:2px',
            outlineStyle: 'focus-visible:solid',
            opacity: enabled ? 'hover:0.96 press:0.92' : 0.48,
          } as const)
        : {
            tint: tint ?? 'background/86',
            opaqueTint:
              tint == null
                ? 'Preserve the drawn action’s label contrast over media.'
                : opaqueTint,
            surface,
            interactive: true,
            opacity: enabled ? undefined : 0.48,
          })}
      {...props}
      {...(compact ? { backgroundColor: 'transparent', borderWidth: 0 } : {})}
      {...trigger}
    >
      {compact ? (
        <CompactContent
          height={compactHeight}
          fill={fill}
          radius={radius}
          button={{ ...props, flexDirection: direction }}
        >
          {content}
        </CompactContent>
      ) : (
        content
      )}
    </Frame>
  )
  return menu?.length ? (
    <MenuFallback button={{ ...props, title, menu, menuTrigger }}>{control}</MenuFallback>
  ) : (
    control()
  )
}
