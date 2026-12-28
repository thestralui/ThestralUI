import {
  serializeBranch,
  type BranchResolver,
  type StyleSplit,
} from '../codegen/branches'
import {
  compiledPropsEdits,
  jsxPropsEdits,
  isSerializableStyle,
  serializedProps,
} from '../codegen/props'
import {
  bailout,
  staticObject,
  type CandidateInput,
  type CandidateResult,
  type DynamicStyleEntry,
  type MaterializedElement,
  type SourceEdit,
} from '../decisions/candidate'
import { conflictsWithInline } from './ownership'
import type { CssPlan } from './plan'

export function jsxClassName(value: string): string {
  return `className=${JSON.stringify(value)}`
}

export function objectClassName(value: string): string {
  return `className: ${JSON.stringify(value)}`
}

function serializedStyle(
  style: Record<string, unknown> | null,
  dynamicProperties: readonly string[]
): string {
  if (dynamicProperties.length === 0) return style ? JSON.stringify(style) : ''
  return `{ ${[
    ...(style
      ? Object.entries(style).map(
          ([name, value]) => `${JSON.stringify(name)}: ${JSON.stringify(value)}`
        )
      : []),
    ...dynamicProperties,
  ].join(', ')} }`
}

interface CssOutput extends BranchResolver {
  plan: CssPlan
  split: StyleSplit
  props: Record<string, unknown>
  domStyleProgram?: MaterializedElement['entries'][number]
  styleEntries: MaterializedElement['entries']
  spreadReplacement(
    form: MaterializedElement['form'],
    entry: MaterializedElement['entries'][number]
  ): string
  tagEdits: SourceEdit[]
  webPropEdits: SourceEdit[]
  additions: [string, string][]
  extract(
    split: StyleSplit,
    props: Record<string, unknown>,
    includeRuntimeBase: boolean
  ): { className: string; css: string[] }
  resolveStyleHandle(value: Record<string, unknown>): StyleSplit | null
  frontendClassDomain(
    entry: DynamicStyleEntry,
    component: CandidateInput['component']
  ): string[] | null
}

export function emitCss(input: CandidateInput, output: CssOutput): CandidateResult {
  const { component } = input
  const {
    split,
    props,
    domStyleProgram,
    styleEntries,
    spreadReplacement,
    tagEdits,
    webPropEdits,
    additions,
    extract,
    resolveStyleHandle,
    frontendClassDomain,
    collectLeaves,
    resolveBranch,
  } = output
  const {
    dynamicHostStyleProperties,
    inlineOwners,
    inlineMemberOwners,
    webClassEntries,
    supportsWebConditionalClasses,
  } = output.plan
  const artifacts = extract(split, props, true)
  const className = artifacts.className
  const rawInlineStyle = split.viewProps?.style
  const inlineStyle =
    staticObject(rawInlineStyle) && Object.keys(rawInlineStyle).length > 0
      ? (rawInlineStyle as Record<string, unknown>)
      : null
  if (rawInlineStyle && !inlineStyle && !isSerializableStyle(rawInlineStyle)) {
    return bailout(
      input,
      'local/unsupported-target',
      'Web inline style output is not a static serializable value'
    )
  }
  const programCSS: string[] = []
  const programClassSources: string[] = []
  if (domStyleProgram?.kind === 'prop' && domStyleProgram.value.kind === 'dom-style') {
    for (const item of domStyleProgram.value.items) {
      if (item.value.kind !== 'static' || !staticObject(item.value.value)) {
        return bailout(
          input,
          'local/dynamic-style-value',
          'Every style() handle in a style array must be statically evaluable',
          item.value.span
        )
      }
      const itemSplit = resolveStyleHandle(item.value.value)
      if (!itemSplit) {
        return bailout(
          input,
          'local/style-resolution-failed',
          'A style() handle could not be resolved',
          item.value.span
        )
      }
      const itemInline = itemSplit.viewProps?.style
      if (staticObject(itemInline) && Object.keys(itemInline).length > 0) {
        return bailout(
          input,
          'local/unsupported-target',
          'Conditional web style() handles must lower to CSS classes',
          item.value.span
        )
      }
      const itemArtifacts = extract(itemSplit, item.value.value, false)
      programCSS.push(...itemArtifacts.css)
      if (itemArtifacts.className) {
        const condition = item.condition
          ? input.source.slice(item.condition.start, item.condition.end)
          : null
        programClassSources.push(
          condition
            ? `(${condition}) && ${JSON.stringify(itemArtifacts.className)}`
            : JSON.stringify(itemArtifacts.className)
        )
      }
    }
  }
  // web per-branch conditional lowering: both branches resolve through the
  // full pipeline; classes shared by both branches stay static and each
  // branch's remainder becomes one ternary className segment. v3's web
  // font architecture makes this cheap: sizes are family-independent
  // variables, so a conditional fontFamily flips only its font_* class.
  const baseStaticClasses = new Set(className.split(' ').filter(Boolean))
  const staticClasses = new Set(baseStaticClasses)
  const webConditionalCSS: string[] = []
  const webConditionalKeys = new Set<string>()
  const webConditionalEntries = supportsWebConditionalClasses ? webClassEntries : []
  // inline style from conditional branches: a value every branch shares
  // hoists into the element's style, and a value that differs becomes one
  // conditional inline property. the css driver keeps transitioned
  // properties inline, so this is how a conditional className carrying
  // `transition-*` classes lowers
  let webInlineStyle: Record<string, unknown> | null = inlineStyle
  const conditionalInlineProperties: string[] = []
  for (const entry of webConditionalEntries) {
    const tree = entry.value.kind === 'conditional' ? entry.value.tree : null
    const domain = frontendClassDomain(entry, component)
    if (!tree && !domain) continue
    const leaves = tree
      ? collectLeaves(tree)
      : domain!.map((value) => ({ value, dependencies: [] }))
    const leafArtifactsMap = new Map<
      (typeof leaves)[number],
      { classes: string[]; css: string[] }
    >()
    const leafStyles = new Map<(typeof leaves)[number], Record<string, unknown>>()
    const entryConditionalKeys = new Set<string>()

    for (const leaf of leaves) {
      const { branchProps, branchSplit } = resolveBranch(entry, leaf.value)
      if (!branchSplit) {
        return bailout(
          input,
          'local/dynamic-style-value',
          `Conditional ${entry.name} branch could not be resolved`,
          entry.value.span
        )
      }
      for (const viewPropsKey of new Set([
        ...Object.keys(branchSplit.viewProps ?? {}),
        ...Object.keys(split.viewProps ?? {}),
      ])) {
        if (viewPropsKey === 'className' || viewPropsKey === 'style') continue
        if (
          JSON.stringify(branchSplit.viewProps?.[viewPropsKey]) !==
          JSON.stringify(split.viewProps?.[viewPropsKey])
        ) {
          return bailout(
            input,
            'local/dynamic-style-value',
            `Conditional ${entry.name} branch changes ${viewPropsKey}, which conditional classes cannot express`,
            entry.value.span
          )
        }
      }
      const branchInline = branchSplit.viewProps?.style
      if (branchInline !== undefined && !staticObject(branchInline)) {
        return bailout(
          input,
          'local/dynamic-style-value',
          `Conditional ${entry.name} branch style is not a static object`,
          entry.value.span
        )
      }
      leafStyles.set(
        leaf,
        staticObject(branchInline) ? (branchInline as Record<string, unknown>) : {}
      )
      const changedKeys = new Set<string>()
      for (const key of new Set([
        ...Object.keys(branchSplit.classNames ?? {}),
        ...Object.keys(split.classNames ?? {}),
      ])) {
        if (
          JSON.stringify(branchSplit.classNames?.[key]) !==
          JSON.stringify(split.classNames?.[key])
        ) {
          changedKeys.add(key)
        }
      }
      const branchStyle = branchSplit.viewProps?.style
      const baseStyle = split.viewProps?.style
      if (staticObject(branchStyle) || staticObject(baseStyle)) {
        for (const key of new Set([
          ...Object.keys(staticObject(branchStyle) ? branchStyle : {}),
          ...Object.keys(staticObject(baseStyle) ? baseStyle : {}),
        ])) {
          if (
            JSON.stringify(staticObject(branchStyle) ? branchStyle[key] : undefined) !==
            JSON.stringify(staticObject(baseStyle) ? baseStyle[key] : undefined)
          ) {
            changedKeys.add(key)
          }
        }
      }
      for (const key of changedKeys) {
        if (webConditionalKeys.has(key)) {
          return bailout(
            input,
            'local/dynamic-style-value',
            `Multiple conditionals contribute ${key}; their interaction cannot be resolved per-branch`,
            entry.value.span
          )
        }
        entryConditionalKeys.add(key)
      }
      if (conflictsWithInline(changedKeys, inlineOwners, inlineMemberOwners)) {
        return bailout(
          input,
          'local/dynamic-style-value',
          `${entry.name} and an inline dynamic style both contribute a CSS property; their precedence cannot be resolved per-branch`,
          entry.value.span
        )
      }
      const branchArtifacts = extract(branchSplit, branchProps, true)
      leafArtifactsMap.set(leaf, {
        classes: branchArtifacts.className.split(' ').filter(Boolean),
        css: branchArtifacts.css,
      })
    }
    for (const key of entryConditionalKeys) webConditionalKeys.add(key)

    const styleKeys = new Set<string>(Object.keys(webInlineStyle ?? {}))
    for (const leaf of leaves) {
      for (const key of Object.keys(leafStyles.get(leaf) ?? {})) styleKeys.add(key)
    }
    for (const key of styleKeys) {
      const serialized = leaves.map((leaf) => JSON.stringify(leafStyles.get(leaf)?.[key]))
      if (serialized.every((value) => value === serialized[0])) {
        if (serialized[0] === JSON.stringify(webInlineStyle?.[key])) continue
        const next = { ...webInlineStyle }
        if (serialized[0] === undefined) delete next[key]
        else next[key] = leafStyles.get(leaves[0]!)![key]
        webInlineStyle = Object.keys(next).length > 0 ? next : null
        continue
      }
      if (!tree) {
        return bailout(
          input,
          'local/dynamic-style-value',
          `Conditional ${entry.name} branch changes style, which a class table cannot express`,
          entry.value.span
        )
      }
      const serializedValue = serializeBranch(input.source, tree, (leaf) =>
        String(JSON.stringify(leafStyles.get(leaf)?.[key]))
      )
      conditionalInlineProperties.push(`${JSON.stringify(key)}: (${serializedValue})`)
    }

    for (const artifacts of leafArtifactsMap.values()) {
      webConditionalCSS.push(...artifacts.css)
    }

    const allLeafArtifacts = leaves.map((l) => leafArtifactsMap.get(l)!)
    const sharedInConditional = new Set(
      allLeafArtifacts[0]?.classes.filter((c) =>
        allLeafArtifacts.every((a) => a.classes.includes(c))
      ) ?? []
    )
    for (const cls of baseStaticClasses) {
      if (!sharedInConditional.has(cls)) staticClasses.delete(cls)
    }
    for (const cls of sharedInConditional) {
      if (!baseStaticClasses.has(cls)) staticClasses.add(cls)
    }

    const leafClasses = (leaf: (typeof leaves)[number]): string => {
      const artifacts = leafArtifactsMap.get(leaf)
      const only = artifacts
        ? artifacts.classes.filter((item) => !sharedInConditional.has(item))
        : []
      return only.join(' ')
    }

    if (leaves.every((leaf) => leafClasses(leaf) === '')) {
      // every branch's classes hoisted, or the branches differ only in
      // inline style
    } else if (tree) {
      programClassSources.push(
        serializeBranch(input.source, tree, (leaf) => JSON.stringify(leafClasses(leaf)))
      )
    } else {
      // the runtime string picks its resolved classes; a string outside the
      // domain cannot occur, since the domain is the array's full contents
      const table = Object.fromEntries(
        leaves.map((leaf) => [leaf.value, leafClasses(leaf)])
      )
      const key = input.source.slice(entry.value.span.start, entry.value.span.end)
      programClassSources.push(`(${JSON.stringify(table)})[${key}]`)
    }
  }
  const webClassName = [...staticClasses].join(' ')
  const hasStyleProgram = programClassSources.length > 0
  const classNameExpression = hasStyleProgram
    ? `[${[JSON.stringify(webClassName), ...programClassSources].join(', ')}].filter(Boolean).join(" ")`
    : null
  const webInlineProperties = [
    ...(dynamicHostStyleProperties ?? []),
    ...conditionalInlineProperties,
  ]
  const serializedInlineStyle = serializedStyle(webInlineStyle, webInlineProperties)
  const jsx = input.element.form === 'jsx'
  const classAttribute = classNameExpression
    ? jsx
      ? `className={${classNameExpression}}`
      : `className: ${classNameExpression}`
    : !webClassName
      ? ''
      : jsx
        ? jsxClassName(webClassName)
        : objectClassName(webClassName)
  const styleAttribute = !serializedInlineStyle
    ? ''
    : jsx
      ? `style={${serializedInlineStyle}}`
      : `style: ${serializedInlineStyle}`
  const webCSS = [...new Set([...artifacts.css, ...programCSS, ...webConditionalCSS])]
  const webExtraProps = serializedProps(input.element.form, additions)
  const replacement = [classAttribute, styleAttribute, webExtraProps]
    .filter(Boolean)
    .join(jsx ? ' ' : ', ')
  const propsEdits = jsx
    ? jsxPropsEdits(input.element, styleEntries, replacement, spreadReplacement)
    : compiledPropsEdits(input, styleEntries, replacement, (entry) =>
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
    edits: [...tagEdits, ...webPropEdits, ...propsEdits],
    css: webCSS,
    imports: [],
    flattened: true,
  }
}
