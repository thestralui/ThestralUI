import { getThemeScheme as getScheme } from '@thestralui/helpers'
import { getAuthoredThemeScheme } from './themes'
import { resolveThemeName as resolve } from './themeInheritance'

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
