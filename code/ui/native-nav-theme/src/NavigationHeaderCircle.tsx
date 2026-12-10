import { halfExtent } from './navigationMetrics'
import { Glass } from '@thestralui/glass'
import { useNativeNavigationTheme } from './index'
import { NavigationButton } from './NavigationButton'
import { Platform } from './navigationPrimitives'
import { hasHeaderSymbolControl, NavigationItemButton } from './navigationTypography'
import type { NavigationAction } from './stackTypes'

/** A single symbol circle shared by bar items and floating media headers. */
export function NavigationHeaderCircle({
  action,
  diameter,
  pointSize,
  tint,
  foregroundColor,
}: NonNullable<NavigationAction['symbolGlass']> & { action: NavigationAction }) {
  const { theme } = useNativeNavigationTheme()
  if (hasHeaderSymbolControl) {
    return (
      <NavigationItemButton
        action={{
          ...action,
          symbolGlass: { diameter, pointSize, tint, foregroundColor },
        }}
        dark={theme.dark}
      />
    )
  }
  const target = Math.max(Platform.OS === 'android' ? 48 : 44, diameter)
  return (
    <NavigationButton
      accessibilityRole="button"
      accessibilityLabel={action.label}
      accessibilityState={{
        selected: action.selected,
        expanded: action.expanded,
        disabled: action.disabled,
      }}
      testID={action.id}
      disabled={action.disabled}
      onPress={action.onPress}
      foregroundColor={foregroundColor}
      circular
      style={{
        width: target,
        height: target,
        minHeight: target,
        minWidth: target,
        borderRadius: halfExtent(target),
      }}
    >
      <Glass
        pointerEvents="none"
        width={diameter}
        height={diameter}
        borderRadius={halfExtent(diameter)}
        alignItems="center"
        justifyContent="center"
        tint={tint}
        surface={theme.colors.card}
      >
        {action.icon}
      </Glass>
    </NavigationButton>
  )
}
