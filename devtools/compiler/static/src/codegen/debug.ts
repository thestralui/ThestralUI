import type { StyleSplit } from './branches'
import {
  staticObject,
  type CandidateInput,
  type CandidateResult,
  type PropEntry,
  type SourceEdit,
  type StaticConfig,
} from '../decisions/candidate'

export function developmentDebugInstrumentation(
  input: CandidateInput,
  result: CandidateResult,
  platform: CandidateInput['target'],
  isStyleProp: (name: string, component: CandidateInput['component']) => boolean,
  resolveStatic: (
    props: Record<string, unknown>,
    config: StaticConfig
  ) => StyleSplit | null
): SourceEdit[] | undefined {
  if (process.env.NODE_ENV !== 'development') return
  const debugEntry = input.element.entries.find(
    (entry) =>
      entry.kind === 'prop' &&
      entry.name === 'debug' &&
      entry.value.kind === 'static' &&
      entry.value.value === 'verbose'
  )
  if (!debugEntry) return

  const component = input.component as CandidateInput['component'] & {
    staticConfig: StaticConfig
  }
  const styleEntries = input.element.entries.filter(
    (entry): entry is PropEntry =>
      entry.kind === 'prop' &&
      entry.name !== 'debug' &&
      (entry.name === 'style' || isStyleProp(entry.name, component))
  )
  const flattened = result.ok && !!result.flattened
  const tiers = result.ok
    ? [
        'lowered' as const,
        ...(flattened ? (['flattened'] as const) : []),
        ...(input.styledDefinition ? (['styled'] as const) : []),
      ]
    : (['bailed'] as const)
  const why = result.ok
    ? flattened
      ? 'Static styles were lowered and the component was flattened to a host element.'
      : 'Static styles were lowered while the ThestralUI component remained at runtime.'
    : result.bailout.message

  const styles = styleEntries.map((entry) => {
    if (!result.ok) {
      return {
        prop: entry.name,
        tier: 'bailed' as const,
        runtime: true as const,
        why: `${result.bailout.message}. The ThestralUI runtime resolved this prop.`,
      }
    }

    const edited = result.edits.some(
      (edit) => edit.start < entry.span.end && edit.end > entry.span.start
    )
    if (!flattened && !edited) {
      return {
        prop: entry.name,
        tier: 'bailed' as const,
        runtime: true as const,
        why: 'This prop remained for ThestralUI runtime resolution.',
      }
    }

    if (entry.value.kind === 'static') {
      const split = resolveStatic(
        { [entry.name]: entry.value.value },
        component.staticConfig
      )
      const hasOutput = Boolean(
        split &&
        (Object.keys(split.classNames ?? {}).length > 0 ||
          Object.keys(split.rulesToInsert ?? {}).length > 0 ||
          (staticObject(split.style) && Object.keys(split.style).length > 0) ||
          (staticObject(split.viewProps?.style) &&
            Object.keys(split.viewProps.style).length > 0))
      )
      if (!hasOutput) {
        return {
          prop: entry.name,
          tier: flattened ? ('flattened' as const) : ('lowered' as const),
          dropped: true as const,
          why: `No ${platform} style output was produced for this prop.`,
        }
      }
    }

    return {
      prop: entry.name,
      tier: flattened ? ('flattened' as const) : ('lowered' as const),
      why: flattened
        ? 'The compiler emitted this prop on the flattened host element.'
        : 'The compiler lowered this prop while retaining the ThestralUI component.',
    }
  })

  const receipt = JSON.stringify({
    component: input.element.component.name,
    tiers,
    why,
    styles,
  })
  const content = flattened
    ? input.element.form === 'jsx'
      ? `{...(console.info('🔹 ThestralUI style receipt', ${receipt}), {})}`
      : `...(console.info('🔹 ThestralUI style receipt', ${receipt}), {})`
    : input.element.form === 'jsx'
      ? `debug="verbose" __thestraluiStyleDebugReceipt={${receipt}}`
      : `debug: "verbose", __thestraluiStyleDebugReceipt: ${receipt}`

  return [
    {
      start: debugEntry.span.start,
      end: debugEntry.span.end,
      content,
      origin: debugEntry.span,
    },
  ]
}
