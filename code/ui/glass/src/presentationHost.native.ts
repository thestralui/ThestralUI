import {
  getNativeCapabilities,
  nativeControlFailure,
  resolveControl,
  validateNativeControls,
} from '@thestralui/constants'
import {
  findNodeHandle,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native'
import type { AlertRequest, PresentationActions } from './presentationTypes'

import { createSharing } from './deviceShare.native'
import { windowAlert } from './windowAlert'

export function getSystemPresentation(
  control: 'Alert' | 'AlertTextField' | 'ActionSheet' | 'ShareSheet' = 'Alert'
): PresentationActions | undefined {
  if (!validateNativeControls([control])) return
  const entry = resolveControl(control)
  if (entry.kind === 'native' && getNativeCapabilities().platform === 'ios')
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
  if (host?.dialog) return windowAlert(host, request, dark, kind)
  nativeControlFailure(
    component,
    'Missing native module ' + entry.module + '.dialog. Link it and rebuild the app.'
  )
}

export const { getDirectShare, shareOptions } = createSharing(
  () => getNativeCapabilities().platform,
  () => {
    const entry = resolveControl('ShareSheet')
    if (entry.kind === 'native') return getNativeCapabilities().modules[entry.module]
  },
  getWindowAlert,
  (request) => {
    const { shareImages } =
      require('./shareImages.android') as typeof import('./shareImages.android')
    return shareImages(request)
  },
  nativeControlFailure
)

// A reader's long press has no touch coordinates for Android's word picker.
// Leave physical selection to TextView and select the whole item for this action.
export function shareTextActions(value: string) {
  const material =
    getNativeCapabilities().platform === 'android' &&
    getNativeCapabilities().modules?.ThestralMaterial
  if (!value || !material?.selectShareText) return
  return {
    ...(material.prepareShareText && {
      onLayout(event: LayoutChangeEvent) {
        const tag = findNodeHandle(event.currentTarget)
        if (tag != null) void material.prepareShareText(tag, value).catch(() => {})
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
