import type {
  ShareRequest,
  ShareOption,
  ShareResult,
} from '../../../../contracts/src/device/share'

export function getDirectShare(
  request: ShareRequest
): (() => Promise<ShareResult>) | undefined
export function shareOptions(
  request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>
): ShareOption[]
