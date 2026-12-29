export function formatControlMessage(
  message: string,
  values: Record<string, string | number>
) {
  return message.replace(/\{(\w+)\}/g, (placeholder: string, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder
  )
}
