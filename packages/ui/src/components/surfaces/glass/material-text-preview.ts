import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { createMaterialTextMetrics } from '../../../runtime/ports/text-metrics'

export const { getMaterialTextPreview, getMaterialChoiceInsets } =
  createMaterialTextMetrics(() => getNativeCapabilities().modules.ThestralMaterial)
