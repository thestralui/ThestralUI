type Scheme = 'light' | 'dark'
type NativeColor = string | { dynamic: Record<Scheme, string> }

// The iOS host resolves DynamicColorIOS against its current appearance at draw time.
export function paintedColor(value: NativeColor, scheme: Scheme) {
  return typeof value === 'string' ? value : value.dynamic[scheme]
}
