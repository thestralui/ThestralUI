type NavigationPalette<Color> = {
  colors: {
    primary: Color
    background: Color
    card: Color
    text: Color
    border: Color
    inactive?: Color
  }
}

export function getNativeStackScreenOptions<Color>({ colors }: NavigationPalette<Color>) {
  return {
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    headerLargeStyle: { backgroundColor: colors.card },
    headerLargeTitleStyle: { color: colors.text },
    contentStyle: { backgroundColor: colors.background },
  }
}

export function getTabScreenOptions<Color>({ colors }: NavigationPalette<Color>) {
  return {
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      shadowColor: colors.border,
    },
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.inactive ?? colors.text,
    sceneStyle: { backgroundColor: colors.background },
  }
}
