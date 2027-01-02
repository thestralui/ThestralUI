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

export function typeHint(type: string) {
  switch (type) {
    case 'text/plain':
      return 'TXT'
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return 'DOCX'
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return 'XLSX'
    default:
      return /^[^/]+\/[a-z0-9]{1,8}$/.test(type) ? type.split('/')[1].toUpperCase() : type
  }
}
