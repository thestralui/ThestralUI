import type {
  AlertRequest,
  DialogResult,
  PresentationActions,
  PresentationTypography,
  ShareRequest,
  ShareOption,
} from './presentationTypes'

import { shareOptions as choices } from './browserShare'
export { getDirectShare } from './browserShare'

export function getSystemPresentation(): PresentationActions | undefined {
  return undefined
}

export function getWindowAlert(
  _request: AlertRequest,
  _dark: boolean,
  _actionColor?: string,
  _typography?: PresentationTypography,
  _kind?: 'alert' | 'actionSheet'
): (() => Promise<DialogResult>) | undefined {
  return undefined
}

export function shareTextActions(_value: string) {
  return {}
}

export function shareOptions(
  request: ShareRequest & Required<Pick<ShareRequest, 'shareLabel' | 'copyLabel'>>
): ShareOption[] {
  return choices(request, navigator)
}
