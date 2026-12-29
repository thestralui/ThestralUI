import type { SafeAreaFrame, SafeAreaInsets } from './contracts/insets.js';
export declare function sheetWindow({ height, width, scale }: {
    height: number;
    width: number;
    scale: number;
}, frame: SafeAreaFrame | null | undefined, insets: SafeAreaInsets | null | undefined, screenHeight: number, edgeToEdge: () => boolean | undefined): {
    bars: number;
    dialogHeight: number;
};
//# sourceMappingURL=sheetWindow.d.ts.map