import { conditionValue, type Condition } from './conditions'
export function selectVariant(
  definition: unknown,
  value: any,
  native: boolean,
  walk: (sink: (value: any, condition: unknown) => void) => boolean,
  select: (payload: any, condition?: unknown) => void,
  parentCondition?: unknown
) {
  // A boolean facet with only a true branch contributes nothing when
  // switched off. Resolve its active native choice before expanding the
  // facet, so its own interactive clauses have an independent cursor.
  const choose =
    native &&
    definition &&
    typeof definition === 'object' &&
    'true' in definition &&
    !('false' in definition)
  let selected: unknown
  let priority = -1
  const conditional =
    !(
      typeof value === 'string' &&
      definition &&
      typeof definition === 'object' &&
      value in definition
    ) &&
    walk((payload, condition) => {
      if (!choose) return select(payload, condition || undefined)
      const score = condition ? (condition as Condition)[conditionValue] : 0
      if (condition && !(score & 1)) return
      if (score >= priority) {
        selected = payload
        priority = score
      }
    })
  if (conditional && choose && priority >= 0) {
    select(selected)
  } else if (!conditional) {
    select(value, parentCondition)
  }
}
