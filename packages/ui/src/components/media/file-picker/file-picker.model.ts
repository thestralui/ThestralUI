export function mime(type: string) {
  return type.split(';', 1)[0].trim().toLowerCase()
}
export function acceptsType(types: readonly string[], value: string | null) {
  const type = mime(value ?? '')
  return types.some(
    (filter) =>
      filter === '*/*' ||
      (!!type &&
        (filter === type ||
          (filter.endsWith('/*') && type.startsWith(filter.slice(0, -1)))))
  )
}
