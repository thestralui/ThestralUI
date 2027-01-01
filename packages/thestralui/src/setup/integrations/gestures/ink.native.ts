import type { InkViewProps } from '@thestralui/contracts/rendering/ink'
import { bindInk } from '@thestralui/ui/runtime/ports/ink'
import { featureView } from './view.native'

bindInk(featureView<InkViewProps>('SignaturePad', 'ThestralInk', 'ThestralInkView'))
