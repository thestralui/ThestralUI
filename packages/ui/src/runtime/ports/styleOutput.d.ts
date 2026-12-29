import type { StyleRules } from '../../../../contracts/src/styling/style-output'

export const shouldInsertStyleRules: StyleRules['shouldInsertStyleRules']
export const insertStyleRules: StyleRules['insertStyleRules']
export function getRulesForIdentifier(identifier: string): string[]
export function stopAccumulatingRules(): () => void
export function updateRules(identifier: string, rules: string[]): boolean
