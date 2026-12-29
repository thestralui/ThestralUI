import { MessageProvider, useMessages } from '../../../behaviors/messages/MessageProvider'
import { PortalHost } from '../../../behaviors/layering/portal/PortalRegistry'
import { PortalItem } from '../../../behaviors/layering/portal/PortalItem'
import { bindAdaptContent } from '../../../behaviors/layering/adapt/nativeContent'

export const useAdaptContent = bindAdaptContent(
  useMessages,
  MessageProvider,
  PortalHost,
  PortalItem,
  PortalItem.getPlacement ?? (() => 'replay')
)
