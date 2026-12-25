import { getThemeScheme as getScheme } from '@thestralui/helpers'
import { getAuthoredThemeScheme, highContrastName } from './themes'

export function resolveThemeName(
  parentName: string,
  name: string | undefined,
  themes: Record<string, any>,
  forceUpdate = false
): string | null {
  if (!name) return null
  let found: string | null = null
  if (!getScheme(name)) {
    let base = parentName
    let scheme: 'light' | 'dark' | undefined
    while (base) {
      if (themes[base]) scheme ??= getAuthoredThemeScheme(themes[base])
      const candidate = `${base}_${name}`
      if (candidate in themes) {
        found = candidate
        break
      }
      base = base.substring(0, base.lastIndexOf('_'))
    }
    if (!found && scheme && scheme + '_' + name in themes) found = scheme + '_' + name
  }
  if (!found && name in themes) {
    const variant =
      process.env.THESTRALUI_TARGET === 'native' &&
      parentName.split('_')[1] === 'highContrast' &&
      highContrastName(name)
    found = variant && variant in themes ? variant : name
  }

  if (!forceUpdate && found === parentName && found !== 'light' && found !== 'dark') {
    return null
  }

  return found
}
