// The registry derives state names using the same vocabulary as the styling
// tooling. Tests can supply a smaller table.
export type StateTables = {
  /** canonical state name -> flat value modifier (states.ts stateToModifier). */
  modifiers: Readonly<Record<string, string>>
  /** every canonical state name (states.ts stateNames). */
  allStates: readonly string[]
  /** canonical state name -> web attribute selector (states.ts stateToSelector). */
  selectors: Readonly<Record<string, string>>
}

// escape the RegExp metacharacters in an injected selector/prop literal.
function esc(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * scan a skin's TSX source and return the sorted, de-duplicated set of canonical
 * A1 state names it styles. three authoring forms, all uniform and additive:
 *
 *  1. runtime tier — a modifier in a flat value program, such as
 *     `opacity: '1 press:0.7'`. matched from `modifiers`.
 *  2. component tier — a `variants: { <state>: { … } }` block whose key is a
 *     canonical state name (open/checked/highlighted/invalid, and disabled,
 *     which real skins author as a variant rather than a disabled clause). matched
 *     from `allStates`.
 *  3. raw selector — a style keyed by the web attribute selector itself,
 *     e.g. `'[data-state="open"]': {…}`. matched from `selectors`. rare in
 *     thestralui source but recognized so nothing escapes the vocabulary.
 */
export function deriveStates(source: string, tables: StateTables): string[] {
  const found = new Set<string>()

  // 1. flat value modifiers, including combined clauses such as dark:press:0.7.
  for (const [state, modifier] of Object.entries(tables.modifiers)) {
    const re = new RegExp(`(^|[\\s"'\`])(?:[A-Za-z0-9@/-]+:)*${esc(modifier)}:`, 'm')
    if (re.test(source)) found.add(state)
  }

  // 2. variant keys that name a canonical state (component tier + disabled).
  //    only look at keys shaped like a variant/style branch (`name: {`) so we
  //    don't match a state word appearing in a comment or string.
  for (const state of tables.allStates) {
    const re = new RegExp(`(^|[\\s,{])${esc(state)}\\s*:\\s*\\{`, 'm')
    if (re.test(source)) found.add(state)
  }

  // 3. raw web attribute selectors used as style keys.
  for (const [state, selector] of Object.entries(tables.selectors)) {
    if (source.includes(selector)) found.add(state)
  }

  return [...found].sort()
}
