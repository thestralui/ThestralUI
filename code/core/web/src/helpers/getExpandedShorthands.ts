import { getConfig } from '../config'

export function getExpandedShorthand<Key extends string, Props extends object>(
  propKey: Key,
  props: Props
): Key extends keyof Props ? Props[Key] | undefined : unknown
export function getExpandedShorthand(propKey: string, props: object) {
  const shorthands = getConfig().inverseShorthands
  return (
    (props as Record<string, unknown>)[propKey] ??
    (props as Record<string, unknown>)[shorthands[propKey]]
  )
}
