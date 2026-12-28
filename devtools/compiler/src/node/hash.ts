import { createHash } from 'node:crypto'
import type { HostModuleInput, HostResolvedImport } from '../core/contracts'

/** The one content hash every compiler cache identity is built from. */
export function contentHash(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex')
}

export function sourceContentHash(source: string): string {
  return contentHash(source)
}

function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

function stableImports(imports: readonly HostResolvedImport[]): HostResolvedImport[] {
  return [...imports].sort((left, right) => {
    const bySpecifier = compareCodeUnits(left.specifier, right.specifier)
    return bySpecifier || compareCodeUnits(left.resolvedId, right.resolvedId)
  })
}

export function moduleContentHash(input: HostModuleInput): string {
  const hash = createHash('sha256')
  hash.update(input.source)
  hash.update('\0')
  for (const dependency of stableImports(input.imports)) {
    hash.update(dependency.specifier)
    hash.update('\0')
    hash.update(dependency.resolvedId)
    hash.update('\0')
    hash.update(dependency.external ? 'external' : 'internal')
    hash.update('\0')
  }
  return hash.digest('hex')
}

function stringify(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    return `[${value.map((child) => stringify(child) ?? 'null').join(',')}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => compareCodeUnits(left, right))
      .map(([key, child]) => [key, stringify(child)] as const)
      .filter((entry): entry is readonly [string, string] => entry[1] !== undefined)
    return `{${entries
      .map(([key, child]) => `${JSON.stringify(key)}:${child}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

/**
 * Key-order-independent JSON. Cache identities are hashed from this, so two
 * objects that differ only in property order must serialize identically.
 */
export function stableStringify(value: unknown): string {
  const serialized = stringify(value)
  if (serialized === undefined) throw new Error('Cannot serialize undefined cache root')
  return serialized
}
