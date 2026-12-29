import type { StyleRules } from '@thestralui/contracts/styling/style-output'

export let shouldInsertStyleRules: StyleRules['shouldInsertStyleRules']

export let insertStyleRules: StyleRules['insertStyleRules']

export let getRulesForIdentifier: (identifier: string) => string[]

export let stopAccumulatingRules: () => () => void

export let updateRules: (identifier: string, rules: string[]) => boolean

export function bindStyleOutput(host: {
  shouldInsertStyleRules: typeof shouldInsertStyleRules
  insertStyleRules: typeof insertStyleRules
  getRulesForIdentifier: typeof getRulesForIdentifier
  stopAccumulatingRules: typeof stopAccumulatingRules
  updateRules: typeof updateRules
}) {
  ;({
    shouldInsertStyleRules,
    insertStyleRules,
    getRulesForIdentifier,
    stopAccumulatingRules,
    updateRules,
  } = host)
}
