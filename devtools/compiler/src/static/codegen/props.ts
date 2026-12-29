import {
  staticObject,
  type CandidateInput,
  type MaterializedElement,
  type SourceEdit,
} from '../decisions/candidate'

export function spreadNonStyleReplacement(
  form: MaterializedElement['form'],
  entry: MaterializedElement['entries'][number],
  isPropIgnored: (name: string) => boolean,
  rewriteProp: (name: string, value: unknown) => [string, unknown]
): string {
  if (
    entry.kind !== 'spread' ||
    entry.value.kind !== 'static' ||
    !staticObject(entry.value.value)
  ) {
    return ''
  }
  const nonStyleEntries = Object.entries(entry.value.value)
    .filter(([key]) => !isPropIgnored(key))
    .map(([key, value]) => rewriteProp(key, value))
  if (nonStyleEntries.length === 0) return ''
  const objectSource = `{ ${nonStyleEntries
    .map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`)
    .join(', ')} }`
  return form === 'jsx' ? `{...${objectSource}}` : `...${objectSource}`
}

/**
 * Granular edits inside a compiled-call props object. Whole-span replacement would
 * also cover the children property, so nested candidates could never both commit.
 */
export function compiledPropsEdits(
  input: CandidateInput,
  styleEntries: MaterializedElement['entries'],
  replacement: string,
  spreadReplacement?: (entry: MaterializedElement['entries'][number]) => string
): SourceEdit[] | null {
  const propsSpan = input.element.propsSpan
  if (!propsSpan) return null
  const original = input.source.slice(propsSpan.start, propsSpan.end)
  const trimmed = original.trim()
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    return [
      {
        start: propsSpan.start,
        end: propsSpan.end,
        content: `{ ${replacement} }`,
        origin: propsSpan,
      },
    ]
  }

  if (styleEntries.length === 0) {
    const close = original.lastIndexOf('}')
    const separator = original.slice(1, close).trim() ? ', ' : ' '
    const position = propsSpan.start + close
    return [
      {
        start: position,
        end: position,
        content: `${separator}${replacement} `,
        origin: propsSpan,
      },
    ]
  }

  const edits: SourceEdit[] = []
  for (const [index, entry] of styleEntries.entries()) {
    let start = entry.span.start
    let end = entry.span.end
    const nonStyle = spreadReplacement?.(entry) ?? ''
    if (index === 0) {
      const content = [replacement, nonStyle].filter(Boolean).join(', ')
      edits.push({ start, end, content, origin: entry.span })
      continue
    }

    let cursor = end - propsSpan.start
    while (cursor < original.length - 1 && /\s/.test(original[cursor]!)) cursor++
    if (original[cursor] === ',') {
      end = propsSpan.start + cursor + 1
    } else {
      cursor = start - propsSpan.start - 1
      while (cursor > 0 && /\s/.test(original[cursor]!)) cursor--
      if (original[cursor] === ',') start = propsSpan.start + cursor
    }
    edits.push({ start, end, content: nonStyle, origin: entry.span })
  }

  const merged: SourceEdit[] = []
  for (const edit of edits.sort((left, right) => left.start - right.start)) {
    const previous = merged.at(-1)
    if (previous && edit.start <= previous.end && !previous.content && !edit.content) {
      previous.end = Math.max(previous.end, edit.end)
    } else {
      merged.push(edit)
    }
  }
  return merged
}

export function unusedIdentifier(source: string, base: string): string {
  let candidate = base
  let suffix = 0
  while (new RegExp(`\\b${candidate}\\b`).test(source)) {
    candidate = `${base}${++suffix}`
  }
  return candidate
}

export function serializedProps(
  form: MaterializedElement['form'],
  props: readonly [name: string, value: string][]
): string {
  return props
    .map(([name, value]) =>
      form === 'jsx' ? `${name}={${value}}` : `${JSON.stringify(name)}: ${value}`
    )
    .join(form === 'jsx' ? ' ' : ', ')
}

export function isSerializableStyle(value: unknown): boolean {
  if (value == null || typeof value === 'number' || typeof value === 'boolean') {
    return true
  }
  if (typeof value === 'string') return true
  if (Array.isArray(value)) return value.every(isSerializableStyle)
  if (!staticObject(value)) return false
  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) return false
  return Object.values(value).every(isSerializableStyle)
}

export function replaceTag(element: MaterializedElement, content: string): SourceEdit[] {
  return [element.component.span, element.component.closingSpan]
    .filter((span): span is NonNullable<typeof span> => !!span)
    .map((span) => ({ start: span.start, end: span.end, content, origin: span }))
}

// Replace the first style entry in place. A spread may also carry non-style
// props, which must retain their order relative to the surrounding entries.
export function jsxPropsEdits(
  element: MaterializedElement,
  entries: MaterializedElement['entries'],
  attributes: string,
  spreadReplacement?: (
    form: 'jsx',
    entry: MaterializedElement['entries'][number]
  ) => string
): SourceEdit[] {
  if (!entries.length) {
    const { span } = element.component
    return attributes
      ? [{ start: span.end, end: span.end, content: ' ' + attributes, origin: span }]
      : []
  }
  return entries.map((entry, index) => {
    const nonStyle = spreadReplacement?.('jsx', entry) ?? ''
    const content =
      index === 0 ? [attributes, nonStyle].filter(Boolean).join(' ') : nonStyle
    return { start: entry.span.start, end: entry.span.end, content, origin: entry.span }
  })
}
