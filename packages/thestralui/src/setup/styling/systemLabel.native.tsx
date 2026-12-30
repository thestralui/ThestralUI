import { nativeControlView } from '../native/index'
import { bindSystemLabel } from '@thestralui/ui/behaviors/accessibility/labelFrame'
export const SystemLabel = bindSystemLabel(nativeControlView('SystemLabel'))
