import { type ReactNode, type Ref } from 'react';
type Section = {
    id: string;
    body: ReactNode;
};
export interface SectionScrollViewProps {
    /** Reveal the hero without remounting the sections or losing their state. */
    ref?: Ref<{
        scrollToTop(): void;
    }>;
    /** A responsive hero can budget space for the first section below the tabs.
     * The Android reading pane excludes the header, sticky tabs and fixed footer.
     * Until measured, and on other platforms, the renderer receives undefined. */
    hero: ReactNode | ((pane?: {
        height: number;
        tabHeight: number;
    }) => ReactNode);
    sections: readonly Section[];
    renderTabs: (selected: number, reveal: (index: number) => void) => ReactNode;
    /** The chrome floats over the media and reserves space once it reaches the media edge. */
    renderHeader?: (compact: boolean, titleVisible: boolean) => ReactNode;
    mediaHeight?: number;
    /** Distance from the media edge to the end of a title in the hero.
     * Keep the bar opaque at the media edge while that title is still visible. */
    titleRevealOffset?: number;
    /** On Android, settle at section boundaries when each section fits.
     * Use 'pages' to add intermediate stops inside taller sections as well. */
    snapToSections?: boolean | 'pages';
    /** On Android, keep marked NavigationScrollGroup rows clear of the fixed
     * controls after a drag, even when scrolling freely between sections. */
    alignGroups?: boolean;
    /** Reading distance below the sticky tabs, in points or as a percentage of the scroll viewport. */
    activationOffset?: number | `${number}%`;
    footer?: ReactNode;
    animated?: boolean;
    testID?: string;
}
/** Use one coordinate space for anchors. Sticky controls get their own viewport space. */
export declare function SectionScrollView({ ref, hero, sections, renderTabs, renderHeader, mediaHeight, titleRevealOffset, activationOffset, snapToSections, alignGroups, footer, animated, testID, }: SectionScrollViewProps): import("react").JSX.Element;
export interface CollapsingMediaScrollViewProps {
    /** Reveal a newly expanded row. Measure its end from the start of the card,
     * including any handle. Already visible content keeps its scroll position.
     * When a reveal moves the card, the returned function can undo that movement
     * on collapse while the layout and reading position remain unchanged. */
    ref?: Ref<{
        revealThrough(end: number): void | (() => void);
    }>;
    media: ReactNode;
    mediaHeight: number;
    controls?: ReactNode;
    /** Protect Android status icons over moving media. Match the system icon
     * style used while expanded. The compact header supplies its own surface. */
    statusBarProtection?: 'light-content' | 'dark-content';
    handle?: ReactNode;
    /** Extra travel after the handle pins, before the card title reaches it. */
    collapseOffset?: number;
    renderHeader: (compact: boolean) => ReactNode;
    footer?: ReactNode;
    /** Use the same transition as the bar to retire an inline title without moving the card. */
    children: ReactNode | ((compact: boolean) => ReactNode);
    testID?: string;
}
/** The card travels over a fixed media plane. Its handle pins just below the measured
 * navigation bar and the footer has its own space even when text size changes. */
export declare function CollapsingMediaScrollView({ ref, media, mediaHeight, controls, statusBarProtection, handle, collapseOffset, renderHeader, footer, children, testID, }: CollapsingMediaScrollViewProps): import("react").JSX.Element;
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
export declare function DisclosureRows({ children, spacing, rowSpacing, wrap, }: {
    children: ReactNode;
    spacing?: number;
    /** Vertical gap for wrapped lines when each action already reserves a full touch target. */
    rowSpacing?: number;
    /** Allow complete actions to share a line when there is room for their touch targets. */
    wrap?: boolean;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=SectionScrollView.d.ts.map