import { spreadNonStyleReplacement } from '../codegen/props'
import {
  staticObject,
  bailout,
  type CandidateInput,
  type CandidateResult,
  type MaterializedElement,
} from './candidate'

// createComponent reads these and never forwards them to the host element, so a
// flattened element has to drop them instead of emitting an unknown attribute.
// only the inert values reach the emit: an active one already bailed.
const componentOnlyProps = new Set(['asChild', 'disableOptimization', 'themeInverse'])

export function classifyHostProps(
  input: CandidateInput,
  platform: CandidateInput['target'],
  domTag: string | undefined,
  isResolvedProp: (name: string) => boolean,
  isInvalidHostStyleProp: (
    name: string,
    component: CandidateInput['component']
  ) => boolean
):
  | Extract<CandidateResult, { ok: false }>
  | {
      ok: true
      isPropIgnored(name: string): boolean
      spreadReplacement(
        form: MaterializedElement['form'],
        entry: MaterializedElement['entries'][number]
      ): string
      styleEntries: MaterializedElement['entries']
    } {
  const { component } = input
  const isPropIgnored = (name: string) =>
    isResolvedProp(name) ||
    isInvalidHostStyleProp(name, component) ||
    componentOnlyProps.has(name)
  const spreadReplacement = (
    form: MaterializedElement['form'],
    entry: MaterializedElement['entries'][number]
  ) =>
    spreadNonStyleReplacement(form, entry, isPropIgnored, (name, value) => {
      if (platform !== 'web') return [name, value]
      if (name === 'testID') return ['data-testid', value]
      if (domTag && name === 'for') return ['htmlFor', value]
      if (domTag && name === 'role' && value === 'none') {
        return ['role', 'presentation']
      }
      return [name, value]
    })

  const styleEntries = input.element.entries.filter(
    (entry) =>
      (entry.kind === 'prop' && isPropIgnored(entry.name)) ||
      (entry.kind === 'spread' &&
        entry.value.kind === 'static' &&
        staticObject(entry.value.value) &&
        Object.keys(entry.value.value).some(isPropIgnored))
  )
  let invalidHostStyle:
    | { entry: MaterializedElement['entries'][number]; name: string }
    | undefined
  for (const entry of input.element.entries) {
    if (entry.kind === 'prop') {
      if (isInvalidHostStyleProp(entry.name, component)) {
        invalidHostStyle = { entry, name: entry.name }
        break
      }
      continue
    }
    if (
      entry.kind === 'spread' &&
      entry.value.kind === 'static' &&
      staticObject(entry.value.value)
    ) {
      const name = Object.keys(entry.value.value).find((name) =>
        isInvalidHostStyleProp(name, component)
      )
      if (name) {
        invalidHostStyle = { entry, name }
        break
      }
    }
  }
  if (invalidHostStyle) {
    return bailout(
      input,
      'local/unsupported-target',
      `"${invalidHostStyle.name}" is a text style prop and this component is not text. Use a Text-based component, or html.* for raw web elements.`,
      invalidHostStyle.entry.span
    )
  }
  if (platform === 'native' && domTag) {
    const mixedSpread = styleEntries.find(
      (entry) =>
        entry.kind === 'spread' &&
        entry.value.kind === 'static' &&
        staticObject(entry.value.value) &&
        Object.keys(entry.value.value).some((name) => !isPropIgnored(name))
    )
    if (mixedSpread) {
      return bailout(
        input,
        'local/unsafe-style-spread',
        'Native DOM prop mapping requires non-style spread props to remain on the runtime path',
        mixedSpread.span
      )
    }
  }
  return { ok: true, isPropIgnored, spreadReplacement, styleEntries }
}
