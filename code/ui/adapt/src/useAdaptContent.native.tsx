import { MessageProvider, useMessages } from '@thestralui/core'
import { PortalHost, PortalItem } from '@thestralui/portal'
import { bindAdaptContent } from './nativeContent'

export const useAdaptContent = bindAdaptContent(
  useMessages,
  MessageProvider,
  PortalHost,
  PortalItem,
  PortalItem.getPlacement ?? (() => 'replay')
)
