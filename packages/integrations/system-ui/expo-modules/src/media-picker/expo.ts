import type { Choose, MediaRequest, PickResult } from '@thestralui/contracts/input/files'

export const choosePhoto: Choose<MediaRequest> | undefined = undefined
export async function recoverPhoto(
  _requestId: string | null
): Promise<{ requestId: string; result: PickResult } | null> {
  return null
}
