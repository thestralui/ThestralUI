import type {
  Choose,
  MediaRequest,
  PickResult,
  PickedAsset,
} from '@thestralui/contracts/input/files'
import type { ImagePickerResult, ImagePickerErrorResult } from 'expo-image-picker'

let serial = 0
function failure(error: unknown): PickResult {
  const code =
    error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  return {
    status: 'error',
    error: { code: /denied|permission|unauthorized/i.test(code) ? 'denied' : 'read' },
  }
}

function selection(result: ImagePickerResult | ImagePickerErrorResult): PickResult {
  if ('code' in result) return failure(result)
  if (result.canceled) return { status: 'cancelled' }
  const assets: PickedAsset[] = []
  for (const asset of result.assets) {
    const mime = asset.mimeType?.toLowerCase().split(';')[0]
    const kind =
      asset.type ??
      (mime?.startsWith('image/') ? 'image' : mime?.startsWith('video/') ? 'video' : null)
    if (!asset.uri || (kind !== 'image' && kind !== 'video'))
      return { status: 'error', error: { code: 'read' } }
    assets.push({
      id: 'photo-' + ++serial,
      source: 'device',
      uri: asset.uri,
      name: asset.fileName ?? '',
      mimeType: mime ?? null,
      kind,
      bytes: asset.fileSize ?? null,
      width: asset.width,
      height: asset.height,
      durationMs: asset.duration ?? undefined,
    })
  }
  return { status: 'picked', assets }
}

let recovered = false
export const choosePhoto: Choose<MediaRequest> = async ({ kind, limit }) => {
  // Android may recreate the Activity without restarting this JS runtime.
  recovered = false
  try {
    const { launchImageLibraryAsync, VideoExportPreset } =
      require('expo-image-picker') as typeof import('expo-image-picker')
    return selection(
      await launchImageLibraryAsync({
        mediaTypes:
          kind === 'both'
            ? ['images', 'videos']
            : [kind === 'image' ? 'images' : 'videos'],
        allowsEditing: false,
        allowsMultipleSelection: limit > 1,
        selectionLimit: limit,
        legacy: false,
        base64: false,
        exif: false,
        videoExportPreset: VideoExportPreset.HighestQuality,
      })
    )
  } catch (error) {
    return failure(error)
  }
}

/** Call once on startup with the app's saved outstanding request, before launching another picker. */
export async function recoverPhoto(
  requestId: string | null
): Promise<{ requestId: string; result: PickResult } | null> {
  if (recovered) return null
  recovered = true
  try {
    const { getPendingResultAsync } =
      require('expo-image-picker') as typeof import('expo-image-picker')
    const pending = await getPendingResultAsync()
    return requestId && pending ? { requestId, result: selection(pending) } : null
  } catch (error) {
    return requestId ? { requestId, result: failure(error) } : null
  }
}
