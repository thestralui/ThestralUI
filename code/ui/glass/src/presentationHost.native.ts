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
import type {
  AlertRequest,
  DialogResult,
  PresentationActions,
  ShareOption,
  ShareRequest,
} from './presentationTypes'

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
  if (host?.dialog) {
    const snapshot = {
      ...request,
      actions: request.actions.map((action) => ({ ...action })),
      fields: request.fields?.map((field) => ({ ...field })),
    }
    return async (): Promise<DialogResult> => {
      const result: DialogResult = await host.dialog(
        snapshot,
        kind === 'actionSheet',
        dark
      )
      if (
        !snapshot.actions.some(
          (action) => action.id === result?.action && !action.disabled
        )
      )
        return { action: null, values: {} }
      return result
    }
  }
  nativeControlFailure(
    component,
    'Missing native module ' + entry.module + '.dialog. Link it and rebuild the app.'
  )
}

export function getDirectShare(
  source: ShareRequest,
  dark = false,
  isMounted: () => boolean = () => true
) {
  const request = {
    ...source,
    items: source.items.map((item) => ({ ...item })),
    excludedActivityTypes: source.excludedActivityTypes?.slice(),
  }
  if (getNativeCapabilities().platform !== 'android') return
  const share = shareOptions(request)[0].run
  if (request.direct !== false) return share
  // The explicit preview is a native Material confirmation, never a JS card.
  return async () => {
    const preview = getWindowAlert(
      {
        title: request.title ?? request.shareLabel ?? '',
        message: request.items
          .filter((item) => item.type !== 'image')
          .map((item) => item.value)
          .join('\n'),
        actions: [
          { id: 'cancel', title: request.cancelLabel ?? 'Cancel', role: 'cancel' },
          { id: 'share', title: request.shareLabel ?? 'Share' },
        ],
      },
      dark
    )
    // A completed native dialog can outlive the screen that presented it.
    if ((await preview?.())?.action !== 'share' || !isMounted())
      return { completed: false, activityType: null }
    return share()
  }
}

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

export function shareOptions(request: ShareRequest): ShareOption[] {
  if (
    getNativeCapabilities().platform === 'android' &&
    request.items.some((item) => item.type === 'image')
  ) {
    const { shareImages } =
      require('./shareImages.android') as typeof import('./shareImages.android')
    return shareImages(request)
  }
  return [
    {
      id: 'share-items',
      label: request.shareLabel ?? 'Share',
      async run() {
        const entry = resolveControl('ShareSheet')
        const { platform, modules } = getNativeCapabilities()
        const material = entry.kind === 'native' ? modules[entry.module] : undefined
        if (platform === 'ios') {
          if (material?.share) return material.share(request)
          nativeControlFailure(
            'ShareSheet',
            'Missing native module ThestralPresentation.share. Link it and rebuild the app.'
          )
          return { completed: false, activityType: null }
        }
        const message = request.items.map((item) => item.value).join('\n')
        if (getNativeCapabilities().platform === 'android' && material?.shareText) {
          // Android's chooser preview reads EXTRA_TITLE. Share.share sets only the subject.
          return material.shareText(
            request.title ?? null,
            message,
            request.excludedActivityTypes ?? []
          )
        }
        nativeControlFailure(
          'ShareSheet',
          'Missing native module ThestralMaterial.shareText. Link it and rebuild the app.'
        )
        return { completed: false, activityType: null }
      },
    },
  ]
}
