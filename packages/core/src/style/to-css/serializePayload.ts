import type { ResolvedPayload } from '../resolve/references'

export function serializePayloadWeb(
  resolved: ResolvedPayload,
  toVar: (name: string) => string
): string {
  let out = ''
  for (const segment of resolved.segments) {
    if (typeof segment === 'string') {
      out += segment
      continue
    }
    const variable = toVar(segment.name)
    out +=
      segment.opacity === undefined
        ? variable
        : `color-mix(in srgb, ${variable} ${segment.opacity}%, transparent)`
  }
  return out
}
