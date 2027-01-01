import type { Edit, Value } from '../../control.types.js';
import type { Signature } from './signature-pad.model.js';
export type { InkPoint, Stroke, Signature } from './signature-pad.model.js';
export type SignaturePadProps = Edit & Value<Signature | null> & {
    /** Minimum frame height. The signing rectangle fills the width at a 2:1 ratio. */
    height?: number;
    onError?: (reason: 'limit' | 'capture') => void;
};
//# sourceMappingURL=signature-pad.types.d.ts.map