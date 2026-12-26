export type GenericProps = Record<string, any>

// layers merge in order (defaults, styled context, the caller's props), so key
// order in the result follows that order. one rule for every layer: an
// undefined value never replaces what a lower layer set (React defaultProps
// semantics); it lands only when nothing set the key, which keeps `key in
// props` true for a caller who passed the key.
const mergeLayer = (out: GenericProps, layer: object) => {
  for (const key in layer) {
    const value = (layer as Record<string, unknown>)[key]
    if (value === undefined && key in out) continue
    out[key] = value
  }
}

export const mergeProps = (defaultProps: object, props: object) => {
  const out: GenericProps = {}
  mergeLayer(out, defaultProps)
  mergeLayer(out, props)
  return out
}

// same merge with a styled-context layer between defaults and props. also
// reports which context keys the caller's props overrode, in prop order, so
// the component can stop publishing those to its own descendants.
export const mergeComponentProps = (
  defaultProps: object | null | undefined,
  contextProps: object | null | undefined,
  props: object
) => {
  let overriddenContext: GenericProps | null = null

  if (!defaultProps && !contextProps) {
    return [props, overriddenContext] as const
  }

  const out: GenericProps = {}
  if (defaultProps) mergeLayer(out, defaultProps)
  // A button's non-submitting type belongs to its built-in host. Reserve
  // the keys in order, then supply both only if no other host was chosen.
  const defaultButton =
    process.env.THESTRALUI_TARGET === 'web' &&
    out.render === 'button' &&
    out.type === 'button'
  if (defaultButton) out.render = out.type = undefined
  if (contextProps) {
    // undefined context defaults declare a key without overriding styled values.
    for (const key in contextProps) {
      const value = (contextProps as Record<string, unknown>)[key]
      if (value !== undefined) out[key] = value
    }
  }

  for (const key in props) {
    const value = (props as Record<string, unknown>)[key]
    if (value === undefined && key in out) continue
    out[key] = value
    if (contextProps && key in contextProps) {
      overriddenContext ||= {}
      overriddenContext[key] = value
    }
  }

  if (defaultButton && out.render === undefined) {
    out.render = 'button'
    if (out.type === undefined) out.type = 'button'
  }

  // Both renderers give role priority over accessibilityRole. The caller's
  // explicit role still wins over either spelling inherited from defaults.
  const caller = props as GenericProps
  if (caller.accessibilityRole != null && caller.role == null) delete out.role
  return [out, overriddenContext] as const
}
