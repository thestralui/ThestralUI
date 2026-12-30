import type { Rect } from '@thestralui/contracts/overlay/positioning';
export declare let restoreTabFocus: (host: unknown) => (id: string) => void;
export declare let observeTabLayout: (host: unknown, subscribed: boolean, emit: (layout: Readonly<Rect>) => void) => (() => void) | undefined;
export declare function bindTabLayout(host: {
    restoreTabFocus: typeof restoreTabFocus;
    observeTabLayout: typeof observeTabLayout;
}): void;
//# sourceMappingURL=tab-layout.d.ts.map