import type { RulesToInsert } from '@thestralui/contracts/styling/style-output'
import { insertRules } from '../styling/style-output'
import type { StyleObject } from '@thestralui/core/style/to-css/types'
export type { StyleObject }
export { getStyleTags, getCachedStyleTag } from '@thestralui/web/server/style-tags'

export let useTypography: (role: 'body') => { style?: object }
export let useDidFinishSSR: () => boolean
export let hostAtomicStyles: (style: Record<string, unknown>) => StyleObject[]

export function bindHostStyles(host: {
  useTypography: typeof useTypography
  useDidFinishSSR: typeof useDidFinishSSR
  hostAtomicStyles: typeof hostAtomicStyles
}) {
  ;({ useTypography, useDidFinishSSR, hostAtomicStyles } = host)
}

export function insertStyleRules(rules: RulesToInsert) {
  insertRules(rules, (detail) => console.error('Unable to insert style rule', detail))
}
