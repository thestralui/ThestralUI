import {
  serializeBranch,
  type BranchResolver,
  type StyleSplit,
} from '../codegen/branches'
import { isSerializableStyle } from '../codegen/props'
import {
  bailout,
  staticObject,
  type CandidateInput,
  type CandidateResult,
  type DynamicStyleEntry,
} from '../decisions/candidate'
import { measuredCornerReason } from './styles'

interface NativeBranches extends BranchResolver {
  split: StyleSplit
  dynamicStyleEntries: DynamicStyleEntry[]
  directStyleName(name: string, component: CandidateInput['component']): string | null
  shapeOf(entry: DynamicStyleEntry): 'domain' | 'number' | null
  containsThemeRef(value: unknown): boolean
  needsMeasuredCorners(style: Record<string, unknown>): boolean
  serializeNativeStyle(style: unknown): string
  nativeStyleSource: string
  themedStyleKeys: Record<string, string> | null
}

export function nativeExpressions(
  input: CandidateInput,
  branches: NativeBranches
):
  | Extract<CandidateResult, { ok: false }>
  | { ok: true; expressions: string[]; styleParts: string[] } {
  const { component } = input
  const {
    split,
    dynamicStyleEntries,
    directStyleName,
    shapeOf,
    needsMeasuredCorners,
    containsThemeRef,
    serializeNativeStyle,
    nativeStyleSource,
    themedStyleKeys,
    collectLeaves,
    resolveBranch,
  } = branches
  const nativeStyleResolved = split.viewProps?.style
  const expressions: string[] = []
  const plainDynamicParts: string[] = []
  // V2-parity per-branch lowering: a conditional whose branches
  // evaluated statically resolves EACH branch through the full style
  // pipeline at compile time, so cross-key effects (a fontFamily
  // switch changing size/lineHeight resolution) are captured; only the
  // test expression survives into the output
  const conditionalParts: string[] = []
  const conditionalKeys = new Set<string>()
  const baseStyleForDiff = staticObject(nativeStyleResolved) ? nativeStyleResolved : {}
  // resolves the element with one value in place of the dynamic prop
  // and returns what that value adds over the static style
  const valueDiff = (
    entry: DynamicStyleEntry,
    value: unknown,
    what: string
  ): Record<string, unknown> | string => {
    const { branchSplit } = resolveBranch(entry, value)
    const branchStyle = branchSplit?.viewProps?.style ?? {}
    if (!branchSplit || !staticObject(branchStyle)) {
      return `${what} did not resolve to a static native style`
    }
    if (needsMeasuredCorners(branchStyle)) return measuredCornerReason
    // a value (e.g. through a variant) may change viewProps beyond
    // style; the style array cannot express those, so any non-style
    // difference sends the element to the runtime path
    for (const viewPropsKey of new Set([
      ...Object.keys(branchSplit.viewProps ?? {}),
      ...Object.keys(split.viewProps ?? {}),
    ])) {
      if (viewPropsKey === 'style') continue
      if (
        JSON.stringify(branchSplit.viewProps?.[viewPropsKey]) !==
        JSON.stringify(split.viewProps?.[viewPropsKey])
      ) {
        return `${what} changes ${viewPropsKey}, which the compiled style array cannot express`
      }
    }
    for (const key of Object.keys(baseStyleForDiff)) {
      if (!(key in branchStyle)) {
        return `${what} removes ${key}, which an additive style array cannot express`
      }
    }
    const diff: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(branchStyle)) {
      if (JSON.stringify(baseStyleForDiff[key]) !== JSON.stringify(value)) {
        diff[key] = value
      }
    }
    if (!isSerializableStyle(diff) || containsThemeRef(diff)) {
      return `${what} style is not statically representable`
    }
    return diff
  }
  // each dynamic prop owns the keys it contributes; two props writing
  // one key would need their source order resolved at runtime
  const claimKeys = (entry: DynamicStyleEntry, keys: Iterable<string>) => {
    for (const key of keys) {
      if (conditionalKeys.has(key)) {
        return bailout(
          input,
          'local/dynamic-style-value',
          `Multiple dynamic props contribute ${key}; their interaction cannot be resolved at compile time`,
          entry.value.span
        )
      }
    }
    return null
  }
  for (const entry of dynamicStyleEntries) {
    const shape = shapeOf(entry)
    // opacity keeps the leaner inline-expression form even for
    // ternaries; per-branch lowering is for props that form cannot carry
    if (
      entry.value.kind === 'conditional' &&
      directStyleName(entry.name, component) !== 'opacity'
    ) {
      const tree = entry.value.tree
      const leaves = collectLeaves(tree)
      const leafDiffs = new Map<(typeof leaves)[number], Record<string, unknown>>()
      for (const leaf of leaves) {
        const diff = valueDiff(entry, leaf.value, `Conditional ${entry.name} branch`)
        if (typeof diff === 'string') {
          return bailout(input, 'local/dynamic-style-value', diff, entry.value.span)
        }
        const conflict = claimKeys(entry, Object.keys(diff))
        if (conflict) return conflict
        leafDiffs.set(leaf, diff)
      }
      for (const diff of leafDiffs.values()) {
        for (const key of Object.keys(diff)) conditionalKeys.add(key)
      }

      const serializeNativeTree = (node: typeof tree) =>
        serializeBranch(input.source, node, (leaf) =>
          serializeNativeStyle(leafDiffs.get(leaf) ?? {})
        )

      const slot = `expressions[${expressions.length}]`
      if (tree.kind === 'branch' && leaves.length === 2) {
        expressions.push(input.source.slice(tree.test.start, tree.test.end))
        conditionalParts.push(
          `${slot} ? ${serializeNativeTree(tree.whenTrue)} : ${serializeNativeTree(tree.whenFalse)}`
        )
      } else {
        // Keep nested tests in the original render scope and behind their guards.
        expressions.push(serializeNativeTree(tree))
        conditionalParts.push(slot)
      }
    } else if (shape === 'domain' && entry.value.kind === 'bailout') {
      // a finite domain is a lookup from each runtime value to its diff
      const lookup: string[] = []
      const keys = new Set<string>()
      for (const value of entry.value.dynamic!.values!) {
        const diff = valueDiff(
          entry,
          value,
          `${entry.name} value ${JSON.stringify(value)}`
        )
        if (typeof diff === 'string') {
          return bailout(input, 'local/dynamic-style-value', diff, entry.value.span)
        }
        for (const key of Object.keys(diff)) keys.add(key)
        lookup.push(`${JSON.stringify(String(value))}: ${serializeNativeStyle(diff)}`)
      }
      const conflict = claimKeys(entry, keys)
      if (conflict) return conflict
      for (const key of keys) conditionalKeys.add(key)
      const index = expressions.length
      expressions.push(input.source.slice(entry.value.span.start, entry.value.span.end))
      conditionalParts.push(`({ ${lookup.join(', ')} })[expressions[${index}]]`)
    } else {
      const key = directStyleName(entry.name, component)!
      if (shape === 'number') {
        // two probes prove a number lands unchanged in exactly this key
        for (const probe of [7.25, 1031]) {
          const diff = valueDiff(entry, probe, `${entry.name} number`)
          if (
            typeof diff === 'string' ||
            JSON.stringify(diff) !== JSON.stringify({ [key]: probe })
          ) {
            return bailout(
              input,
              'local/dynamic-style-value',
              `Style prop ${entry.name} transforms numbers on native, so its runtime value cannot pass through`,
              entry.value.span
            )
          }
        }
        if (key in baseStyleForDiff) {
          return bailout(
            input,
            'local/dynamic-style-value',
            `Style prop ${entry.name} overlaps a static ${key}`,
            entry.value.span
          )
        }
        const conflict = claimKeys(entry, [key])
        if (conflict) return conflict
        conditionalKeys.add(key)
      }
      const index = expressions.length
      expressions.push(input.source.slice(entry.value.span.start, entry.value.span.end))
      plainDynamicParts.push(`${JSON.stringify(key)}: expressions[${index}]`)
    }
  }
  const dynamicStyle = plainDynamicParts.join(', ')
  // themed keys were resolved with the exact theme key known ahead of
  // time; the wrapper subscribes via useTheme() only when hasThemeKeys
  // is set, so purely-dynamic elements pay no theme cost
  const themedStyle = themedStyleKeys
    ? Object.entries(themedStyleKeys)
        .map(
          ([styleKey, themeKey]) =>
            `${JSON.stringify(styleKey)}: _theme[${JSON.stringify(themeKey)}]?.get()`
        )
        .join(', ')
    : null
  const styleParts = [
    nativeStyleSource,
    ...(themedStyle ? [`{ ${themedStyle} }`] : []),
    ...conditionalParts,
    ...(dynamicStyle ? [`{ ${dynamicStyle} }`] : []),
  ]
  return { ok: true, expressions, styleParts }
}
