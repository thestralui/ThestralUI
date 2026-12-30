import { MessageProvider, useMessages } from '../../messages/MessageProvider'
import { PortalHost } from '../portal/PortalRegistry'
import { PortalItem } from '../portal/PortalItem'
import { bindAdaptContent } from './nativeContent'

export const useAdaptContent = bindAdaptContent(
  useMessages,
  MessageProvider,
  PortalHost,
  PortalItem,
  PortalItem.getPlacement ?? (() => 'replay')
)
