export function expandShorthand(
  propKey: string,
  props: object,
  shorthands: Record<string, string>
) {
  return (
    (props as Record<string, unknown>)[propKey] ??
    (props as Record<string, unknown>)[shorthands[propKey]]
  )
}
