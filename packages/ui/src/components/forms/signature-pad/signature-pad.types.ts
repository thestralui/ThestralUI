import type { Edit, Value } from '../../control.types'
import type { Signature } from './signature-pad.model'

export type { InkPoint, Stroke, Signature } from './signature-pad.model'
export type SignaturePadProps = Edit &
  Value<Signature | null> & {
    /** Available height. The signing rectangle always preserves a 2:1 ratio. */
    height?: number
    onError?: (reason: 'limit' | 'capture') => void
  }
