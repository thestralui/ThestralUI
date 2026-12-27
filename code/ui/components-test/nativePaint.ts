// The iOS host resolves DynamicColorIOS against its current appearance at draw
// time. Flatten the rendered style first so only the winning color is inspected.
export function paintedStyle(style: unknown, scheme: string) {
  const paint = Object.assign({}, ...[style].flat(Infinity))
  for (const key of Object.keys(paint)) {
    const value = paint[key]
    if (value?.dynamic) paint[key] = value.dynamic[scheme]
  }
  return paint
}
