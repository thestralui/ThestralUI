import type { Rect } from '@thestralui/contracts/overlay/positioning';
export declare let nativeTabBounds: (tab: unknown, list: unknown) => Readonly<Rect> | undefined;
export declare function bindTabBounds(host: {
    nativeTabBounds: typeof nativeTabBounds;
}): void;
//# sourceMappingURL=tab-bounds.d.ts.map