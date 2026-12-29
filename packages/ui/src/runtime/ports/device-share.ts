import type {
  ShareRequest,
  ShareResult,
  ShareOption,
  Sharing,
} from '@thestralui/contracts/device/share'
import type {
  AlertRequest,
  DialogResult,
} from '@thestralui/contracts/system-ui/presentations'

interface ShareHost {
  share?(request: ShareRequest): Promise<ShareResult>
  shareText?(
    title: string | null,
    message: string,
    excluded: readonly string[]
  ): Promise<ShareResult>
}

export let createSharing: (
  platform: () => string,
  resolve: () => ShareHost | undefined,
  getWindowAlert: (
    request: AlertRequest,
    dark: boolean
  ) => (() => Promise<DialogResult>) | undefined,
  shareImages: (request: ShareRequest) => ShareOption[],
  nativeControlFailure: (control: string, reason: string) => void
) => Sharing

export function bindDeviceShare(host: { createSharing: typeof createSharing }) {
  ;({ createSharing } = host)
}
