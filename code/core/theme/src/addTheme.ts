import type { ThemeDefinition } from '@thestralui/web'

import { _mutateTheme } from './_mutateTheme'

export function addTheme(props: {
  name: string
  theme: Partial<Record<keyof ThemeDefinition, any>>
  insertCSS?: boolean
}) {
  return _mutateTheme({ ...props, insertCSS: true, mutationType: 'add' })
}
