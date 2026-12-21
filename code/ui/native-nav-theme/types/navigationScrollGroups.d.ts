import { type ReactNode } from 'react';
type Bounds = {
    top: number;
    height: number;
    left?: number;
    width?: number;
};
type Measurable = {
    getBoundingClientRect?: () => Bounds;
};
type Group = {
    view: Measurable;
    minimumVisibleHeight?: number | 'full';
    preserveOnExpand?: boolean;
    clearance: number;
};
export type ScrollGroups = Set<Group>;
export declare const NavigationScrollGroups: import("react").Context<ScrollGroups | null>;
/** Keep a fitting action or a minimum preview of a tall card together at a scroll edge. */
export declare function NavigationScrollGroup({ children, minimumVisibleHeight, preserveOnExpand, clearance, }: {
    children: ReactNode;
    /** Use 'full' to keep a wrapping action whole at either edge, including on exit. */
    minimumVisibleHeight?: Group['minimumVisibleHeight'];
    /** Keep this visible row in view when a reader dismisses a pinned accessory. */
    preserveOnExpand?: boolean;
    clearance?: number;
}): import("react").JSX.Element;
export declare function scrollRowOffsets(host: Measurable & {
    readonly scrollTop?: number;
}, groups: ScrollGroups, offset: number): number[] | undefined;
export declare function scrollGroupAdjustment(host: Measurable & {
    readonly scrollTop?: number;
}, groups: ScrollGroups, direction: boolean | 'expand', offset: number): number;
export {};
//# sourceMappingURL=navigationScrollGroups.d.ts.map