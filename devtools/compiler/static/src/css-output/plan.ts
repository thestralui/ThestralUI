import type {
  CandidateInput,
  DynamicStyleEntry,
  StaticConfig,
} from '../decisions/candidate'
import { staticObject } from '../decisions/candidate'
import { conflictsWithInline, cssOwnersConflict } from './ownership'

type Component = CandidateInput['component']
interface CssRules {
  conditionalClassEntry(entry: DynamicStyleEntry, component: Component): boolean
  directStyleName(name: string, component: Component): string | null
  styleOwners(name: string, value: unknown, config: StaticConfig): Set<string> | null
  dynamicStyleOwners(name: string, config: StaticConfig): Set<string> | null
  staysLiteral(
    name: string,
    value: unknown,
    config: StaticConfig,
    cssProperty: string
  ): boolean
}

// An inline expression and a conditional class can coexist when they own
// independent properties. Check every candidate before choosing either output.
export function planDynamicStyles(
  input: CandidateInput,
  props: Record<string, unknown>,
  dynamicStyleEntries: DynamicStyleEntry[],
  enabled: boolean,
  resolvedCssTransition: string | null,
  rules: CssRules
) {
  const { component } = input
  const {
    conditionalClassEntry,
    directStyleName,
    dynamicStyleOwners,
    styleOwners,
    staysLiteral,
  } = rules
  let dynamicHostStyleProperties: string[] | null = null
  // the entries carried as inline style: all of them when they all
  // lower that way, else the ones that do not lower per branch as classes,
  // so `width={w * 2}` shares an element with `bg={cond ? 'red' : 'blue'}`
  let inlineEntries: DynamicStyleEntry[] = []
  const inlineOwners = new Set<string>()
  // the inline CSS properties taken from the element's style object. the
  // style layer is the runtime's highest tier, and an inline style wins
  // over a class in CSS, so a class on the same property may coexist
  const inlineMemberOwners = new Set<string>()
  const inlineAttempts = [dynamicStyleEntries]
  {
    const rest = dynamicStyleEntries.filter(
      (entry) => !conditionalClassEntry(entry, component)
    )
    if (rest.length > 0 && rest.length < dynamicStyleEntries.length) {
      inlineAttempts.push(rest)
    }
  }
  if (
    enabled &&
    (input.element.form === 'jsx' || input.element.propsSpan !== null) &&
    dynamicStyleEntries.length > 0 &&
    !input.element.entries.some(
      (entry) => entry.kind === 'spread' && entry.value.kind !== 'static'
    )
  ) {
    for (const attempt of inlineAttempts) {
      const seen = new Set<string>()
      const properties: string[] = []
      const dynamicOwners = new Set<string>()
      const memberOwners = new Set<string>()
      for (const entry of attempt) {
        if (
          entry.kind !== 'prop' ||
          (entry.value.kind !== 'bailout' && entry.value.kind !== 'conditional')
        ) {
          continue
        }
        const name = directStyleName(entry.name, component)
        if (!name || seen.has(name)) {
          properties.length = 0
          break
        }
        const owners = dynamicStyleOwners(name, component.staticConfig as StaticConfig)
        if (!owners) {
          properties.length = 0
          break
        }
        let property: string | null = null
        const expression = input.source.slice(
          entry.value.span.start,
          entry.value.span.end
        )
        if (resolvedCssTransition !== null && (name === 'opacity' || name === 'scale')) {
          property =
            name === 'opacity'
              ? `opacity: (${expression})`
              : `transform: "scale(" + (${expression}) + ")"`
        } else if (entry.value.kind === 'bailout' && owners.has(name)) {
          const dynamic = entry.value.dynamic
          if (dynamic?.type === 'number') {
            property = `${JSON.stringify(name)}: (${expression})`
          } else if (dynamic?.type === 'string' && dynamic.values?.length) {
            let valuesStayLiteral = true
            for (const value of dynamic.values) {
              if (
                !staysLiteral(
                  entry.name,
                  value,
                  component.staticConfig as StaticConfig,
                  name
                )
              ) {
                valuesStayLiteral = false
                break
              }
            }
            if (valuesStayLiteral) {
              property = `${JSON.stringify(name)}: (${expression})`
            }
          }
        }
        if (!property) {
          properties.length = 0
          break
        }
        seen.add(name)
        for (const owner of owners) {
          dynamicOwners.add(owner)
          if (entry.styleMember) memberOwners.add(owner)
        }
        properties.push(property)
      }
      if (
        properties.length === attempt.length &&
        !input.element.entries.some((entry) => {
          if (entry.kind !== 'prop' || entry.value.kind !== 'static') return false
          const name = directStyleName(entry.name, component)
          if (!name) return false
          const owners = styleOwners(
            name,
            entry.value.value,
            component.staticConfig as StaticConfig
          )
          return !!owners && conflictsWithInline(owners, dynamicOwners, memberOwners)
        }) &&
        // the static members of the style object outrank every direct
        // prop at runtime, so an inline dynamic direct prop on the same
        // property would invert them
        !Object.entries(staticObject(props.style) ? props.style : {}).some(
          ([name, value]) => {
            const owners = styleOwners(
              name,
              value,
              component.staticConfig as StaticConfig
            )
            return !!owners && cssOwnersConflict(owners, dynamicOwners)
          }
        )
      ) {
        dynamicHostStyleProperties = properties
        inlineEntries = attempt
        for (const owner of dynamicOwners) inlineOwners.add(owner)
        for (const owner of memberOwners) inlineMemberOwners.add(owner)
        break
      }
    }
  }
  // web per-branch conditional classes need the same preconditions the
  // native per-branch path has, and take precedence over web partial
  // extraction because a full flatten beats a runtime component
  const inlineCoversAll =
    dynamicHostStyleProperties !== null &&
    inlineEntries.length === dynamicStyleEntries.length
  // the entries that lower per branch as classes: all of them, or the ones
  // that could not be emitted as inline properties
  const webClassEntries =
    dynamicHostStyleProperties === null
      ? dynamicStyleEntries
      : dynamicStyleEntries.filter((entry) => !inlineEntries.includes(entry))
  const supportsWebConditionalClasses =
    enabled &&
    (input.element.form === 'jsx' || input.element.propsSpan !== null) &&
    !inlineCoversAll &&
    webClassEntries.length > 0 &&
    webClassEntries.every((entry) => conditionalClassEntry(entry, component))
  return {
    dynamicHostStyleProperties,
    inlineOwners,
    inlineMemberOwners,
    inlineCoversAll,
    webClassEntries,
    supportsWebConditionalClasses,
  }
}

export type CssPlan = ReturnType<typeof planDynamicStyles>
