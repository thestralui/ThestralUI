export declare const navSpace: {
    readonly pixel: number;
    readonly half: number;
    readonly one: 4;
    readonly oneAndHalf: number;
    readonly two: number;
    readonly twoAndHalf: number;
    readonly three: number;
    readonly four: number;
    readonly five: number;
    readonly six: number;
    readonly seven: number;
    readonly portrait: number;
    readonly disclosureGap: number;
    readonly badgeInset: number;
    readonly fieldInset: number;
    readonly sidebarHeadingAfter: number;
};
export declare function halfExtent(extent: number): number;
export declare const navRadius: {
    readonly key: 4;
    readonly small: number;
    readonly field: number;
    readonly badge: number;
    readonly row: number;
    readonly menu: number;
    readonly action: number;
    readonly capsule: number;
};
type Bounds = {
    top: number;
    height: number;
    left?: number;
    width?: number;
};
type ScrollPane = Bounds & {
    readonly scrollTop?: number;
};
export type RowVisibility = {
    minimumVisibleHeight?: number | 'full';
    preserveOnExpand?: boolean;
    clearance: number;
};
type MeasuredGroup = RowVisibility & {
    frame?: Bounds;
};
export declare function rowOffsets(pane: ScrollPane, groups: Iterable<MeasuredGroup>, offset: number): number[] | undefined;
export declare function groupAdjustment(pane: ScrollPane, groups: Iterable<MeasuredGroup>, direction: boolean | 'expand', offset: number): number;
export {};
//# sourceMappingURL=navigation-stack.model.d.ts.map