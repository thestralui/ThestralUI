import {
  canonicalClauseModifier as canonical,
  coreStateModifierNames,
} from '../vocabulary/states'
export {
  coreStateModifierNames,
  canonicalStateModifierNames,
  stateModifierSelectors,
  isModifierName,
  type CoreStateModifierName,
} from '../vocabulary/states'

// Flat values accept the same spellings on both renderers. Fold them at
// the grammar boundary before checking, hashing or merging clauses.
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
