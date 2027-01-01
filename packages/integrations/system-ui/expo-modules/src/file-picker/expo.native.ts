import type { Choose, FileRequest } from '@thestralui/contracts/input/files'

let serial = 0
export const chooseFile: Choose<FileRequest> = async ({ types, limit }) => {
  try {
    const { getDocumentAsync } =
      require('expo-document-picker') as typeof import('expo-document-picker')
    const result = await getDocumentAsync({
      type: [...types],
      multiple: limit > 1,
      copyToCacheDirectory: true,
    })
    if (result.canceled) return { status: 'cancelled' }
    if (result.assets.some((asset) => !asset.uri))
      return { status: 'error', error: { code: 'read' } }
    return {
      status: 'picked',
      assets: result.assets.map((asset) => ({
        id: 'doc-' + ++serial,
        source: 'device',
        uri: asset.uri,
        kind: 'file',
        name: asset.name,
        mimeType: asset.mimeType ?? null,
        bytes: asset.size ?? null,
      })),
    }
  } catch {
    return { status: 'error', error: { code: 'read' } }
  }
}
