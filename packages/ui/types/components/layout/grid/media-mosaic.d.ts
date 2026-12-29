import { type ReactNode } from 'react';
/** Group photos inside a bounded media frame. The centered layout keeps a narrow trailing preview. */
export declare function MediaMosaic({ primary, secondary, tertiary, gap, layout, trailing, cornerRadius, columnWeights, }: {
    primary: ReactNode;
    secondary?: ReactNode;
    tertiary?: ReactNode;
    gap?: number;
    layout?: 'leading' | 'centered';
    trailing?: ReactNode;
    cornerRadius?: number;
    columnWeights?: {
        primary?: number;
        supporting?: number;
        trailing?: number;
    };
}): import("react").JSX.Element;
//# sourceMappingURL=media-mosaic.d.ts.map