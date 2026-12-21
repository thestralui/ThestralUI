import {
  Alert,
  findNodeHandle,
  Platform,
  Share,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native'
import type {
  AlertRequest,
  DialogResult,
  PresentationActions,
  PresentationTypography,
  ShareOption,
  ShareRequest,
} from './presentationTypes'

export function getSystemPresentation(): PresentationActions | undefined {
  const modules = (globalThis as any).expo?.modules
  if (Platform.OS === 'ios' && modules?.ThestralGlass?.glassButtonsAvailable) {
    return modules.ThestralPresentation
  }
}

export function getWindowAlert(
  request: AlertRequest,
  dark: boolean,
  actionColor?: string,
  typography?: PresentationTypography
) {
  if (
    Platform.OS !== 'android' ||
    request.fields?.length ||
    request.actions.length > 3 ||
    request.actions.some((action) => action.disabled || action.role === 'destructive')
  )
    return
  const material = (globalThis as any).expo?.modules?.ThestralMaterial as
    | {
        themedAlert?: (request: {
          title: string
          message?: string
          labels: string[]
          cancelIndex: number
          dark: boolean
          actionColor?: string
          typography: PresentationTypography
        }) => Promise<number | null>
        alert: (
          title: string,
          message: string | null,
          labels: string[],
          cancelIndex: number,
          dark: boolean,
          actionColor: string | null
        ) => Promise<number | null>
      }
    | undefined
  if (material)
    return async (): Promise<DialogResult> => {
      // Android returns a position. Resolve it against the choices that
      // were shown, even if the caller has since reused the action list.
      const ids: string[] = []
      const labels: string[] = []
      let cancelIndex = -1
      for (const { id, title, role } of request.actions) {
        if (role === 'cancel') cancelIndex = ids.length
        ids.push(id)
        labels.push(title)
      }
      const index =
        material.themedAlert && typography
          ? await material.themedAlert({
              title: request.title,
              message: request.message,
              labels,
              cancelIndex,
              dark,
              actionColor,
              typography,
            })
          : await material.alert(
              request.title,
              request.message ?? null,
              labels,
              cancelIndex,
              dark,
              actionColor ?? null
            )
      return { action: index == null ? null : (ids[index] ?? null), values: {} }
    }
  return () =>
    new Promise<DialogResult>((resolve) => {
      const finish = (action: string | null) => resolve({ action, values: {} })
      Alert.alert(
        request.title,
        request.message,
        request.actions.map(({ id, title, role }) => ({
          text: title,
          style: role ?? 'default',
          onPress: () => finish(id),
        })),
        { cancelable: true, onDismiss: () => finish(null) }
      )
    })
}

export function getDirectShare(request: ShareRequest) {
  if (Platform.OS === 'android' && request.direct) return shareOptions(request)[0].run
}

// A reader's long press has no touch coordinates for Android's word picker.
// Leave physical selection to TextView and select the whole item for this action.
export function shareTextActions(value: string) {
  const material =
    Platform.OS === 'android' && (globalThis as any).expo?.modules?.ThestralMaterial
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
  if (Platform.OS === 'android' && request.items.some((item) => item.type === 'image')) {
    const { shareImages } =
      require('./shareImages.android') as typeof import('./shareImages.android')
    return shareImages(request)
  }
  return [
    {
      id: 'share-items',
      label: request.shareLabel ?? 'Share',
      async run() {
        const module = (globalThis as any).expo?.modules?.ThestralPresentation as
          | PresentationActions
          | undefined
        if (Platform.OS === 'ios' && module) return module.share(request)
        const result = await Share.share(
          {
            title: request.title,
            message: request.items.map((item) => item.value).join('\n'),
          },
          { excludedActivityTypes: request.excludedActivityTypes?.slice() }
        )
        return {
          completed: result.action === Share.sharedAction,
          activityType: result.activityType ?? null,
        }
      },
    },
  ]
}
