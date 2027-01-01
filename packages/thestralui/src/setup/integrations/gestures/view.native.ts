import type { ComponentType } from 'react'
import { missingRegistration, snapshotControls } from '@thestralui/expo-modules/registry'
import { optionalNativeView } from '@thestralui/ui/runtime/ports/optional-view'
import { controlRuntime, nativeControlFailure } from '../../constants/controlCapabilities'

export function featureView<Props>(control: string, module: string, view: string) {
  let host: ComponentType<Props> | undefined
  return () => {
    const { capabilities, registry, viewExists } = controlRuntime()
    const { modules } = snapshotControls(
      [module],
      capabilities.platform,
      capabilities.version,
      registry
    )
    const missing = missingRegistration(modules, { module, view }, viewExists)
    if (!missing) host ??= optionalNativeView<Props>(true, module, view)
    if (!host || missing) {
      nativeControlFailure(
        control,
        'Missing native module ' +
          (missing ?? module + '.' + view) +
          '. Rebuild the app with native controls.'
      )
      return
    }
    return host
  }
}
