import { getConfigMaybe } from '../../../styling/config'
import {
  getNativeCapabilities,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '../../../runtime/ports/control-mode'
import {
  findNodeHandle,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from '../../../styling/ports/native-host'
import type { AlertRequest, PresentationActions } from './presentation-types'

import { createSharing } from '../../../runtime/ports/device-share'
import { windowAlert } from '../../../runtime/ports/presentations'

export function getSystemPresentation(
  control: 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet' = 'Alert'
): PresentationActions | undefined {
  if (!validateNativeControls([control])) return
  const entry = resolveControl(control)
  if (
    entry.kind === 'native' &&
    getNativeCapabilities().platform === 'ios' &&
    entry.module === 'ThestralPresentation'
  )
    return getNativeCapabilities().modules[entry.module]
}

export function getWindowAlert(
  request: AlertRequest,
  dark: boolean,
  kind: 'alert' | 'actionSheet' = 'alert'
) {
  if (getNativeCapabilities().platform !== 'android') return
  const component =
    kind === 'actionSheet'
      ? 'ActionSheet'
      : request.fields?.length
        ? 'AlertTextField'
        : 'Alert'
  const entry = resolveControl(component)
  if (entry.kind !== 'native') return
  const host = getNativeCapabilities().modules[entry.module]
  if (host && 'dialog' in host && typeof host.dialog === 'function')
    return windowAlert(host, request, dark, kind)
  nativeControlFailure(
    component,
    'Missing native module ' + entry.module + '.dialog. Link it and rebuild the app.'
  )
}

type Handlers = ReturnType<typeof createSharing>
let active: Handlers | undefined
function sharing(): Handlers {
  return (active ??= createSharing(
  () => getNativeCapabilities().platform,
  () => {
    const entry = resolveControl('ShareSheet')
    if (entry.kind === 'native') return getNativeCapabilities().modules[entry.module]
  },
  getWindowAlert,
  (request) => {
    const { shareImages } =
      require('../../../runtime/ports/share-images.android') as typeof import('../../../runtime/ports/share-images.android')
    return shareImages(
      request,
      getConfigMaybe()?.shareImageFiles ??
        (() => {
          throw new Error(
            'Pass shareImageFiles to createThestralUI to share Android image attachments.'
          )
        })
    )
  },
  nativeControlFailure
))
}

export const getDirectShare: Handlers['getDirectShare'] = (...args) => sharing().getDirectShare(...args)
export const shareOptions: Handlers['shareOptions'] = (...args) => sharing().shareOptions(...args)


// A reader's long press has no touch coordinates for Android's word picker.
// Leave physical selection to TextView and select the whole item for this action.
export function shareTextActions(value: string) {
  const material =
    getNativeCapabilities().platform === 'android'
      ? getNativeCapabilities().modules?.ThestralMaterial
      : undefined
  if (!value || !material?.selectShareText) return
  return {
    ...(material.prepareShareText && {
      onLayout(event: LayoutChangeEvent) {
        const tag = findNodeHandle(event.currentTarget)
        if (tag != null) void material.prepareShareText?.(tag, value).catch(() => {})
      },
    }),
    accessibilityActions: [{ name: 'longpress' }],
    onAccessibilityAction(event: AccessibilityActionEvent) {
      if (event.nativeEvent.actionName !== 'longpress') return
      const tag = findNodeHandle(event.currentTarget)
      if (tag != null) void material.selectShareText(tag, value).catch(() => {})
    },
  }
}
