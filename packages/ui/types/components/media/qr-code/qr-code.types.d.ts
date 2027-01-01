import type { ReactNode } from 'react';
import type { QRLevel } from '@thestralui/contracts/rendering/qr';
import type { Named } from '../../control.types.js';
export type QRCodeProps = Named & {
    /** Encoded verbatim, including spaces. */
    value: string;
    size?: number;
    errorCorrection?: QRLevel;
    /** A readable reference or action available even when the symbol cannot be drawn. */
    alternative: ReactNode;
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
//# sourceMappingURL=qr-code.types.d.ts.map