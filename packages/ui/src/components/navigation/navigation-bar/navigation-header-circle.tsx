import { halfExtent } from '../navigation-stack/navigation-stack.model'
import { Glass } from '../../surfaces/glass/glass.parts'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import { NavigationButton } from './navigation-button'
import { Platform } from '../navigation-stack/navigation-primitives'
import type { NavigationAction } from '../navigation-stack/stack-types'

/** A single symbol circle shared by bar items and floating media headers. */
export function NavigationHeaderCircle({
  action,
  diameter,
  tint,
  foregroundColor,
}: NonNullable<NavigationAction['symbolGlass']> & { action: NavigationAction }) {
  const { theme } = useNativeNavigationTheme()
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
