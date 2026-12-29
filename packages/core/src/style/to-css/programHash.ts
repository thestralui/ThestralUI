import { simpleHash } from '../hash'
// Deterministic identity for one lowered program.
//
// A (longhand property, program, config revision) triple hashes to one class
// name, which is the whole dedup mechanism for the program block encoding: a
// class name fully determines its block, so duplicate arrival is idempotent and
// dedup is a name check.
//
// Server and client must agree, so nothing here may depend on iteration order,
// config object identity, or insertion history. The config revision is the
// caller's opaque stamp for "the resolved config that produced these payloads".

import { clauseConditionSetKey } from '../parse/clauseIdentity'
import type { ParsedValue } from '../parse/valueTypes'

/**
 * The exact string that identifies a program. Every variable-length part is
 * length-prefixed, so no payload can forge a boundary and two different
 * programs cannot normalize to the same key. Also usable as the upstream
 * parse/lower cache key.
 */
export function normalizeProgramKey(
  property: string,
  value: ParsedValue,
  configRevision: string
): string {
  let key = `${configRevision.length}:${configRevision}${property.length}:${property}`
  key += value.base === null ? 'n' : `b${value.base.length}:${value.base}`
  for (const clause of value.clauses) {
    const modifiers = clauseConditionSetKey(clause.modifiers)
    key += `c${modifiers.length}:${modifiers}${clause.payload.length}:${clause.payload}`
  }
  return key
}

/**
 * Short per-property prefix for readability in devtools: the first letter of
 * each camelCase word, so `backgroundColor` is `bc` and `borderTopLeftRadius`
 * is `btlr`. Abbreviations may collide (`backgroundColor` and `backgroundClip`
 * are both `bc`); the hash carries the property name, so the full class name
 * still differs. This is a label, not identity.
 */
export function propertyAbbreviation(property: string): string {
  let out = ''
  for (let index = 0; index < property.length; index++) {
    const code = property.charCodeAt(index)
    const isWordStart =
      index === 0 ||
      (code >= 65 && code <= 90) ||
      // a dash also starts a word, so the transform family's custom properties
      // read as `--t-x` -> `tx` rather than collapsing to the fallback
      property.charCodeAt(index - 1) === 45
    if (isWordStart && ((code >= 65 && code <= 90) || (code >= 97 && code <= 122))) {
      out += property[index].toLowerCase()
    }
  }
  return out || 'x'
}

/** the css-safe class name that owns this program's block, eg `_bc-1076745300` */
export function programClassName(
  property: string,
  value: ParsedValue,
  configRevision: string
): string {
  const hash = simpleHash(normalizeProgramKey(property, value, configRevision), 'strict')
  // `strict` returns '' when the accumulator lands on 0, which would make every
  // such program share one name
  return `_${propertyAbbreviation(property)}-${hash || '0'}`
}
