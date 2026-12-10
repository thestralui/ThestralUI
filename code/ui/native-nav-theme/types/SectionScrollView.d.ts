import { type ReactNode } from 'react';
type Section = {
    id: string;
    body: ReactNode;
};
export interface SectionScrollViewProps {
    hero: ReactNode;
    sections: readonly Section[];
    renderTabs: (selected: number, reveal: (index: number) => void) => ReactNode;
    /** The chrome floats over the media and reserves space once it reaches the media edge. */
    renderHeader?: (compact: boolean) => ReactNode;
    mediaHeight?: number;
    /** Reading distance below the sticky tabs, in points or as a percentage of the scroll viewport. */
    activationOffset?: number | `${number}%`;
    footer?: ReactNode;
    animated?: boolean;
    testID?: string;
}
/** Use one coordinate space for anchors. Sticky controls get their own viewport space. */
export declare function SectionScrollView({ hero, sections, renderTabs, renderHeader, mediaHeight, activationOffset, footer, animated, testID, }: SectionScrollViewProps): import("react").JSX.Element;
export interface CollapsingMediaScrollViewProps {
    media: ReactNode;
    mediaHeight: number;
    controls?: ReactNode;
    handle?: ReactNode;
    renderHeader: (compact: boolean) => ReactNode;
    footer?: ReactNode;
    children: ReactNode;
    testID?: string;
}
/** The card travels over a fixed media plane. Its handle pins just below the measured
 * navigation bar and the footer has its own space even when text size changes. */
export declare function CollapsingMediaScrollView({ media, mediaHeight, controls, handle, renderHeader, footer, children, testID, }: CollapsingMediaScrollViewProps): import("react").JSX.Element;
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
/** Bound expanded native hit regions to each row, including its share of the inter-row space. */
export declare function DisclosureRows({ children, spacing, }: {
    children: ReactNode;
    spacing?: number;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=SectionScrollView.d.ts.map