import type {
  ShareRequest,
  ShareResult,
  ShareOption,
  Sharing,
} from '../../../../contracts/src/device/share'
import type {
  AlertRequest,
  DialogResult,
} from '../../../../contracts/src/system-ui/presentations'

interface ShareHost {
  share?(request: ShareRequest): Promise<ShareResult>
  shareText?(
    title: string | null,
    message: string,
    excluded: readonly string[]
  ): Promise<ShareResult>
}
export function createSharing(
  platform: () => string,
  resolve: () => ShareHost | undefined,
  getWindowAlert: (
    request: AlertRequest,
    dark: boolean
  ) => (() => Promise<DialogResult>) | undefined,
  shareImages: (request: ShareRequest) => ShareOption[],
  nativeControlFailure: (control: string, reason: string) => void
): Sharing
