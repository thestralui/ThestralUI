import type { ConditionModifier } from '../resolve/conditions'

export function compileConditionModifiers(
  modifiers: Readonly<Record<string, number>>,
  mediaQueries: Readonly<Record<string, string>>,
  {
    canonicalStateModifierNames,
    stateModifierSelectors,
    modifierKindState,
    modifierKindMedia,
    modifierKindPlatform,
    platformMatches,
    isContainerSizeQueryText,
  }: {
    canonicalStateModifierNames: readonly string[]
    stateModifierSelectors: readonly string[]
    modifierKindState: number
    modifierKindMedia: number
    modifierKindPlatform: number
    platformMatches: (name: string) => boolean
    isContainerSizeQueryText: (query: string) => boolean
  }
) {
  const conditionModifiers = Object.create(null) as Record<
    string,
    ConditionModifier | null
  >
  for (const name in modifiers) {
    const code = modifiers[name]
    const kind = code & 7
    const rank = code >> 3
    conditionModifiers[name] =
      kind === modifierKindState
        ? [canonicalStateModifierNames[rank], kind, rank, stateModifierSelectors[rank]]
        : kind === modifierKindMedia
          ? [name, kind, rank, mediaQueries[name]]
          : kind === modifierKindPlatform
            ? [name, kind, rank, undefined, undefined, undefined, platformMatches(name)]
            : [name, kind, rank]
  }
  const resolveScopedCondition = (authored: string): ConditionModifier | null => {
    let result: ConditionModifier | null = null
    const match = /^(group-|@)([\w-]+)(?:\/([\w-]+))?$/.exec(authored)
    if (match) {
      const [, prefix, name, scope] = match
      const code = modifiers[name] || 0
      const rank = code >> 3
      if (prefix === 'group-') {
        if ((code & 7) === modifierKindState && rank < 6) {
          const state = canonicalStateModifierNames[rank]
          result = [
            `group-${state}${scope ? '/' + scope : ''}`,
            5,
            rank,
            stateModifierSelectors[rank],
            scope || 'true',
            state,
          ]
        }
      } else if (
        (code & 7) === modifierKindMedia &&
        isContainerSizeQueryText(mediaQueries[name])
      ) {
        result = [authored, 6, rank, mediaQueries[name], name, scope || '']
      }
    }
    return result
  }
  return { conditionModifiers, resolveScopedCondition }
}
