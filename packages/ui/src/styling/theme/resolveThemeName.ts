import { getThemeScheme as getScheme } from '@thestralui/core/theme/themeClassNames'
import { getAuthoredThemeScheme } from './themes'
import { resolveThemeName as resolve } from '@thestralui/core/theme/inheritance'

export function resolveThemeName(
  parentName: string,
  name: string | undefined,
  themes: Record<string, any>,
  forceUpdate = false
): string | null {
  return resolve(
    parentName,
    name,
    themes,
    forceUpdate,
    process.env.THESTRALUI_TARGET === 'native',
    getScheme,
    getAuthoredThemeScheme
  )
}
