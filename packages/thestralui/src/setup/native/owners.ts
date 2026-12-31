import { createBridgeOwner } from '@thestralui/expo-modules/bridge-owner'
import { createFocusRegistry } from '@thestralui/native/overlay/focus-registry'
import { nativeHost } from '@thestralui/native/rendering/primitives.native'
import { bindImageRequests } from '@thestralui/native/rendering/image-requests'
import type { ImageRequests } from '@thestralui/ui/runtime/ports/device-image-requests'
import { getNativeCapabilities } from '../constants/controlCapabilities'
import { createControlLabels } from '@thestralui/native/rendering/control-labels'
import {
  createNativeHosts,
  nativeHosts,
} from '@thestralui/ui/runtime/ports/control-labels'
import { getRuntime } from '@thestralui/ui/runtime/runtime'

export function installNativeOwners(): ReturnType<typeof nativeHosts>['fallback'] {
  const runtime = getRuntime()
  if (!runtime.nativeHosts) {
    const ids = (runtime.nativeBridgeIds ??= new WeakMap())
    const focus = createFocusRegistry()
    runtime.nativeHosts = createNativeHosts((root) => {
      const bridge = createBridgeOwner(ids)
      let requests: ImageRequests | undefined
      return {
        labels: createControlLabels(),
        focus: root ? focus.createHost() : focus,
        bridge,
        get images() {
          // Importing a descriptor must not initialize the native image loader.
          if (requests) return requests
          const { Image } = nativeHost
          return (requests = bindImageRequests<ImageRequests>(
            {
              prefetch: (...args) => Reflect.apply(Image.prefetch, Image, args),
              abortPrefetch:
                'abortPrefetch' in Image ? Image.abortPrefetch?.bind(Image) : undefined,
            },
            Image,
            () => getNativeCapabilities().modules.ThestralBehaviours,
            bridge
          ))
        },
      }
    })
  }
  return nativeHosts().fallback
}
