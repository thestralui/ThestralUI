import type {
  ShareRequest,
  ShareResult,
  ShareOption,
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
) {
  function getDirectShare(
    source: ShareRequest,
    dark = false,
    isMounted: () => boolean = () => true
  ) {
    const request = {
      ...source,
      items: source.items.map((item) => ({ ...item })),
      excludedActivityTypes: source.excludedActivityTypes?.slice(),
    }
    if (platform() !== 'android') return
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

  function shareOptions(request: ShareRequest): ShareOption[] {
    if (platform() === 'android' && request.items.some((item) => item.type === 'image')) {
      return shareImages(request)
    }
    return [
      {
        id: 'share-items',
        label: request.shareLabel ?? 'Share',
        async run() {
          const material = resolve()
          if (platform() === 'ios') {
            if (material?.share) return material.share(request)
            nativeControlFailure(
              'ShareSheet',
              'Missing native module ThestralPresentation.share. Link it and rebuild the app.'
            )
            return { completed: false, activityType: null }
          }
          const message = request.items.map((item) => item.value).join('\n')
          if (platform() === 'android' && material?.shareText) {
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

  return { getDirectShare, shareOptions }
}
