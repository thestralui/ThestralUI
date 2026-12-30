import type { SafeAreaFrame, SafeAreaInsets } from '@thestralui/contracts/environment/insets';
export declare function sheetWindow({ height, width, scale }: {
    height: number;
    width: number;
    scale: number;
}, frame: SafeAreaFrame | null | undefined, insets: SafeAreaInsets | null | undefined, screenHeight: number, edgeToEdge: () => boolean | undefined): {
    bars: number;
    dialogHeight: number;
};
//# sourceMappingURL=sheet-window.d.ts.map