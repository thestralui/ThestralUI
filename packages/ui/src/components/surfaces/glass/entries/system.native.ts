import { getNativeCapabilities } from '../../../../runtime/ports/control-mode'

export { Map } from '../../../actions/system-service-button/system-services'
export { PageIndicator } from '../../../navigation/page-indicator/page-indicator.parts'
export * from '../system-actions'
export { Glass } from '../glass.parts.native'

export const isSystemGlassPlatform = () => getNativeCapabilities().liquidGlassActive
