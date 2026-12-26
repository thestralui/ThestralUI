import { getConfig } from '../config'

// A nullish longhand reads the configured inverse key. The configuration
// can be supplied at runtime, so the fallback can be any authored value.
type ExpandedValue<Key extends string, Props extends object> = Props extends unknown
  ? Key extends keyof Props
    ? Extract<Props[Key], null | undefined> extends never
      ? Props[Key] | (string extends keyof Props ? undefined : never)
      : Props[keyof Props] | undefined
    : unknown
  : never

export function getExpandedShorthand<
  Key extends string = string,
  Props extends object = object,
>(propKey: Key, props: Props): ExpandedValue<Key, Props>
export function getExpandedShorthand(propKey: string, props: object) {
  const shorthands = getConfig().inverseShorthands
  return (
    (props as Record<string, unknown>)[propKey] ??
    (props as Record<string, unknown>)[shorthands[propKey]]
  )
}
