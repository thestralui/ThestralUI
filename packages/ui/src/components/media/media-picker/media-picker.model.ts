export function mediaKind(kind: string, mimeType: string | null) {
  if (kind === 'image' || kind === 'video') return kind
  const type = mimeType?.split('/')[0].toLowerCase()
  return type === 'image' || type === 'video' ? type : undefined
}
