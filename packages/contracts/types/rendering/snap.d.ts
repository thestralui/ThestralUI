export type SnapEvent = {
    nativeEvent: {
        contentOffset: {
            x: number;
            y: number;
        };
    };
};
/** Offsets are measured in layout units from the logical start of the scroll area. */
export type SnapSession = {
    moveTo(offset: number): void;
    dispose(): void;
    onScroll?(event: SnapEvent): void;
    onScrollBeginDrag?(): void;
    onScrollEndDrag?(event: SnapEvent): void;
    onMomentumScrollEnd?(event: SnapEvent): void;
};
export type ConnectSnap = (target: {
    scrollTo(options: {
        x?: number;
        y?: number;
        animated: boolean;
    }): void;
}, move: (offset: number) => void, settle: (offset: number) => void, axis?: {
    horizontal: true;
    direction: 'ltr' | 'rtl';
    /** Return content width minus viewport width, including any resize. */
    range(): number;
}) => SnapSession;
//# sourceMappingURL=snap.d.ts.map