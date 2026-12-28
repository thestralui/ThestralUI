// exported so the compiler applies the SAME host-validity decision when it
// flattens: a style-shaped key that fails this check must be dropped with a
// diagnostic, never kept as a DOM attribute (one predicate, two hosts)
export function isValidStyleKey(key: string, validStyles: Record<string, boolean>) {
  return key in validStyles
}

export function effectiveLifecycleKeys(keys?: Set<string>) {
  if (!keys) return
  const out = new Set<string>()
  for (const key of keys) {
    out.add(
      key === '--t-x' || key === '--t-y'
        ? 'translate'
        : key === '--t-scale-x' || key === '--t-scale-y'
          ? 'scale'
          : key
    )
  }
  return out
}

export function numericUnitValue(value: string, first: string, second: string): number {
  return value.length > first.length && (value.endsWith(first) || value.endsWith(second))
    ? +value.slice(0, -first.length)
    : NaN
}

export function resolveNumericValue(value: string): string | number {
  let numeric = numericUnitValue(value, 'px', 'dp')
  return isFinite(numeric) ? numeric : isFinite((numeric = +value)) ? numeric : value
}

export function partitionStyleProps(
  shorthands: Record<string, string | undefined>,
  stylePropsAll: object,
  props: object,
  options: {
    expandShorthands?: boolean
    filter?:
      | Readonly<Record<string, unknown>>
      | ((
          key: string,
          value: unknown,
          originalKey: string,
          isStyleProp: boolean
        ) => boolean)
  } = {}
) {
  const styleProps: Record<string, unknown> = {}
  const regularProps: Record<string, unknown> = {}
  const { expandShorthands = false, filter } = options
  const filterIsFunction = typeof filter === 'function'
  const propsRecord = props as Record<string, unknown>

  for (const originalKey in props) {
    if (!Object.hasOwn(props, originalKey)) continue

    const value = propsRecord[originalKey]
    const key = shorthands[originalKey] || originalKey
    const isStyleProp = key in stylePropsAll
    const selected = filter
      ? filterIsFunction
        ? filter(key, value, originalKey, isStyleProp)
        : Object.hasOwn(filter, key)
      : isStyleProp

    if (selected) {
      styleProps[expandShorthands ? key : originalKey] = value
    } else {
      regularProps[originalKey] = value
    }
  }

  return [styleProps, regularProps]
}
