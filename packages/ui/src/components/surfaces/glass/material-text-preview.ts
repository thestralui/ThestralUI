import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { createMaterialTextMetrics } from '../../../runtime/ports/text-metrics'

type Metrics = ReturnType<typeof createMaterialTextMetrics>
let metrics: Metrics | undefined
function material() {
  return (metrics ??= createMaterialTextMetrics(
    () => getNativeCapabilities().modules.ThestralMaterial
  ))
}

export const getMaterialTextPreview: Metrics['getMaterialTextPreview'] = (...args) =>
  material().getMaterialTextPreview(...args)
export const getMaterialChoiceInsets: Metrics['getMaterialChoiceInsets'] = (...args) =>
  material().getMaterialChoiceInsets(...args)
