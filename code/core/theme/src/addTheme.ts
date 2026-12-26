import type { ThemeDefinition, ThemeParsed } from '@thestralui/web'

import { _mutateTheme } from './_mutateTheme'

export function addTheme(props: {
  name: string
  theme: Partial<Record<keyof ThemeDefinition, any>>
  insertCSS?: boolean
}): { themeRaw: ThemeParsed; theme: ThemeParsed; cssRules: string[] } | undefined {
  return _mutateTheme({
    ...props,
    insertCSS: props.insertCSS ?? true,
    mutationType: 'add',
  })
}
