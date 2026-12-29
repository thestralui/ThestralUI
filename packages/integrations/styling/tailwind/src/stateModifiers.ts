import {
  canonicalClauseModifier as canonical,
  coreStateModifierNames,
} from '../../../../core/src/style/vocabulary/states'
export {
  coreStateModifierNames,
  canonicalStateModifierNames,
  stateModifierSelectors,
  isModifierName,
  type CoreStateModifierName,
} from '../../../../core/src/style/vocabulary/states'

// The published grammar still accepts alternate spellings. Keep these at
// its boundary so core only needs the canonical state vocabulary.
// A null prototype keeps inherited names such as toString unregistered.
const spellings = Object.freeze({
  __proto__: null,
  active: 'press',
  pressed: 'press',
  starting: 'enter',
  ending: 'exit',
})
export const modifierAliases: Readonly<Record<string, string>> = spellings as Omit<
  typeof spellings,
  '__proto__'
>
export const stateModifierNames: readonly string[] = Object.freeze([
  ...coreStateModifierNames,
  ...Object.keys(modifierAliases),
])
export function canonicalClauseModifier(name: string): string {
  return canonical(name, modifierAliases)
}
