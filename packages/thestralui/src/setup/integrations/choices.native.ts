import type { ChoiceHostProps } from '@thestralui/contracts/input/choice-host'
import { missingRegistration, snapshotControls } from '@thestralui/expo-modules/registry'
import { bindChoices } from '@thestralui/ui/runtime/ports/choices'
import { optionalNativeView } from '@thestralui/ui/runtime/ports/optional-view'
import { controlRuntime, nativeControlFailure } from '../constants/controlCapabilities'

const entry = { module: 'ThestralChoices', view: 'MaterialChoicesView' }

bindChoices(() => {
  const { registry, capabilities, viewExists } = controlRuntime()
  const { modules } = snapshotControls(
    [entry.module],
    capabilities.platform,
    capabilities.version,
    registry
  )
  const missing = missingRegistration(modules, entry, viewExists)
  const host = optionalNativeView<ChoiceHostProps>(!missing, entry.module, entry.view)
  if (!host) {
    nativeControlFailure(
      'Combobox',
      'Missing native module ' + (missing ?? entry.module) + '. Rebuild the Android app.'
    )
  }
  return host
})
