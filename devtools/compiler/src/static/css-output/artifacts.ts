import { compositionRule } from '@thestralui/core/style/to-css/atomicRules'
import type { ThestralUICompilerHostOptions } from '../compilerHost'
import { concatClassName } from '../extractor/concatClassName'
import type { StyleSplit } from '../codegen/branches'

// The runtime defines the tuple slots. Bind them once so the CSS emitter
// never needs to know the layout of a style object.
export function createStyleExtractor(
  StyleObjectIdentifier: number,
  StyleObjectRules: number
) {
  return function extractedStyleArtifacts(
    split: StyleSplit,
    props: Record<string, unknown>,
    config: ThestralUICompilerHostOptions['thestraluiConfig'],
    includeRuntimeBase = true,
    hasStyleFrontend = false
  ): { className: string; css: string[] } {
    const callerClassName =
      !hasStyleFrontend && typeof props.className === 'string' ? props.className : ''
    const viewClassName =
      typeof split.viewProps?.className === 'string' ? split.viewProps.className : ''
    const classNameWithoutCaller =
      callerClassName && viewClassName.endsWith(callerClassName)
        ? viewClassName.slice(0, -callerClassName.length).trimEnd()
        : viewClassName
    const rules = split.rulesToInsert ?? {}
    const mediaNames = Object.keys(config.media ?? {})
    const rulesByIdentifier = new Map<string, string[]>()
    for (const styleObject of Object.values(rules) as any[]) {
      const identifier = styleObject?.[StyleObjectIdentifier]
      const styleRules = styleObject?.[StyleObjectRules]
      if (typeof identifier !== 'string' || !Array.isArray(styleRules)) continue
      const existing = rulesByIdentifier.get(identifier)
      if (existing) existing.push(...styleRules)
      else rulesByIdentifier.set(identifier, [...styleRules])
    }
    const pseudoNames = [
      'hover',
      'press',
      'focus',
      'focusVisible',
      'focusWithin',
      'disabled',
    ]
    const buckets = {
      group: [] as string[],
      normal: [] as string[],
      pseudo: [] as string[],
      theme: [] as string[],
      media: [] as string[],
    }
    const classKeys = new Map<string, string>()
    for (const [key, identifier] of Object.entries(split.classNames ?? {})) {
      if (typeof identifier !== 'string') continue
      classKeys.set(identifier, key)
      // Cached style pieces can cross the config evaluation boundary with only
      // their class identifiers. Include the composition rule for their axes.
      if (
        !rulesByIdentifier.has(identifier) &&
        (key === 'translate' || key === 'scale')
      ) {
        const composition = compositionRule(key)
        if (identifier === composition.identifier)
          rulesByIdentifier.set(identifier, composition.rules)
      }
    }
    const identifiers = new Set<string>([
      ...classKeys.keys(),
      ...Object.values(rules).flatMap((styleObject: any) => {
        const identifier = styleObject?.[StyleObjectIdentifier]
        return typeof identifier === 'string' ? [identifier] : []
      }),
    ])
    for (const identifier of identifiers) {
      const key = classKeys.get(identifier) ?? ''
      const css = (rulesByIdentifier.get(identifier) ?? []).join('')
      if (identifier.startsWith('t_group_')) {
        buckets.group.push(identifier)
      } else if (pseudoNames.some((name) => key.endsWith(`-${name}`))) {
        buckets.pseudo.push(identifier)
      } else if (css.includes('.t_')) {
        buckets.theme.push(identifier)
      } else if (mediaNames.some((name) => key.endsWith(`-${name}`))) {
        buckets.media.push(identifier)
      } else {
        buckets.normal.push(identifier)
      }
    }
    const orderedIdentifiers = [
      ...buckets.group,
      ...buckets.normal,
      ...buckets.pseudo,
      ...buckets.theme,
      ...buckets.media,
    ]
    const orderedSet = new Set(orderedIdentifiers)
    const baseViewClassName = includeRuntimeBase
      ? classNameWithoutCaller
          .split(/\s+/)
          .filter((token: string) => token && !orderedSet.has(token))
          .join(' ')
      : ''
    const css = orderedIdentifiers.flatMap((identifier) => {
      const identifierRules = rulesByIdentifier.get(identifier) ?? []
      // The legacy static theme-block path adds one root specificity level after
      // resolving tokens. Keep that output contract until the legacy oracle is removed.
      return buckets.theme.includes(identifier)
        ? identifierRules.map((rule) =>
            rule.replace(':root:root:root.t_', ':root:root:root:root.t_')
          )
        : identifierRules
    })
    return {
      className: concatClassName(baseViewClassName, orderedIdentifiers, callerClassName),
      css,
    }
  }
}
