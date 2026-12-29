import { createContext, useContext, useSyncExternalStore } from 'react'
import type { RulesToInsert } from '../../../../contracts/src/styling/style-output'
import { insertRules } from '../styling/style-output'
export type { StyleObject } from '../../../../core/src/style/to-css/types'
export { getStyleTags } from '../server/style-tags'

export const HostStyleContext = createContext<{
  body: { style?: object }
  clientOnly?: boolean
}>({ body: {} })

export function useTypography(role: 'body') {
  return useContext(HostStyleContext)[role]
}

const subscribe = () => () => {}
export function useDidFinishSSR() {
  const clientOnly = useContext(HostStyleContext).clientOnly
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  return clientOnly || hydrated
}

export function insertStyleRules(rules: RulesToInsert) {
  insertRules(rules, (detail) => console.error('Unable to insert style rule', detail))
}
