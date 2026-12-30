import type { ThestralUICompilerHostOptions } from '../compilerHost'
import {
  compiledPropsEdits,
  jsxPropsEdits,
  replaceTag,
  unusedIdentifier,
} from '../codegen/props'
import {
  bailout,
  type CandidateInput,
  type CandidateResult,
  type MaterializedElement,
  type SourceEdit,
} from '../decisions/candidate'
import { nativeInlinePlacement } from '../decisions/nativeInlinePlacement'
import type { nativeExpressions } from './branches'
import type { NativeTextMetrics } from './styles'

/** props RN's <View> remaps or composes before handing them to the host component */
const VIEW_WRAPPER_PROPS =
  /^(aria-|accessibilityState$|accessibilityValue$|id$|tabIndex$|nativeID$)/

/**
 * Whether an element can render RN's host component directly instead of
 * <View>. A child is disqualifying because <View> resets TextAncestorContext
 * for its descendants when it sits inside a <Text>, and no per-element
 * analysis can rule that out; with no children nothing can observe it. The
 * native style wrapper performs that reset itself, so children are allowed
 * through it (`resetsTextAncestor`). A spread is disqualifying because it can
 * carry the aria props this checks for.
 */
function isBareHostView(
  element: MaterializedElement,
  resetsTextAncestor: boolean
): boolean {
  return !element.entries.some(
    (entry) =>
      (entry.kind === 'child' && !resetsTextAncestor) ||
      entry.kind === 'spread' ||
      (entry.kind === 'prop' && VIEW_WRAPPER_PROPS.test(entry.name))
  )
}

/**
 * props RN's <Text> remaps, or that make it pressable, selectable or virtual;
 * a <Text> without them hands its host a fixed set the native style wrapper
 * reproduces
 */
const TEXT_WRAPPER_PROPS =
  /^(aria-|accessib|on[A-Z]|disabled$|id$|nativeID$|numberOfLines$|ellipsizeMode$|selectable$|selectionColor$|suppressHighlighting$|pressRetentionOffset$|role$|allowFontScaling$)/

function isBareHostText(element: MaterializedElement): boolean {
  return !element.entries.some(
    (entry) =>
      entry.kind === 'spread' ||
      (entry.kind === 'prop' && TEXT_WRAPPER_PROPS.test(entry.name))
  )
}

type Imports = Extract<CandidateResult, { ok: true }>['imports']

interface NativeHostOutput {
  options: ThestralUICompilerHostOptions
  nativeName: 'Text' | 'View'
  nativeFastPath?: { imports: Imports; mappingLocal: string }
  nativeStyleImports: Imports
  nativeStyleSource: string
  nativeTextScope: NativeTextMetrics | null
  defaultViewProps: string[]
  defaultPropEdits: SourceEdit[]
  themedStyleKeys: Record<string, string> | null
  hasDynamicStyles: boolean
  expressions(): ReturnType<typeof nativeExpressions>
  styleEntries: MaterializedElement['entries']
  spreadReplacement(
    form: MaterializedElement['form'],
    entry: MaterializedElement['entries'][number]
  ): string
}

export function emitNativeHost(
  input: CandidateInput,
  output: NativeHostOutput
): CandidateResult {
  const {
    options,
    nativeName,
    nativeFastPath,
    nativeStyleImports,
    nativeStyleSource,
    nativeTextScope,
    defaultViewProps,
    defaultPropEdits,
    themedStyleKeys,
    hasDynamicStyles,
    styleEntries,
    spreadReplacement,
  } = output
  // RN's <View> is a JS component wrapping the real host component: it
  // reads TextAncestorContext, remaps ~25 aria/id/tabIndex props, then
  // renders <ViewNativeComponent>. RN exports that inner component as
  // `unstable_NativeView`, and its registry returns the component NAME,
  // so emitting it is literally `createElement('RCTView', props)` and
  // saves a context read plus a React element per view per render.
  // Only when the call site needs nothing the wrapper adds: the aria
  // remapping (visible in the static props) and the TextAncestorContext
  // reset, which only a child can observe. Text keeps <Text> as the
  // component, and the native style wrapper renders its host itself
  // when the call site passes none of the props <Text> remaps.
  const useHostView =
    options.experimentalNativeFastPath &&
    nativeName === 'View' &&
    isBareHostView(input.element, !!nativeFastPath) &&
    !defaultViewProps.some((name) => VIEW_WRAPPER_PROPS.test(name))
  const useHostText =
    options.experimentalNativeFastPath &&
    nativeName === 'Text' &&
    !!nativeFastPath &&
    isBareHostText(input.element) &&
    !defaultViewProps.some((name) => TEXT_WRAPPER_PROPS.test(name))
  const nativeExport = useHostView ? 'unstable_NativeView' : nativeName
  // the local is named after the BINDING, not the component: a file can
  // hold both kinds at once, and a shared name would emit two different
  // declarations of one identifier
  const nativeLocal = unusedIdentifier(
    input.source,
    `__ThestralUINative${useHostView ? 'HostView' : nativeName}`
  )
  const nativeImport = {
    content: `\nconst ${nativeLocal} = require('react-native').${nativeExport};`,
    origin: input.element.component.span,
  }
  if (themedStyleKeys && options.disablePartialExtraction) {
    return bailout(
      input,
      'local/dynamic-style-value',
      'Theme values require partial extraction, which is disabled'
    )
  }
  if (hasDynamicStyles || themedStyleKeys || nativeTextScope) {
    if (nativeFastPath && !nativeTextScope) {
      const fastLocal = `__ThestralUINativeFast${nativeName}${input.element.span.start}`
      const tagEdits = replaceTag(input.element, fastLocal)
      const styleEdits =
        styleEntries.length === 0
          ? []
          : input.element.form === 'jsx'
            ? jsxPropsEdits(input.element, styleEntries, '')
            : compiledPropsEdits(input, styleEntries, `_expressions: []`)
      if (!styleEdits) {
        return bailout(
          input,
          'local/unsupported-target',
          `Compiled ${input.element.form} call has no editable props argument`
        )
      }
      const inline = nativeInlinePlacement(input)
      const inlineEdits = inline
        ? [
            {
              start: input.element.span.start,
              end: input.element.span.start,
              content: `${inline.braces ? '{' : ''}${fastLocal}.inline(`,
              origin: input.element.span,
            },
            {
              start: input.element.span.end,
              end: input.element.span.end,
              content: `)${inline.braces ? '}' : ''}`,
              origin: input.element.span,
            },
          ]
        : []
      return {
        ok: true,
        edits: [...inlineEdits, ...tagEdits, ...defaultPropEdits, ...styleEdits],
        css: [],
        imports: [
          ...nativeStyleImports,
          ...nativeFastPath.imports,
          nativeImport,
          {
            content: `\nconst ${fastLocal} = require('thestralui/compiled')._withNativeStyle(${nativeLocal}, ${nativeStyleSource}, ${nativeFastPath.mappingLocal}${useHostView ? `, 'view'` : useHostText ? `, 'text'` : ''});`,
            origin: input.element.component.span,
          },
        ],
        flattened: true,
      }
    }
    const stableLocal = `__ThestralUIStable${nativeName}${input.element.span.start}`
    const result = output.expressions()
    if (!result.ok) return result
    const { expressions, styleParts } = result
    const tagEdits = replaceTag(input.element, stableLocal)
    const expressionEdits =
      styleEntries.length === 0
        ? []
        : input.element.form === 'jsx'
          ? jsxPropsEdits(
              input.element,
              styleEntries,
              expressions.length > 0 ? `_expressions={[${expressions.join(', ')}]}` : '',
              spreadReplacement
            )
          : compiledPropsEdits(
              input,
              styleEntries,
              `_expressions: [${expressions.join(', ')}]`,
              (entry) => spreadReplacement(input.element.form, entry)
            )
    if (!expressionEdits) {
      return bailout(
        input,
        'local/unsupported-target',
        `Compiled ${input.element.form} call has no editable props argument`
      )
    }
    return {
      ok: true,
      edits: [...tagEdits, ...defaultPropEdits, ...expressionEdits],
      css: [],
      imports: [
        ...nativeStyleImports,
        nativeImport,
        {
          content: `\nconst ${stableLocal} = require('thestralui/compiled')._withStableStyle(${nativeLocal}, (_theme, expressions) => [${styleParts.join(', ')}], ${themedStyleKeys ? 'true' : 'false'}, false${nativeTextScope ? `, ${JSON.stringify(nativeTextScope)}` : ''});`,
          origin: input.element.component.span,
        },
      ],
      flattened: true,
    }
  }
  const tagEdits = replaceTag(input.element, nativeLocal)
  const propsEdits =
    input.element.form === 'jsx'
      ? jsxPropsEdits(
          input.element,
          styleEntries,
          `style={${nativeStyleSource}}`,
          spreadReplacement
        )
      : compiledPropsEdits(input, styleEntries, `style: ${nativeStyleSource}`, (entry) =>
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
    edits: [...tagEdits, ...defaultPropEdits, ...propsEdits],
    css: [],
    imports: [...nativeStyleImports, nativeImport],
    flattened: true,
  }
}
