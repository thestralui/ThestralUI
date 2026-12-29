import {
  compiledPropsEdits,
  jsxPropsEdits,
  replaceTag,
  serializedProps,
  unusedIdentifier,
} from '../codegen/props'
import {
  bailout,
  type CandidateInput,
  type CandidateResult,
  type MaterializedElement,
  type SourceEdit,
} from '../decisions/candidate'
import type { NativeTextMetrics } from './styles'

interface NativeDomOutput {
  domTag: string
  primitive: string
  primitiveModule: string
  wrapsLiteralText: boolean
  propsResult: { edits: SourceEdit[]; additions: [string, string][] }
  nativeDOMStyleSource: string
  nativeDOMMetrics: NativeTextMetrics | null
  runtimeStyleSource: string | null
  nativeStyleImports: Extract<CandidateResult, { ok: true }>['imports']
  styleEntries: MaterializedElement['entries']
  spreadReplacement(
    form: MaterializedElement['form'],
    entry: MaterializedElement['entries'][number]
  ): string
}

export function emitNativeDom(
  input: CandidateInput,
  output: NativeDomOutput
): CandidateResult {
  const {
    domTag,
    primitive,
    primitiveModule,
    wrapsLiteralText,
    propsResult,
    nativeDOMStyleSource,
    nativeDOMMetrics,
    runtimeStyleSource,
    nativeStyleImports,
    styleEntries,
    spreadReplacement,
  } = output
  const nativeLocal = unusedIdentifier(input.source, `__ThestralUI${primitive}`)
  const propertyContent = [
    input.element.form === 'jsx'
      ? `style={${nativeDOMStyleSource}}`
      : `style: ${nativeDOMStyleSource}`,
    runtimeStyleSource
      ? input.element.form === 'jsx'
        ? `__styles={${runtimeStyleSource}}`
        : `__styles: ${runtimeStyleSource}`
      : '',
    nativeDOMMetrics
      ? serializedProps(input.element.form, [
          ['__textMetrics', JSON.stringify(nativeDOMMetrics)],
        ])
      : '',
    serializedProps(input.element.form, propsResult.additions),
  ]
    .filter(Boolean)
    .join(input.element.form === 'jsx' ? ' ' : ', ')
  const primitiveTagEdits = replaceTag(
    input.element,
    input.element.form === 'jsx' ? nativeLocal : JSON.stringify(nativeLocal).slice(1, -1)
  )
  const literalEdits: SourceEdit[] = []
  const imports = [
    ...nativeStyleImports,
    {
      content: `\nimport { ${primitive} as ${nativeLocal} } from ${JSON.stringify(primitiveModule)}\n`,
      origin: input.element.component.span,
    },
  ]
  if (wrapsLiteralText) {
    const textLocal = unusedIdentifier(input.source, '__ThestralUIDOMText')
    const createElementLocal = unusedIdentifier(input.source, '__ThestralUICreateElement')
    let needsText = false
    let needsCreateElement = false
    for (const entry of input.element.entries) {
      if (entry.kind !== 'child') continue
      if (
        entry.value.kind === 'empty' ||
        entry.value.kind === 'element' ||
        (entry.value.kind === 'static' &&
          (entry.value.value === null || typeof entry.value.value === 'boolean'))
      ) {
        continue
      }
      if (
        entry.value.kind !== 'static' ||
        entry.value.literalOrigin !== true ||
        (typeof entry.value.value !== 'string' && typeof entry.value.value !== 'number')
      ) {
        return bailout(
          input,
          'local/unsupported-child',
          `html.${domTag} has a direct child that may render unwrapped native text; write a literal as JSX text or wrap the child in html.span`,
          entry.span
        )
      }
      needsText = true
      const child = input.source.slice(entry.span.start, entry.span.end)
      if (input.element.form === 'jsx') {
        literalEdits.push({
          start: entry.span.start,
          end: entry.span.end,
          content: `<${textLocal} __inherit>${child}</${textLocal}>`,
          origin: entry.span,
        })
      } else {
        needsCreateElement = true
        literalEdits.push({
          start: entry.span.start,
          end: entry.span.end,
          content: `${createElementLocal}(${textLocal}, { __inherit: true }, ${child})`,
          origin: entry.span,
        })
      }
    }
    if (needsText) {
      imports.push({
        content: `\nimport { DOMText as ${textLocal} } from ${JSON.stringify(primitiveModule)}\n`,
        origin: input.element.component.span,
      })
    }
    if (needsCreateElement) {
      imports.push({
        content: `\nimport { createElement as ${createElementLocal} } from "react"\n`,
        origin: input.element.component.span,
      })
    }
  }
  const propsEdits =
    input.element.form === 'jsx'
      ? jsxPropsEdits(input.element, styleEntries, propertyContent, spreadReplacement)
      : compiledPropsEdits(input, styleEntries, propertyContent, (entry) =>
          spreadReplacement(input.element.form, entry)
        )
  if (!propsEdits) {
    return bailout(
      input,
      'local/unsupported-target',
      `Compiled ${input.element.form} call has no editable props argument`
    )
  }
  return {
    ok: true,
    edits: [...primitiveTagEdits, ...propsResult.edits, ...propsEdits, ...literalEdits],
    css: [],
    imports,
    flattened: true,
  }
}
