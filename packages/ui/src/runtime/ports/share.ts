import type {
  ShareRequest,
  ShareOption,
  ShareResult,
} from '@thestralui/contracts/device/share'

export let getDirectShare: (
  request: ShareRequest
) => (() => Promise<ShareResult>) | undefined

export let shareOptions: (
  request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>
) => ShareOption[]

export function bindShare(host: {
  getDirectShare: typeof getDirectShare
  shareOptions: typeof shareOptions
}) {
  ;({ getDirectShare, shareOptions } = host)
}
