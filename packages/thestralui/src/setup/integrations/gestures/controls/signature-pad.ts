import { setupDragSession } from '../drag'
import { setupInk } from '../ink'

setupDragSession()
setupInk()

export {
  SignaturePad,
  type SignaturePadProps,
  type InkPoint,
  type Stroke,
  type Signature,
} from '@thestralui/ui/components/forms/signature-pad/index'
