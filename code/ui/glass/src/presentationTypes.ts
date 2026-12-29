import type { ShareRequest, ShareResult } from './contracts/share'
export type { ShareRequest, ShareResult, ShareOption } from './contracts/share'
import type { AlertRequest, DialogRequest, DialogResult } from './contracts/presentations'
export type { AlertRequest, DialogRequest, DialogResult } from './contracts/presentations'
import type { useControlTypography } from './useControlTypography'

export type PresentationTypography = Record<
  'title' | 'body' | 'label',
  ReturnType<typeof useControlTypography>['token']
>

export interface PresentationActions {
  share(request: ShareRequest): Promise<ShareResult>
  alert(request: AlertRequest): Promise<DialogResult>
  actionSheet(request: DialogRequest): Promise<DialogResult>
}

export type Presentation =
  | {
      kind: 'share'
      request: ShareRequest
      isActive: () => boolean
      finish: (result: ShareResult) => void
    }
  | {
      kind: 'alert' | 'actionSheet'
      request: AlertRequest
      finish: (result: DialogResult) => void
    }
